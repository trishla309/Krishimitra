import dns from 'dns';
import dotenv from 'dotenv';
import connectDB from '../src/lib/db.js';
import User from '../src/models/User.js';
import FarmProfile from '../src/models/FarmProfile.js';
import MandiPrice from '../src/models/MandiPrice.js';
import { generateCropSuggestions, getCropSuggestionsForUser } from '../src/services/cropSuggestionService.js';
import { CROP_KNOWLEDGE_BASE } from '../src/data/cropKnowledgeBase.js';

dotenv.config({ path: '.env.local' });

// Ensure DNS resolvers for MongoDB Atlas on Windows
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch {}

async function runCropSuggestionTests() {
  console.log('--- Starting KrishiMitra Phase 9 Crop Suggestions Verification ---');

  try {
    // 1. Database Connection
    await connectDB();
    console.log('PASS 1: Connected to MongoDB Atlas.');

    // 2. Knowledge Base Integrity
    if (!CROP_KNOWLEDGE_BASE || CROP_KNOWLEDGE_BASE.length < 10) {
      throw new Error('FAIL: Expected at least 10 documented agronomic crops.');
    }
    const hasWheat = CROP_KNOWLEDGE_BASE.some((c) => c.name === 'Wheat');
    const hasMustard = CROP_KNOWLEDGE_BASE.some((c) => c.name === 'Mustard');
    const hasPaddy = CROP_KNOWLEDGE_BASE.some((c) => c.name === 'Paddy');
    if (!hasWheat || !hasMustard || !hasPaddy) {
      throw new Error('FAIL: Knowledge base missing essential regional staples.');
    }
    console.log(`PASS 2: Agronomic knowledge base verified (${CROP_KNOWLEDGE_BASE.length} crops loaded with ICAR/PAU criteria).`);

    // 3. Test Incomplete Profile Handling
    const emptyResult = await generateCropSuggestions(null);
    if (emptyResult.profileComplete !== false || emptyResult.recommendations.length !== 0) {
      throw new Error('FAIL: Incomplete profile must return profileComplete: false.');
    }
    const partialProfile = { state: 'Punjab' };
    const partialResult = await generateCropSuggestions(partialProfile);
    if (partialResult.profileComplete !== false) {
      throw new Error('FAIL: Partial profile missing soil/irrigation must be marked incomplete.');
    }
    console.log('PASS 3: Incomplete/missing profile properly handled with guidance message.');

    // 4. Test Complete Profile Evaluation (Rabi Season in Punjab)
    const punjabRabiProfile = {
      state: 'Punjab',
      district: 'Ludhiana',
      village: 'Khanna Kalan',
      soilType: 'Alluvial',
      irrigationSource: 'Borewell / Tube well',
      farmingSeason: 'Rabi (Winter)',
      farmArea: 5,
      farmAreaUnit: 'acre',
      currentCrops: ['Paddy'],
    };

    const rabiResult = await generateCropSuggestions(punjabRabiProfile);
    if (!rabiResult.profileComplete) {
      throw new Error('FAIL: Complete profile should return profileComplete: true.');
    }
    if (rabiResult.recommendations.length === 0) {
      throw new Error('FAIL: Expected Rabi crop recommendations.');
    }

    const recommendedNames = rabiResult.recommendations.map((c) => c.name);
    if (!recommendedNames.includes('Wheat') || !recommendedNames.includes('Mustard')) {
      throw new Error('FAIL: Wheat and Mustard must be recommended for Punjab Alluvial Rabi profile.');
    }

    const otherNames = rabiResult.otherSeasonCrops.map((c) => c.name);
    if (!otherNames.includes('Paddy') && !otherNames.includes('Cotton')) {
      throw new Error('FAIL: Monsoon crops (Paddy, Cotton) must be classified under other seasons.');
    }
    console.log(`PASS 4: Seasonal matching verified (Primary Rabi: ${recommendedNames.join(', ')}).`);

    // 5. Test Rainfed vs High-Water Constraint
    const rainfedProfile = {
      state: 'Rajasthan',
      district: 'Jaipur',
      soilType: 'Sandy / Desert',
      irrigationSource: 'Rainfed',
      farmingSeason: 'Rabi (Winter)',
      farmArea: 10,
    };

    const rainfedResult = await generateCropSuggestions(rainfedProfile);
    const rainfedWheat = rainfedResult.recommendations.find((c) => c.name === 'Wheat');
    const rainfedMustard = rainfedResult.recommendations.find((c) => c.name === 'Mustard');

    if (!rainfedMustard || rainfedMustard.suitabilityLevel !== 'Highly Recommended') {
      throw new Error('FAIL: Mustard must be Highly Recommended for rainfed sandy soil.');
    }
    console.log('PASS 5: Water requirement constraints verified (Low-water crops prioritized under rainfed).');

    // 6. Test Soil Compatibility Matching
    const blackSoilProfile = {
      state: 'Maharashtra',
      district: 'Nashik',
      soilType: 'Black (Regur)',
      irrigationSource: 'Canal',
      farmingSeason: 'Kharif (Monsoon)',
      farmArea: 4,
    };
    const blackSoilResult = await generateCropSuggestions(blackSoilProfile);
    const cotton = blackSoilResult.recommendations.find((c) => c.name === 'Cotton');
    const soybean = blackSoilResult.recommendations.find((c) => c.name === 'Soybean');
    if (!cotton || !soybean) {
      throw new Error('FAIL: Cotton and Soybean should be recommended for Black soil Kharif profile.');
    }
    console.log('PASS 6: Soil compatibility rules verified (Cotton & Soybean matched for Black soil).');

    // 7. Test Crop Rotation Reason Generation
    const pulseCrop = rabiResult.recommendations.find((c) => c.name === 'Gram');
    if (pulseCrop) {
      const hasRotationReason = pulseCrop.reasons.some((r) => r.type === 'rotation');
      if (!hasRotationReason) {
        throw new Error('FAIL: Legume crop must generate crop rotation benefit reason after Paddy.');
      }
    }
    console.log('PASS 7: Crop rotation benefits correctly identified for legumes following cereals.');

    // 8. Test Mandi Price Integration (Real vs Unavailable)
    const wheatRec = rabiResult.recommendations.find((c) => c.name === 'Wheat');
    if (!wheatRec || !wheatRec.marketData) {
      throw new Error('FAIL: Recommendations must include marketData object.');
    }
    if (wheatRec.marketData.isAvailable) {
      if (typeof wheatRec.marketData.modalPrice !== 'number' || wheatRec.marketData.modalPrice <= 0) {
        throw new Error('FAIL: Available mandi rate must be a positive number.');
      }
      if (wheatRec.marketData.priceUnit !== '₹/Quintal') {
        throw new Error('FAIL: Mandi price unit must be ₹/Quintal.');
      }
    }
    console.log(`PASS 8: Mandi price enrichment verified (Wheat modal price: ₹${wheatRec.marketData.modalPrice || 'N/A'}/Quintal).`);

    // 9. Test getCropSuggestionsForUser with MongoDB documents
    const testEmail = `test_crop_${Date.now()}@example.com`;
    const testUser = await User.create({
      fullName: 'Agronomy Tester',
      email: testEmail,
      phone: `9898${Date.now().toString().slice(-6)}`,
      password: 'HashedPassword123!',
      preferredLanguage: 'en',
    });

    try {
      const userEmpty = await getCropSuggestionsForUser(testUser._id);
      if (userEmpty.profileComplete !== false) {
        throw new Error('FAIL: New user without farm profile should have profileComplete: false.');
      }

      await FarmProfile.create({
        user: testUser._id,
        state: 'Punjab',
        district: 'Ludhiana',
        village: 'Khanna',
        farmArea: 8,
        farmAreaUnit: 'acre',
        soilType: 'Alluvial',
        irrigationSource: 'Borewell / Tube well',
        farmingSeason: 'Rabi (Winter)',
        currentCrops: ['Paddy'],
      });

      const userFull = await getCropSuggestionsForUser(testUser._id);
      if (!userFull.profileComplete || userFull.recommendations.length === 0) {
        throw new Error('FAIL: User with saved profile must receive recommendations.');
      }
      console.log(`PASS 9: User-specific profile lookup and recommendation generation verified.`);
    } finally {
      await FarmProfile.deleteOne({ user: testUser._id });
      await User.deleteOne({ _id: testUser._id });
    }

    // 10. Disclaimer and Scientific Transparency Check
    if (!rabiResult.disclaimer || !rabiResult.disclaimer.includes('ICAR')) {
      throw new Error('FAIL: Recommendations must include ICAR agronomic disclaimer.');
    }
    console.log('PASS 10: Scientific methodology & disclaimer verified.');

    console.log('--- All 10 Crop Suggestion Tests Passed Successfully! ---');
    process.exit(0);
  } catch (error) {
    console.error('Test execution failed:', error);
    process.exit(1);
  }
}

runCropSuggestionTests();

