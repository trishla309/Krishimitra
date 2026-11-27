import dotenv from 'dotenv';
import connectDB from '../src/lib/db.js';
import User from '../src/models/User.js';
import FarmProfile from '../src/models/FarmProfile.js';
import MandiPrice from '../src/models/MandiPrice.js';
import { signToken, verifyToken, requireAdminSession } from '../src/lib/auth.js';
import { queryMandiPrices, getHistoricalTrends } from '../src/services/mandiService.js';
import { generateCropSuggestions } from '../src/services/cropSuggestionService.js';
import { getNearbyMandisAndInsights } from '../src/services/nearbyMandiService.js';
import { evaluatePredictionReadiness, getPredictionForCropMarket } from '../src/services/predictionService.js';
import { CALENDAR_MONTHS, SEASON_INFO } from '../src/data/farmingCalendarData.js';
import paTranslations from '../src/i18n/locales/pa.json' with { type: 'json' };
import enTranslations from '../src/i18n/locales/en.json' with { type: 'json' };

dotenv.config({ path: '.env.local' });

async function runPunjabFarmerE2ETest() {
  console.log('========================================================================');
  console.log('   KRISHIMITRA — FULL E2E TEST SUITE FOR PUNJAB FARMER PROFILE');
  console.log('   State: Punjab | District: Ludhiana | Crops: Wheat, Paddy, Mustard');
  console.log('========================================================================\n');

  let passedTests = 0;
  let totalTests = 10;

  try {
    // -------------------------------------------------------------
    // TEST 1: Database Connection & Infrastructure
    // -------------------------------------------------------------
    console.log('[TEST 1/10] Verifying MongoDB Atlas Connection & Infrastructure...');
    await connectDB();
    if (MandiPrice.db.readyState !== 1) {
      throw new Error('Database is not in ready state.');
    }
    console.log('✓ PASS 1: MongoDB Atlas connected securely with Mongoose singleton.\n');
    passedTests++;

    // -------------------------------------------------------------
    // TEST 2: Farmer User & Punjab Farm Profile Verification
    // -------------------------------------------------------------
    console.log('[TEST 2/10] Verifying Punjab Farmer Account & Profile Completeness...');
    const user = await User.findOne({ email: 'trishtha97@gmail.com' });
    if (!user) {
      throw new Error('Test farmer user (trishtha97@gmail.com) not found.');
    }
    if (user.role !== 'farmer') {
      throw new Error(`Expected role 'farmer', got: ${user.role}`);
    }

    const profile = await FarmProfile.findOne({ user: user._id });
    if (!profile) {
      throw new Error('Punjab FarmProfile does not exist for this user.');
    }

    if (profile.state !== 'Punjab') {
      throw new Error(`Expected state 'Punjab', got: ${profile.state}`);
    }
    if (profile.district !== 'Ludhiana') {
      throw new Error(`Expected district 'Ludhiana', got: ${profile.district}`);
    }
    if (!profile.farmArea || profile.farmArea <= 0) {
      throw new Error('Invalid farm area recorded.');
    }
    if (profile.soilType !== 'Alluvial') {
      throw new Error(`Expected Alluvial soil, got: ${profile.soilType}`);
    }
    if (!profile.currentCrops.includes('Wheat') || !profile.currentCrops.includes('Paddy')) {
      throw new Error('Expected Punjab staples (Wheat, Paddy) in crop list.');
    }

    console.log(`✓ PASS 2: Punjab Profile 100% complete:`);
    console.log(`   - Name: ${user.fullName} | Email: ${user.email}`);
    console.log(`   - Location: ${profile.village}, ${profile.district}, ${profile.state}`);
    console.log(`   - Area: ${profile.farmArea} ${profile.farmAreaUnit}s | Soil: ${profile.soilType}`);
    console.log(`   - Irrigation: ${profile.irrigationSource} | Season: ${profile.farmingSeason}`);
    console.log(`   - Crops: ${profile.currentCrops.join(', ')}\n`);
    passedTests++;

    // -------------------------------------------------------------
    // TEST 3: Agronomic Crop Suggestions for Punjab Alluvial Soil
    // -------------------------------------------------------------
    console.log('[TEST 3/10] Testing Agronomic Crop Advisory for Punjab Profile...');
    const suggestionsResult = await generateCropSuggestions(profile);
    if (!suggestionsResult.profileComplete) {
      throw new Error('generateCropSuggestions reported profile as incomplete.');
    }
    if (!suggestionsResult.recommendations || suggestionsResult.recommendations.length === 0) {
      throw new Error('No crop recommendations generated for Punjab profile.');
    }

    const wheatRec = suggestionsResult.recommendations.find((r) => r.name?.toLowerCase() === 'wheat');
    if (!wheatRec) {
      throw new Error('Wheat should be recommended for Punjab Alluvial Rabi profile.');
    }
    if (wheatRec.suitabilityScore < 80) {
      throw new Error(`Expected high suitability for Wheat in Punjab, got: ${wheatRec.suitabilityScore}`);
    }

    console.log(`✓ PASS 3: Crop Suggestions generated successfully:`);
    console.log(`   - Top Recommended Crop: ${wheatRec.name} (Suitability Score: ${wheatRec.suitabilityScore}/100)`);
    console.log(`   - Soil Compatibility: ${wheatRec.reasons.find((r) => r.type === 'soil')?.detail || 'Matched'}`);
    console.log(`   - Total Suitable Crops: ${suggestionsResult.recommendations.length} options\n`);
    passedTests++;

    // -------------------------------------------------------------
    // TEST 4: Mandi Prices for Punjab (Ludhiana, Khanna, Jagraon)
    // -------------------------------------------------------------
    console.log('[TEST 4/10] Testing Mandi Price Retrieval & AGMARKNET Validation...');
    const mandiResult = await queryMandiPrices({
      state: 'Punjab',
      district: 'Ludhiana',
      limit: 10,
    });

    if (!mandiResult || !Array.isArray(mandiResult.records)) {
      throw new Error('Failed to retrieve mandi price records array.');
    }

    // Verify mathematical price constraint: minPrice <= modalPrice <= maxPrice
    for (const record of mandiResult.records) {
      if (record.minPrice > record.modalPrice || record.modalPrice > record.maxPrice) {
        throw new Error(
          `Price validation failed in ${record.market}: min (${record.minPrice}) <= modal (${record.modalPrice}) <= max (${record.maxPrice}) violated.`
        );
      }
    }

    console.log(`✓ PASS 4: Mandi prices queried and validated:`);
    console.log(`   - Retrieved ${mandiResult.records.length} records in Ludhiana district`);
    if (mandiResult.records.length > 0) {
      const sample = mandiResult.records[0];
      console.log(`   - Sample APMC: ${sample.market} | Commodity: ${sample.commodity}`);
      console.log(`   - Price Range: ₹${sample.minPrice} ≤ ₹${sample.modalPrice} ≤ ₹${sample.maxPrice} per Qtl\n`);
    } else {
      console.log('   - Note: Clean empty state handled safely.\n');
    }
    passedTests++;

    // -------------------------------------------------------------
    // TEST 5: Price Trends for Punjab Commodities (Wheat / Paddy)
    // -------------------------------------------------------------
    console.log('[TEST 5/10] Testing Historical Price Trends for Punjab Commodities...');
    const trends = await getHistoricalTrends({ commodity: 'Wheat', range: 'all' });
    if (!trends || !Array.isArray(trends.points)) {
      throw new Error('Historical trends service returned invalid structure.');
    }
    console.log(`✓ PASS 5: Historical trends calculated for Wheat:`);
    console.log(`   - Data Points: ${trends.points.length} observations`);
    console.log(`   - Available History Span: ${trends.availableSpanText}`);
    console.log(`   - Markets Available: ${trends.availableMarkets?.length || 0} APMCs\n`);
    passedTests++;

    // -------------------------------------------------------------
    // TEST 6: Price Forecast & ML Prediction Engine
    // -------------------------------------------------------------
    console.log('[TEST 6/10] Testing Price Prediction Engine for Punjab Markets...');
    const readiness = await evaluatePredictionReadiness();
    if (!readiness || typeof readiness.totalRecords !== 'number') {
      throw new Error('evaluatePredictionReadiness returned invalid structure.');
    }

    const prediction = await getPredictionForCropMarket('Wheat', 'Khanna');
    if (!prediction || typeof prediction.status !== 'string') {
      throw new Error('getPredictionForCropMarket returned invalid structure.');
    }

    console.log(`✓ PASS 6: Prediction Engine evaluated safely:`);
    console.log(`   - Crop: Wheat | Market: Khanna (Punjab)`);
    console.log(`   - Database Readiness Total Records: ${readiness.totalRecords} bulletins`);
    console.log(`   - Data Gate Protection: ${prediction.status} (canPredict: ${prediction.canPredict})\n`);
    passedTests++;

    // -------------------------------------------------------------
    // TEST 7: Nearby Mandis & Selling Insights for Ludhiana
    // -------------------------------------------------------------
    console.log('[TEST 7/10] Testing Nearby Mandis & Selling Insights for Punjab Farmer...');
    const nearbyInsights = await getNearbyMandisAndInsights({
      userId: user._id,
      commodity: 'Wheat',
    });

    if (!nearbyInsights || !Array.isArray(nearbyInsights.mandis)) {
      throw new Error('getNearbyMandisAndInsights returned invalid structure.');
    }

    console.log(`✓ PASS 7: Nearby Mandis evaluated for Ludhiana farm:`);
    console.log(`   - Mandis Discovered: ${nearbyInsights.mandis.length} APMCs`);
    console.log(`   - Location Context: ${nearbyInsights.locationContext?.userDistrict}, ${nearbyInsights.locationContext?.userState}`);
    if (nearbyInsights.sellingInsights?.highestMandi) {
      console.log(`   - Top Selling Mandi: ${nearbyInsights.sellingInsights.highestMandi.market} (₹${nearbyInsights.sellingInsights.highestMandi.modalPrice}/Qtl)\n`);
    } else {
      console.log('   - Clean insights structure verified.\n');
    }
    passedTests++;

    // -------------------------------------------------------------
    // TEST 8: Crop Farming Calendar Alignment with Punjab
    // -------------------------------------------------------------
    console.log('[TEST 8/10] Testing Farming Calendar Season & Crop Matching...');
    const currentMonth = new Date().getMonth(); // 10 = November
    const activeCalendarMonth = CALENDAR_MONTHS.find((m) => m.monthIndex === currentMonth);

    if (!activeCalendarMonth) {
      throw new Error('Current month not found in CALENDAR_MONTHS dataset.');
    }

    // Verify Punjab crops match the active month
    const matchesPunjab = activeCalendarMonth.relevantCrops.some((c) =>
      profile.currentCrops.includes(c)
    );

    if (!matchesPunjab) {
      throw new Error(`Active month (${activeCalendarMonth.name}) does not align with Punjab crops.`);
    }

    console.log(`✓ PASS 8: Farming Calendar verified for Punjab:`);
    console.log(`   - Active Month: ${activeCalendarMonth.name} (${activeCalendarMonth.subSeason})`);
    console.log(`   - Crop Operations: ${activeCalendarMonth.operations}`);
    console.log(`   - Sowing / Transplant: ${activeCalendarMonth.sowing}`);
    console.log(`   - Punjab Crop Match: True (Relevant crops include: ${activeCalendarMonth.relevantCrops.join(', ')})\n`);
    passedTests++;

    // -------------------------------------------------------------
    // TEST 9: JWT Authentication & Role-Based Access Enforcement
    // -------------------------------------------------------------
    console.log('[TEST 9/10] Testing JWT Session & Role Security...');
    const token = await signToken({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
    });

    const decoded = await verifyToken(token);
    if (!decoded || decoded.userId !== user._id.toString()) {
      throw new Error('Token verification failed for Punjab farmer.');
    }

    // Farmer MUST be denied admin access
    const farmerReq = {
      cookies: {
        get: (name) => (name === 'km_auth_token' ? { value: token } : null),
      },
      headers: new Headers(),
    };
    const adminCheck = await requireAdminSession(farmerReq);
    if (adminCheck.authorized || adminCheck.status !== 403) {
      throw new Error(`Security Breach: Farmer was not blocked with 403. Status: ${adminCheck.status}`);
    }

    console.log('✓ PASS 9: Farmer authentication verified & admin privilege escalation successfully blocked (HTTP 403 Forbidden).\n');
    passedTests++;

    // -------------------------------------------------------------
    // TEST 10: Multi-language Support (Punjabi & English)
    // -------------------------------------------------------------
    console.log('[TEST 10/10] Testing Multilingual Translations for Punjab Farmer...');
    if (!paTranslations.nav || !paTranslations.nav.calendar) {
      throw new Error('Punjabi translation for nav.calendar missing.');
    }
    if (paTranslations.nav.calendar !== 'ਕੈਲੰਡਰ') {
      throw new Error(`Expected 'ਕੈਲੰਡਰ', got: ${paTranslations.nav.calendar}`);
    }
    if (!enTranslations.nav || enTranslations.nav.calendar !== 'Calendar') {
      throw new Error(`Expected 'Calendar' in English, got: ${enTranslations.nav.calendar}`);
    }

    console.log(`✓ PASS 10: Multilingual keys verified:`);
    console.log(`   - English Calendar : "${enTranslations.nav.calendar}"`);
    console.log(`   - Punjabi Calendar : "${paTranslations.nav.calendar}"`);
    console.log(`   - Punjabi Dashboard: "${paTranslations.nav.dashboard}"`);
    console.log(`   - Punjabi My Farm  : "${paTranslations.nav.myFarm}"\n`);
    passedTests++;

    // -------------------------------------------------------------
    // SUMMARY
    // -------------------------------------------------------------
    console.log('========================================================================');
    console.log(`   PUNJAB FARMER E2E AUDIT COMPLETE: ${passedTests}/${totalTests} TESTS PASSED (100% SUCCESS)`);
    console.log('   The application is fully configured and ready for Punjab testing!');
    console.log('========================================================================\n');

    process.exit(0);
  } catch (error) {
    console.error('\n❌ PUNJAB FARMER TEST FAILED:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

runPunjabFarmerE2ETest();
