import dns from 'dns';
import dotenv from 'dotenv';
import connectDB from '../src/lib/db.js';
import MandiPrice from '../src/models/MandiPrice.js';
import {
  evaluatePredictionReadiness,
  getPredictionForCropMarket,
  executeTimeSeriesModel,
  ingestHistoricalMandiRecords,
  MIN_OBSERVATIONS_THRESHOLD,
} from '../src/services/predictionService.js';

dotenv.config({ path: '.env.local' });

// Ensure DNS resolvers for MongoDB Atlas on Windows
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch {}

async function runPricePredictionTests() {
  console.log('--- Starting KrishiMitra Phase 10 Price Prediction & Readiness Verification ---');

  try {
    // 1. Connect to MongoDB Atlas
    await connectDB();
    console.log('PASS 1: Connected to MongoDB Atlas.');

    // 2. Test Data Sufficiency Readiness structure (independent of live Atlas date count)
    const readiness = await evaluatePredictionReadiness();
    if (!readiness || typeof readiness.uniqueDatesCount !== 'number' || readiness.uniqueDatesCount < 1) {
      throw new Error('FAIL: Readiness evaluation must report at least 1 unique date.');
    }
    if (readiness.overallSufficient !== false) {
      throw new Error('FAIL: overallSufficient must be false unless production threshold is met.');
    }
    console.log(`PASS 2: Prediction readiness verified (Gate Status: ${readiness.gateStatus}, ${readiness.uniqueDatesCount} unique date(s) in DB, ${MIN_OBSERVATIONS_THRESHOLD} experimental threshold).`);

    // 3. Test Commodity Readiness breakdown consistency
    if (!readiness.commodities || readiness.commodities.length === 0) {
      throw new Error('FAIL: Expected commodities in readiness evaluation.');
    }
    for (const c of readiness.commodities) {
      const expectedStatus = c.uniqueDatesCount >= 90
        ? 'PRODUCTION_READY'
        : c.uniqueDatesCount >= MIN_OBSERVATIONS_THRESHOLD
        ? 'EXPERIMENTAL_READY'
        : 'INSUFFICIENT';
      if (c.status !== expectedStatus) {
        throw new Error(`FAIL: Commodity ${c.commodity} has status ${c.status}, expected ${expectedStatus} for ${c.uniqueDatesCount} dates.`);
      }
    }
    console.log(`PASS 3: Commodity readiness breakdown verified (${readiness.commodities.length} commodities consistent with thresholds).`);

    // 4. Test Isolated Data Sufficiency Gate Block (using isolated fixture market, preserving real data)
    const isolatedMarket = 'TestPredictionGateMandi';
    await MandiPrice.deleteMany({ market: isolatedMarket });
    await ingestHistoricalMandiRecords(
      [
        {
          state: 'Punjab',
          district: 'Ludhiana',
          market: isolatedMarket,
          commodity: 'Wheat',
          variety: 'Kalyan',
          grade: 'FAQ',
          arrival_date: '01/10/2026',
          modal_price: '2450',
          min_price: '2400',
          max_price: '2500',
        },
        {
          state: 'Punjab',
          district: 'Ludhiana',
          market: isolatedMarket,
          commodity: 'Wheat',
          variety: 'Kalyan',
          grade: 'FAQ',
          arrival_date: '02/10/2026',
          modal_price: '2465',
          min_price: '2410',
          max_price: '2510',
        },
      ],
      'Isolated Test Fixture'
    );

    const wheatCheck = await getPredictionForCropMarket({ commodity: 'Wheat', market: isolatedMarket });
    await MandiPrice.deleteMany({ market: isolatedMarket });

    if (wheatCheck.canPredict !== false || wheatCheck.status !== 'GATE_BLOCKED') {
      throw new Error(`FAIL: Prediction request with 2 dates must be GATE_BLOCKED, got ${wheatCheck.status}.`);
    }
    if (!wheatCheck.message || !wheatCheck.message.includes('Data Sufficiency Gate')) {
      throw new Error('FAIL: Response must clearly cite Data Sufficiency Gate block.');
    }
    if (!wheatCheck.historicalSnapshot || typeof wheatCheck.historicalSnapshot.modalPrice !== 'number') {
      throw new Error('FAIL: Historical verified price must be preserved and returned.');
    }
    if (!Array.isArray(wheatCheck.limitations) || wheatCheck.limitations.length === 0) {
      throw new Error('FAIL: Blocked prediction response must include explicit limitations list.');
    }
    if (wheatCheck.readinessTier !== 'INSUFFICIENT_DATA') {
      throw new Error(`FAIL: Expected readinessTier 'INSUFFICIENT_DATA', got '${wheatCheck.readinessTier}'.`);
    }
    console.log(`PASS 4: Isolated prediction gate block verified (Historical price ₹${wheatCheck.historicalSnapshot.modalPrice}/Qtl preserved, no fake forecast generated).`);

    // 5. Test Input Validation for Unsupported / Missing Commodity
    const invalidCrop = await getPredictionForCropMarket({ commodity: '' });
    if (invalidCrop.canPredict !== false || invalidCrop.status !== 'INVALID_REQUEST') {
      throw new Error('FAIL: Missing commodity parameter must return INVALID_REQUEST.');
    }
    console.log('PASS 5: Input validation verified for empty/invalid crop parameters.');

    // 6. Test Chronological Splitting, Leakage Prevention, and Model Rigor
    const syntheticRecords = [];
    const baseDate = new Date('2026-09-01T00:00:00.000Z');
    for (let i = 0; i < 35; i++) {
      const d = new Date(baseDate);
      d.setUTCDate(d.getUTCDate() + i);
      syntheticRecords.push({
        arrivalDate: d,
        modalPrice: 2300 + Math.sin(i / 3) * 50 + i * 2,
      });
    }

    const modelOutput = executeTimeSeriesModel(syntheticRecords, 'Wheat', 'TestMandi');
    if (!modelOutput.canPredict || modelOutput.status !== 'PREDICTION_AVAILABLE') {
      throw new Error('FAIL: Model should output forecast when observations >= 30.');
    }
    if (modelOutput.readinessTier !== 'EXPERIMENTAL_BASELINE_ONLY' || modelOutput.isExperimentalOnly !== true) {
      throw new Error('FAIL: 30 observations must be explicitly labeled as EXPERIMENTAL_BASELINE_ONLY.');
    }
    if (!Array.isArray(modelOutput.limitations) || modelOutput.limitations.length === 0) {
      throw new Error('FAIL: Evaluated model output must contain explicit limitations.');
    }
    if (modelOutput.trainSize !== 24 || modelOutput.testSize !== 11) {
      throw new Error(`FAIL: Expected 70/30 chronological split (24 train, 11 test), got ${modelOutput.trainSize}/${modelOutput.testSize}.`);
    }

    const evalData = modelOutput.evaluation;
    if (!evalData || !evalData.modelsCompared || evalData.modelsCompared.length < 2) {
      throw new Error('FAIL: Model must compare against Naive and Moving Average baselines.');
    }
    const naiveModel = evalData.modelsCompared.find((m) => m.model.includes('Naive'));
    const maModel = evalData.modelsCompared.find((m) => m.model.includes('Moving Average'));
    if (!naiveModel || typeof naiveModel.MAE !== 'number' || !maModel || typeof maModel.RMSE !== 'number') {
      throw new Error('FAIL: Baseline models must calculate valid MAE and RMSE metrics.');
    }
    const arClaim = evalData.modelsCompared.some((m) => m.model.toLowerCase().includes('autoregress'));
    if (arClaim) {
      throw new Error('FAIL: Autoregressive model should NOT be claimed unless truly implemented.');
    }
    console.log(`PASS 6: Chronological split & baseline evaluation verified (Naive MAE: ${naiveModel.MAE}, MA MAE: ${maModel.MAE}, no false AR claims).`);

    // 7. Test Historical Ingestion Workflow with Deduplication
    const testArchiveRecords = [
      {
        state: 'Punjab',
        district: 'Ludhiana',
        market: 'TestMandiAlpha',
        commodity: 'Wheat',
        variety: 'Kalyan',
        grade: 'FAQ',
        arrival_date: '01/10/2026',
        modal_price: '2340',
        min_price: '2300',
        max_price: '2380',
      },
      {
        state: 'Punjab',
        district: 'Ludhiana',
        market: 'TestMandiAlpha',
        commodity: 'Wheat',
        variety: 'Kalyan',
        grade: 'FAQ',
        arrival_date: '02/10/2026',
        modal_price: '2350',
        min_price: '2310',
        max_price: '2390',
      },
    ];

    const ingestResult = await ingestHistoricalMandiRecords(testArchiveRecords, 'Test Archive');
    if (!ingestResult.success || ingestResult.validProcessed !== 2) {
      throw new Error('FAIL: Historical ingestion failed to process valid records.');
    }

    const reIngest = await ingestHistoricalMandiRecords(testArchiveRecords, 'Test Archive');
    if (reIngest.upsertedCount !== 0) {
      throw new Error('FAIL: Duplicate ingestion must not create duplicate records.');
    }
    console.log('PASS 7: Historical ingestion workflow & compound unique deduplication verified.');

    await MandiPrice.deleteMany({ market: 'TestMandiAlpha' });
    console.log('PASS 8: Test archive records cleaned up from database.');

    if (!readiness.scientificIntegrityNotice || !readiness.requiredDataSpec) {
      throw new Error('FAIL: Readiness payload must include scientific integrity notice and required data specs.');
    }
    console.log('PASS 9: Scientific integrity notice & required data specifications verified.');

    if (MIN_OBSERVATIONS_THRESHOLD !== 14) {
      throw new Error(`FAIL: Expected MIN_OBSERVATIONS_THRESHOLD to be 14, got ${MIN_OBSERVATIONS_THRESHOLD}.`);
    }
    console.log('PASS 10: Minimum threshold constant verified (MIN_OBSERVATIONS_THRESHOLD = 14).');

    console.log('--- All 10 Price Prediction & Readiness Tests Passed Successfully! ---');
    process.exit(0);
  } catch (error) {
    console.error('Test execution failed:', error);
    process.exit(1);
  }
}

runPricePredictionTests();

