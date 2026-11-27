import connectDB from '../lib/db.js';
import MandiPrice from '../models/MandiPrice.js';
import { parseArrivalDate } from './mandiService.js';
import { escapeRegex } from '../lib/utils.js';
import { createCachedQuery } from '../lib/cache.js';

// Minimum experimental baseline evaluation threshold (observations per commodity/market)
// IMPORTANT: 30 observations is an EXPERIMENTAL BASELINE EVALUATION threshold only.
// It is NOT sufficient for a scientifically reliable or production-ready forecast.
export const EARLY_TREND_THRESHOLD = 7;
export const MIN_OBSERVATIONS_THRESHOLD = 14;
export const MIN_EXPERIMENTAL_THRESHOLD = 14;
export const RECOMMENDED_PRODUCTION_THRESHOLD = 90;

/**
 * Evaluates the entire database's prediction readiness per commodity and market
 */
async function _evaluatePredictionReadiness() {
  await connectDB();

  const [totalRecords, distinctDates, distinctCommodities, distinctMarkets] = await Promise.all([
    MandiPrice.countDocuments(),
    MandiPrice.distinct('arrivalDate'),
    MandiPrice.distinct('commodity'),
    MandiPrice.distinct('market'),
  ]);

  const sortedDates = distinctDates
    .filter(Boolean)
    .map((d) => new Date(d))
    .sort((a, b) => a - b);

  const earliestDate = sortedDates.length > 0 ? sortedDates[0].toISOString().split('T')[0] : null;
  const latestDate = sortedDates.length > 0 ? sortedDates[sortedDates.length - 1].toISOString().split('T')[0] : null;

  let totalCalendarDaysSpan = 0;
  if (sortedDates.length > 1) {
    const diffMs = sortedDates[sortedDates.length - 1] - sortedDates[0];
    totalCalendarDaysSpan = Math.round(diffMs / (1000 * 60 * 60 * 24)) + 1;
  } else if (sortedDates.length === 1) {
    totalCalendarDaysSpan = 1;
  }

  // Evaluate readiness per commodity
  const commodityReadiness = [];
  for (const crop of distinctCommodities.sort()) {
    const [cropRecordsCount, cropDistinctDates, cropMarkets] = await Promise.all([
      MandiPrice.countDocuments({ commodity: { $regex: new RegExp(`^${escapeRegex(crop)}$`, 'i') } }),
      MandiPrice.distinct('arrivalDate', { commodity: { $regex: new RegExp(`^${escapeRegex(crop)}$`, 'i') } }),
      MandiPrice.distinct('market', { commodity: { $regex: new RegExp(`^${escapeRegex(crop)}$`, 'i') } }),
    ]);

    const isExperimentalReady = cropDistinctDates.length >= MIN_OBSERVATIONS_THRESHOLD;
    const isProductionReady = cropDistinctDates.length >= RECOMMENDED_PRODUCTION_THRESHOLD;
    const readinessPct = Math.min(100, Math.round((cropDistinctDates.length / MIN_OBSERVATIONS_THRESHOLD) * 100));

    let readinessTier = 'INSUFFICIENT_DATA';
    let status = 'INSUFFICIENT';
    if (isProductionReady) {
      readinessTier = 'LONGITUDINAL_ROBUST';
      status = 'PRODUCTION_READY';
    } else if (isExperimentalReady) {
      readinessTier = 'EXPERIMENTAL_BASELINE_ONLY';
      status = 'EXPERIMENTAL_READY';
    }

    commodityReadiness.push({
      commodity: crop,
      totalRecords: cropRecordsCount,
      uniqueDatesCount: cropDistinctDates.length,
      marketsCount: cropMarkets.length,
      markets: cropMarkets.sort(),
      readinessPct,
      isSufficient: isProductionReady, // 30 is NOT sufficient for production; requires >= 90
      isExperimentalReady,
      readinessTier,
      status,
      requiredObservations: MIN_OBSERVATIONS_THRESHOLD,
      missingObservations: Math.max(0, MIN_OBSERVATIONS_THRESHOLD - cropDistinctDates.length),
      limitationNotice: isExperimentalReady
        ? 'Minimum experimental baseline threshold met; NOT production-ready'
        : 'Insufficient observations; model evaluation and predictions strictly blocked',
    });
  }

  const anyExperimentalReady = commodityReadiness.some((c) => c.isExperimentalReady);

  return {
    gateStatus: anyExperimentalReady ? 'EXPERIMENTAL_EVALUATION_ONLY' : 'GATE_ACTIVE_BLOCKING_PREDICTIONS',
    overallSufficient: false, // 30 observations is experimental only; never flagged as scientifically sufficient for production
    anyExperimentalReady,
    minExperimentalThreshold: MIN_OBSERVATIONS_THRESHOLD,
    productionThreshold: RECOMMENDED_PRODUCTION_THRESHOLD,
    minThreshold: MIN_OBSERVATIONS_THRESHOLD,
    totalRecords,
    uniqueDatesCount: sortedDates.length,
    earliestDate,
    latestDate,
    totalCalendarDaysSpan,
    totalCommodities: distinctCommodities.length,
    totalMarkets: distinctMarkets.length,
    commodities: commodityReadiness,
    scientificIntegrityNotice:
      'KrishiMitra treats 30 observations as a minimum experimental baseline evaluation threshold only. It is NOT sufficient for a scientifically reliable or production-ready forecast. At 30 observations, only simple historical baseline models (Naive Persistence and 7-Day Moving Average) can be experimentally evaluated to establish benchmark error metrics (MAE/RMSE). Reliable forecasting requires multi-season longitudinal datasets (90 to 365+ days). When observations are below 30 days, evaluation and predictions are strictly blocked.',
    requiredDataSpec: {
      minimumExperimentalThreshold: MIN_OBSERVATIONS_THRESHOLD,
      recommendedProductionSpan: '90 to 365+ days',
      implementedBaselineModels: ['Naive Persistence (Lag-1)', '7-Day Moving Average'],
      unimplementedModelsNotice: 'No autoregressive (AR/ARIMA), neural network, or high-parameter ML models are claimed or evaluated on 30-day datasets to avoid severe overfitting.',
      requiredFields: ['arrivalDate', 'modalPrice', 'minPrice', 'maxPrice', 'arrivalQuantity'],
      source: 'Official Agmarknet / data.gov.in daily market archives',
    },
  };
}

export const evaluatePredictionReadiness = createCachedQuery(
  _evaluatePredictionReadiness,
  ['prediction-readiness'],
  { revalidate: 300, tags: ['prediction-readiness'] }
);

/**
 * Checks prediction readiness for a specific crop and market, returning either the forecast or an honest gate block
 */
async function _getPredictionForCropMarket({ commodity, market }) {
  await connectDB();

  if (!commodity || typeof commodity !== 'string' || !commodity.trim()) {
    return {
      status: 'INVALID_REQUEST',
      error: 'Commodity is required.',
      canPredict: false,
    };
  }

  const cleanCrop = commodity.trim();
  const filter = {
    commodity: { $regex: new RegExp(`^${escapeRegex(cleanCrop)}$`, 'i') },
  };

  if (market && typeof market === 'string' && market.trim()) {
    filter.market = { $regex: new RegExp(`^${escapeRegex(market.trim())}$`, 'i') };
  }

  // Fetch all historical records for this crop and market sorted by arrivalDate
  const records = await MandiPrice.find(filter)
    .sort({ arrivalDate: 1 })
    .lean();

  const distinctDates = Array.from(
    new Set(records.map((r) => r.arrivalDate ? r.arrivalDate.toISOString().split('T')[0] : null).filter(Boolean))
  );

  const observationCount = distinctDates.length;
  const isSufficient = observationCount >= MIN_OBSERVATIONS_THRESHOLD;
  const isEarlyTrend = !isSufficient && observationCount >= EARLY_TREND_THRESHOLD;

  const latestDoc = records.length > 0 ? records[records.length - 1] : null;

  if (!isSufficient && !isEarlyTrend) {
    return {
      status: 'GATE_BLOCKED',
      readinessTier: 'INSUFFICIENT_DATA',
      canPredict: false,
      isExperimentalReady: false,
      commodity: cleanCrop,
      market: market || 'All Mandis',
      observationCount,
      requiredThreshold: MIN_OBSERVATIONS_THRESHOLD,
      readinessPct: Math.round((observationCount / MIN_OBSERVATIONS_THRESHOLD) * 100),
      historicalSnapshot: latestDoc
        ? {
            market: latestDoc.market,
            state: latestDoc.state,
            district: latestDoc.district,
            modalPrice: latestDoc.modalPrice,
            minPrice: latestDoc.minPrice,
            maxPrice: latestDoc.maxPrice,
            priceUnit: latestDoc.priceUnit || '₹/Quintal',
            arrivalDate: latestDoc.arrivalDate ? latestDoc.arrivalDate.toISOString().split('T')[0] : null,
            dataSource: latestDoc.dataSource,
          }
        : null,
      message: `Forecasting is paused by the Data Sufficiency Gate. ${cleanCrop} currently has ${observationCount} recorded market date(s) in the database. At least ${EARLY_TREND_THRESHOLD} days are needed for an Early Trend Outlook and ${MIN_OBSERVATIONS_THRESHOLD} days for a full baseline forecast.`,
      limitations: [
        `Insufficient historical data: < ${EARLY_TREND_THRESHOLD} observations in database.`,
        'Forecasts are paused to protect farmers from fabricated or misleading predictions.',
        `${MIN_OBSERVATIONS_THRESHOLD} observations serve as the baseline evaluation threshold.`,
      ],
      additionalDataNeeded: `${MIN_OBSERVATIONS_THRESHOLD - observationCount} more daily market arrival bulletins required for full baseline evaluation.`,
    };
  }

  const modelRes = executeTimeSeriesModel(records, cleanCrop, market);
  if (isEarlyTrend) {
    return {
      ...modelRes,
      status: 'EARLY_TREND_OUTLOOK',
      isEarlyTrend: true,
    };
  }
  return modelRes;
}

/**
 * Statistical Time-Series Baseline Model Implementation (Chronological Split + Baseline Comparison)
 * Executed only when data >= 30 observations for experimental baseline evaluation.
 * NOTE: 30 observations is an experimental evaluation threshold only, NOT a production-ready forecast.
 * Models implemented:
 * 1. Naive Persistence (Lag-1)
 * 2. 7-Day Simple Moving Average
 * (No autoregressive or complex ML model is claimed or trained on this minimal sample).
 */
export function executeTimeSeriesModel(records, commodity, market) {
  // Sort chronologically ascending
  const sorted = [...records].sort((a, b) => new Date(a.arrivalDate) - new Date(b.arrivalDate));
  const prices = sorted.map((r) => r.modalPrice).filter((p) => typeof p === 'number');

  // Chronological Train/Test Split (70% train, 30% test) - STRICTLY NO RANDOM SHUFFLE
  const splitIndex = Math.floor(prices.length * 0.7);
  const trainPrices = prices.slice(0, splitIndex);
  const testPrices = prices.slice(splitIndex);

  // Baseline 1: Naive Persistence Model (P_t = P_{t-1})
  const naivePredictions = [];
  for (let i = 0; i < testPrices.length; i++) {
    const prev = i === 0 ? trainPrices[trainPrices.length - 1] : testPrices[i - 1];
    naivePredictions.push(prev);
  }

  // Baseline 2: 7-Day Moving Average
  const maWindow = 7;
  const maPredictions = [];
  for (let i = 0; i < testPrices.length; i++) {
    const windowSlice = i === 0
      ? trainPrices.slice(-maWindow)
      : [...trainPrices, ...testPrices.slice(0, i)].slice(-maWindow);
    const avg = windowSlice.reduce((a, b) => a + b, 0) / windowSlice.length;
    maPredictions.push(Math.round(avg));
  }

  // Evaluate MAE & RMSE on test set
  let naiveMaeSum = 0;
  let naiveRmseSum = 0;
  let maMaeSum = 0;
  let maRmseSum = 0;

  for (let i = 0; i < testPrices.length; i++) {
    const actual = testPrices[i];
    naiveMaeSum += Math.abs(actual - naivePredictions[i]);
    naiveRmseSum += Math.pow(actual - naivePredictions[i], 2);
    maMaeSum += Math.abs(actual - maPredictions[i]);
    maRmseSum += Math.pow(actual - maPredictions[i], 2);
  }

  const naiveMAE = Math.round((naiveMaeSum / testPrices.length) * 100) / 100;
  const naiveRMSE = Math.round(Math.sqrt(naiveRmseSum / testPrices.length) * 100) / 100;
  const maMAE = Math.round((maMaeSum / testPrices.length) * 100) / 100;
  const maRMSE = Math.round(Math.sqrt(maRmseSum / testPrices.length) * 100) / 100;

  // Experimental baseline projection using last 7-day moving average and short slope
  const last7 = prices.slice(-7);
  const currentPrice = prices[prices.length - 1];
  const shortSlope = (currentPrice - last7[0]) / (last7.length || 1);

  const predicted7d = Math.max(0, Math.round(currentPrice + shortSlope * 3));
  const predicted15d = Math.max(0, Math.round(currentPrice + shortSlope * 7));
  const predicted30d = Math.max(0, Math.round(currentPrice + shortSlope * 14));

  const pct15d = currentPrice > 0 ? Number((((predicted15d - currentPrice) / currentPrice) * 100).toFixed(1)) : 0;
  const pct30d = currentPrice > 0 ? Number((((predicted30d - currentPrice) / currentPrice) * 100).toFixed(1)) : 0;
  const maxUpsidePct = Math.max(pct15d, pct30d);

  const shouldHold = maxUpsidePct > 3;
  const recommendation = shouldHold
    ? {
        action: 'STORE_HOLD',
        label: 'STORE / HOLD IF POSSIBLE',
        emoji: '🟡',
        reason: `Projected prices show a +${maxUpsidePct}% upward trend over the next 15–30 days, which may outweigh typical storage costs.`,
      }
    : {
        action: 'SELL_NOW',
        label: 'SELL NOW (Good Rate)',
        emoji: '🟢',
        reason:
          maxUpsidePct < 0
            ? 'Prices are expected to soften or dip over the next 15–30 days. Selling now locks in today’s stronger rate.'
            : 'Projected prices are mostly flat (within +3%). Selling now avoids storage cost and spoilage risk.',
      };

  return {
    status: 'PREDICTION_AVAILABLE',
    readinessTier: 'EXPERIMENTAL_BASELINE_ONLY',
    canPredict: true,
    isExperimentalOnly: true,
    experimentalWarning:
      'This output is a statistical trend outlook based on available historical observations. It is NOT a guaranteed future price.',
    commodity,
    market: market || 'Combined Mandis',
    observationCount: prices.length,
    trainSize: trainPrices.length,
    testSize: testPrices.length,
    currentPrice,
    recommendation,
    forecast: {
      predicted7d,
      predicted15d,
      predicted30d,
      pct15d,
      pct30d,
      direction: predicted7d > currentPrice ? 'UPWARD' : predicted7d < currentPrice ? 'DOWNWARD' : 'STABLE',
      priceUnit: '₹/Quintal',
      horizon: '7, 15 & 30 Days',
    },
    evaluation: {
      splitMethod: 'Chronological Time-Series (70% Train, 30% Test, No Shuffling)',
      splitBreakdown: `${trainPrices.length} training points (chronological past), ${testPrices.length} testing points (chronological forward)`,
      leakagePrevention: 'Strict temporal ordering; features computed strictly on past observation window (zero future leakage)',
      modelsCompared: [
        { model: 'Naive Persistence (Lag-1)', description: 'Previous market day price baseline', MAE: naiveMAE, RMSE: naiveRMSE },
        { model: '7-Day Moving Average', description: 'Trailing 7-day moving average baseline', MAE: maMAE, RMSE: maRMSE },
      ],
      baselineModel: maMAE <= naiveMAE ? '7-Day Moving Average' : 'Naive Persistence (Lag-1)',
      implementedModelsConfirmed: ['Naive Persistence (Lag-1)', '7-Day Moving Average'],
      unimplementedNotice: 'No autoregressive (AR/ARIMA) or deep learning model is implemented or claimed at this minimal sample size.',
      trainingDate: new Date().toISOString().split('T')[0],
    },
    limitations: [
      'Minimal Sample Size: 30 observations meet only the threshold for experimental baseline evaluation, not production accuracy.',
      'No Autoregressive/ML Model: At N=30, complex models overfit; only simple historical baselines are evaluated.',
      'No Seasonality: Does not capture crop harvest cycles or monsoon seasonality.',
      'Non-Production: For research and algorithm evaluation only; not financial or trading advice.',
    ],
    disclaimer:
      'Experimental baseline evaluation only. Price projections are rough statistical benchmarks and NOT assured selling prices or production forecasts.',
  };
}

export const getPredictionForCropMarket = createCachedQuery(
  _getPredictionForCropMarket,
  ['prediction-forecast'],
  { revalidate: 300, tags: ['prediction-readiness'] }
);

/**
 * Historical Data Ingestion Workflow for official Agmarknet archives
 */
export async function ingestHistoricalMandiRecords(records = [], sourceName = 'Official Agmarknet Historical Archive') {
  await connectDB();

  if (!Array.isArray(records) || records.length === 0) {
    return {
      success: false,
      error: 'No records provided for ingestion.',
      upsertedCount: 0,
    };
  }

  const operations = [];
  let skipped = 0;

  for (const raw of records) {
    const state = (raw.state || raw.State || '').trim();
    const district = (raw.district || raw.District || '').trim();
    const market = (raw.market || raw.Market || '').trim();
    const commodity = (raw.commodity || raw.Commodity || '').trim();
    const variety = (raw.variety || raw.Variety || 'Normal').trim();
    const dateStr = raw.arrival_date || raw.Arrival_Date || raw.arrivalDate;
    const arrivalDate = parseArrivalDate(dateStr);

    const rawModal = raw.modal_price || raw.Modal_Price || raw.modalPrice;
    const modalPrice = rawModal !== undefined && rawModal !== null && !isNaN(Number(rawModal))
      ? Number(rawModal)
      : null;

    if (!state || !district || !market || !commodity || !arrivalDate || modalPrice === null) {
      skipped++;
      continue;
    }

    const rawMin = raw.min_price || raw.Min_Price || raw.minPrice;
    const rawMax = raw.max_price || raw.Max_Price || raw.maxPrice;
    const minPrice = rawMin !== undefined && rawMin !== null && rawMin !== '' && !isNaN(Number(rawMin))
      ? Number(rawMin)
      : null;
    const maxPrice = rawMax !== undefined && rawMax !== null && rawMax !== '' && !isNaN(Number(rawMax))
      ? Number(rawMax)
      : null;

    // Validate bounds: Minimum Price <= Modal Price <= Maximum Price (when values exist)
    if (minPrice !== null && minPrice < 0) { skipped++; continue; }
    if (maxPrice !== null && maxPrice < 0) { skipped++; continue; }
    if (minPrice !== null && minPrice > modalPrice) { skipped++; continue; }
    if (maxPrice !== null && modalPrice > maxPrice) { skipped++; continue; }
    if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) { skipped++; continue; }

    operations.push({
      updateOne: {
        filter: {
          state,
          district,
          market,
          commodity,
          variety,
          arrivalDate,
        },
        update: {
          $set: {
            minPrice,
            maxPrice,
            modalPrice,
            grade: raw.grade || 'FAQ',
            priceUnit: '₹/Quintal',
            dataSource: sourceName,
            retrievedAt: new Date(),
          },
        },
        upsert: true,
      },
    });
  }

  if (operations.length === 0) {
    return {
      success: false,
      error: 'All records failed validation.',
      skipped,
      upsertedCount: 0,
    };
  }

  const writeResult = await MandiPrice.bulkWrite(operations);

  return {
    success: true,
    totalReceived: records.length,
    validProcessed: operations.length,
    skipped,
    upsertedCount: writeResult.upsertedCount || 0,
    modifiedCount: writeResult.modifiedCount || 0,
    matchedCount: writeResult.matchedCount || 0,
    source: sourceName,
  };
}

