import dns from 'dns';
import dotenv from 'dotenv';
import connectDB from '../src/lib/db.js';
import User from '../src/models/User.js';
import FarmProfile from '../src/models/FarmProfile.js';
import MandiPrice from '../src/models/MandiPrice.js';
import { getNearbyMandisAndInsights } from '../src/services/nearbyMandiService.js';

dotenv.config({ path: '.env.local' });

// Ensure DNS resolvers for MongoDB Atlas on Windows
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch {}

async function runNearbyMandisTests() {
  console.log('--- Starting KrishiMitra Phase 11 Nearby Mandis & Selling Insights Verification ---');

  let testUserId = null;

  try {
    // 1. Connect to MongoDB Atlas
    await connectDB();
    console.log('PASS 1: Connected to MongoDB Atlas.');

    // 2. Setup a temporary test user and farm profile (Punjab / Ludhiana)
    const testUser = await User.create({
      fullName: 'Test Farmer Phase11',
      email: 'farmer.phase11@test.krishimitra.org',
      phone: '9876543219',
      password: 'Password@123',
      preferredLanguage: 'pa',
    });
    testUserId = testUser._id.toString();

    await FarmProfile.create({
      user: testUserId,
      state: 'Punjab',
      district: 'Ludhiana',
      village: 'Khanna',
      farmArea: 6,
      farmAreaUnit: 'acre',
      soilType: 'Alluvial',
      irrigationSource: 'Borewell / Tube well',
      farmingSeason: 'Rabi (Winter)',
      currentCrops: ['Wheat', 'Paddy'],
    });
    console.log('PASS 2: Test farmer profile created (Punjab, Ludhiana, Crops: Wheat, Paddy).');

    // 3. Test District Matching (Ludhiana farmer looking for Wheat)
    const wheatResult = await getNearbyMandisAndInsights({
      userId: testUserId,
      commodity: 'Wheat',
      sortBy: 'relevance',
    });

    if (!wheatResult.success || !wheatResult.mandis || wheatResult.mandis.length === 0) {
      throw new Error('FAIL: Expected wheat mandis to be returned.');
    }

    // First items must be DISTRICT_MATCH
    const firstMandi = wheatResult.mandis[0];
    if (firstMandi.matchLevel !== 'DISTRICT_MATCH' || firstMandi.district.toLowerCase() !== 'ludhiana') {
      throw new Error(`FAIL: Expected first mandi to be DISTRICT_MATCH for Ludhiana, got ${firstMandi.matchLevel} (${firstMandi.district}).`);
    }
    console.log(`PASS 3: District matching verified. Top recommendation: ${firstMandi.market} (${firstMandi.proximityLabel}).`);

    // 4. Test Same-State and Regional Matching
    const districtMandis = wheatResult.mandis.filter((m) => m.matchLevel === 'DISTRICT_MATCH');
    const sameStateMandis = wheatResult.mandis.filter((m) => m.matchLevel === 'SAME_STATE_NEARBY');
    const regionalMandis = wheatResult.mandis.filter((m) => m.matchLevel === 'OTHER_REGION');

    if (districtMandis.length === 0) {
      throw new Error('FAIL: Expected at least 1 district match in Ludhiana.');
    }
    console.log(`PASS 4: Match tier breakdown verified: ${districtMandis.length} District, ${sameStateMandis.length} Same-State, ${regionalMandis.length} Regional.`);

    // 5. Test Selling Insights Calculations (Highest, Lowest, Spread, Date Labeling)
    const insights = wheatResult.sellingInsights;
    if (!insights || !insights.highestMandi || !insights.lowestMandi) {
      throw new Error('FAIL: Selling insights must calculate highest and lowest mandis.');
    }
    if (typeof insights.priceDifference !== 'number' || insights.priceDifference < 0) {
      throw new Error('FAIL: Price difference must be a non-negative number.');
    }
    if (insights.highestMandi.modalPrice < insights.lowestMandi.modalPrice) {
      throw new Error('FAIL: Highest modal price cannot be less than lowest modal price.');
    }
    if (!Array.isArray(insights.summarySentences) || insights.summarySentences.length < 2) {
      throw new Error('FAIL: Dynamic summary sentences must be provided.');
    }
    // Verify date labeling: when date is not calendar today, must label as Highest Available Reported Price
    if (insights.isToday !== false) {
      throw new Error('FAIL: isToday must be false when marketDate is a previous calendar date.');
    }
    if (!insights.highestRateLabel.includes('Highest Available Reported Price')) {
      throw new Error(`FAIL: Expected highestRateLabel to say 'Highest Available Reported Price', got '${insights.highestRateLabel}'.`);
    }
    console.log(`PASS 5: Selling insights verified (Label: "${insights.highestRateLabel}", Highest: ${insights.highestMandi.market} ₹${insights.highestMandi.modalPrice}/Qtl on ${insights.highestMandi.arrivalDate}, Spread: ₹${insights.priceDifference}/Qtl).`);

    // 6. Test Sorting Functionality
    const sortDescResult = await getNearbyMandisAndInsights({
      userId: testUserId,
      commodity: 'Wheat',
      sortBy: 'price_desc',
    });
    for (let i = 0; i < sortDescResult.mandis.length - 1; i++) {
      if (sortDescResult.mandis[i].modalPrice < sortDescResult.mandis[i + 1].modalPrice) {
        throw new Error('FAIL: price_desc sorting is not ordered highest to lowest.');
      }
    }

    const sortAscResult = await getNearbyMandisAndInsights({
      userId: testUserId,
      commodity: 'Wheat',
      sortBy: 'price_asc',
    });
    for (let i = 0; i < sortAscResult.mandis.length - 1; i++) {
      if (sortAscResult.mandis[i].modalPrice > sortAscResult.mandis[i + 1].modalPrice) {
        throw new Error('FAIL: price_asc sorting is not ordered lowest to highest.');
      }
    }
    console.log('PASS 6: Sorting by price_desc and price_asc verified.');

    // 7. Test Crop Filtering (Paddy)
    const paddyResult = await getNearbyMandisAndInsights({
      userId: testUserId,
      commodity: 'Paddy',
    });
    const allPaddy = paddyResult.mandis.every((m) => m.commodity.toLowerCase() === 'paddy');
    if (!allPaddy || paddyResult.mandis.length === 0) {
      throw new Error('FAIL: Crop filter must strictly return only records for Paddy.');
    }
    console.log(`PASS 7: Crop filtering verified (${paddyResult.mandis.length} Paddy mandis returned).`);

    // 8. Test Incomplete/Unauthenticated Profile Handling
    const noProfileResult = await getNearbyMandisAndInsights({
      userId: null,
      commodity: 'Cotton',
      state: 'Punjab',
      district: 'Bathinda',
    });
    if (!noProfileResult.success || noProfileResult.userLocation.hasSavedProfile !== false) {
      throw new Error('FAIL: Non-profile manual query should have hasSavedProfile: false.');
    }
    const bathindaMatch = noProfileResult.mandis.find((m) => m.district.toLowerCase() === 'bathinda');
    if (!bathindaMatch || bathindaMatch.matchLevel !== 'DISTRICT_MATCH') {
      throw new Error('FAIL: Manual district override must match Bathinda as DISTRICT_MATCH.');
    }
    console.log('PASS 8: Incomplete profile manual fallback verified (Bathinda matched via manual params).');

    // 9. Test Date & Price Unit Consistency, District Disclaimers, and Data Sources
    const allHaveDates = wheatResult.mandis.every((m) => m.arrivalDate && typeof m.arrivalDate === 'string');
    const allHaveUnits = wheatResult.mandis.every((m) => m.priceUnit === '₹/Quintal');
    if (!allHaveDates || !allHaveUnits) {
      throw new Error('FAIL: Every mandi record must specify a valid arrivalDate and priceUnit.');
    }
    const hasDistrictDisclaimer = wheatResult.limitations.some(
      (l) => l.includes('administrative district-based') && l.includes('regional suggestions')
    );
    const hasMappingSource = wheatResult.limitations.some(
      (l) => l.includes('official Agmarknet / APMC records')
    );
    if (!hasDistrictDisclaimer || !hasMappingSource) {
      throw new Error('FAIL: Limitations must explain district-based regional matching and official mapping source.');
    }
    console.log('PASS 9: Date consistency, unit normalization (₹/Quintal), district-based regional disclaimer, and official Agmarknet mapping source verified.');

    // 10. Clean up test data
    await FarmProfile.deleteOne({ user: testUserId });
    await User.findByIdAndDelete(testUserId);
    console.log('PASS 10: Cleaned up test user and farm profile from database.');

    console.log('--- All 10 Nearby Mandis & Selling Insights Tests Passed Successfully! ---');
    process.exit(0);
  } catch (error) {
    if (testUserId) {
      try {
        await FarmProfile.deleteOne({ user: testUserId });
        await User.findByIdAndDelete(testUserId);
      } catch {}
    }
    console.error('Test execution failed:', error);
    process.exit(1);
  }
}

runNearbyMandisTests();

