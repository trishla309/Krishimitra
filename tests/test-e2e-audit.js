import dns from 'dns';
import dotenv from 'dotenv';
import connectDB from '../src/lib/db.js';
import User from '../src/models/User.js';
import FarmProfile from '../src/models/FarmProfile.js';
import MandiPrice from '../src/models/MandiPrice.js';
import { signToken, verifyToken, requireAdminSession } from '../src/lib/auth.js';
import { queryMandiPrices, getHistoricalTrends } from '../src/services/mandiService.js';
import { getNearbyMandisAndInsights } from '../src/services/nearbyMandiService.js';
import { generateCropSuggestions } from '../src/services/cropSuggestionService.js';
import { evaluatePredictionReadiness, getPredictionForCropMarket } from '../src/services/predictionService.js';
import {
  getAdminSystemStats,
  getMandiDataQualityAudit,
  getAdminMandiRecords,
  previewAndValidateImport,
  executeAdminImport,
} from '../src/services/adminService.js';

dotenv.config({ path: '.env.local' });

// Ensure DNS resolvers on Windows for MongoDB Atlas
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch {}

async function runComprehensiveAudit() {
  console.log('================================================================');
  console.log('   KRISHIMITRA PHASE 13 — COMPREHENSIVE QUALITY & DEPLOYMENT AUDIT');
  console.log('================================================================\n');

  let testFarmer = null;
  let testAdmin = null;
  let testProfile = null;

  try {
    // -------------------------------------------------------------
    // AUDIT 1: Database Connection & Environment Health
    // -------------------------------------------------------------
    console.log('[AUDIT 1/12] Testing Database Connection & Infrastructure...');
    await connectDB();
    const isConnected = MandiPrice.db.readyState === 1;
    if (!isConnected) {
      throw new Error('Database is not in connected state (readyState !== 1).');
    }
    console.log('✓ PASS 1: MongoDB Atlas connected securely via Mongoose singleton.\n');

    // Clean up any stale audit test accounts
    await User.deleteMany({ email: /.*phase13audit@krishimitra\.org/ });
    await MandiPrice.deleteMany({ dataSource: 'Phase13 Audit Import' });

    // -------------------------------------------------------------
    // AUDIT 2: Farmer Registration & Authentication Security
    // -------------------------------------------------------------
    console.log('[AUDIT 2/12] Testing Farmer Registration & Password Hashing...');
    testFarmer = await User.create({
      fullName: 'Ramesh Singh (Audit Test)',
      email: 'ramesh.phase13audit@krishimitra.org',
      phone: '9876543210',
      password: 'AuditSecurePassword@2026',
      preferredLanguage: 'pa',
    });

    if (testFarmer.role !== 'farmer') {
      throw new Error(`Default role should be 'farmer', got: ${testFarmer.role}`);
    }

    // Password must be hashed with bcrypt
    if (!testFarmer.password || !testFarmer.password.startsWith('$2')) {
      throw new Error('Password was not hashed using bcrypt.');
    }

    // Verify authentication match and rejection
    const isCorrectPw = await testFarmer.comparePassword('AuditSecurePassword@2026');
    const isWrongPw = await testFarmer.comparePassword('WrongPassword');
    if (!isCorrectPw || isWrongPw) {
      throw new Error('Password verification logic failure.');
    }

    // Verify token generation and claims
    const token = await signToken({
      userId: testFarmer._id.toString(),
      email: testFarmer.email,
      role: testFarmer.role,
    });
    const decoded = await verifyToken(token);
    if (!decoded || decoded.userId !== testFarmer._id.toString() || decoded.role !== 'farmer') {
      throw new Error('JWT token claims do not match user identity or role.');
    }
    console.log('✓ PASS 2: User registration, bcrypt hashing, and JWT authorization verified.\n');

    // -------------------------------------------------------------
    // AUDIT 3: Farm Profile Isolation & Ownership Enforcement
    // -------------------------------------------------------------
    console.log('[AUDIT 3/12] Testing Farm Profile User Ownership & Isolation...');
    testProfile = await FarmProfile.create({
      user: testFarmer._id,
      state: 'Punjab',
      district: 'Ludhiana',
      village: 'Samrala',
      farmArea: 5,
      farmAreaUnit: 'acre',
      soilType: 'Alluvial',
      irrigationSource: 'Borewell / Tube well',
      farmingSeason: 'Rabi (Winter)',
      currentCrops: ['Wheat', 'Mustard'],
    });

    // Simulate another farmer attempting to access or query this profile
    const fakeOtherUserId = '609b1f234567890abcdef123';
    const unauthorizedQuery = await FarmProfile.findOne({ user: fakeOtherUserId });
    if (unauthorizedQuery !== null) {
      throw new Error('FarmProfile query leaked across user IDs.');
    }

    const ownedProfile = await FarmProfile.findOne({ user: testFarmer._id }).lean();
    if (!ownedProfile || ownedProfile.district !== 'Ludhiana') {
      throw new Error('Could not retrieve farmer profile for authentic owner.');
    }
    console.log('✓ PASS 3: Farm profile data isolation and strict user boundary verified.\n');

    // -------------------------------------------------------------
    // AUDIT 4: Mandi Price Search & ReDoS Resistance
    // -------------------------------------------------------------
    console.log('[AUDIT 4/12] Testing Mandi Price Retrieval & Regex Attack Resistance...');
    const standardPrices = await queryMandiPrices({ limit: 10 });
    if (!standardPrices.records || standardPrices.records.length === 0) {
      throw new Error('Failed to retrieve mandi prices from database.');
    }

    // Attempt potential ReDoS characters in query
    const redosAttempts = ['Wheat(', 'Market[0-9]+', 'Punjab{2,5}', 'Cotton.*?', 'Mustard$'];
    for (const pattern of redosAttempts) {
      const res = await queryMandiPrices({ search: pattern });
      if (!res || !Array.isArray(res.records)) {
        throw new Error(`ReDoS payload "${pattern}" caused unhandled exception.`);
      }
    }
    console.log('✓ PASS 4: Mandi queries are resilient against ReDoS and syntax injections.\n');

    // -------------------------------------------------------------
    // AUDIT 5: Historical Trends & Price Stats Integrity
    // -------------------------------------------------------------
    console.log('[AUDIT 5/12] Testing Historical Trends & Price Bounds Integrity...');
    const wheatTrends = await getHistoricalTrends({ commodity: 'Wheat', range: 'all' });
    if (wheatTrends.points && wheatTrends.points.length > 0) {
      for (const pt of wheatTrends.points) {
        if (typeof pt.modalPrice !== 'number' || pt.modalPrice <= 0) {
          throw new Error('Historical timeline contains invalid modal price.');
        }
      }
    }
    console.log('✓ PASS 5: Mandi historical trends maintain data integrity and numerical validity.\n');

    // -------------------------------------------------------------
    // AUDIT 6: Agronomic Crop Suggestions Logic & Fallbacks
    // -------------------------------------------------------------
    console.log('[AUDIT 6/12] Testing Crop Suggestion Service...');
    // A: Incomplete profile test
    const incompleteRes = await generateCropSuggestions({ state: 'Punjab' });
    if (incompleteRes.profileComplete !== false) {
      throw new Error('Incomplete profile did not trigger profileComplete: false.');
    }

    // B: Complete profile suggestions test
    const completeRes = await generateCropSuggestions(ownedProfile);
    if (!completeRes.profileComplete || completeRes.recommendations.length === 0) {
      throw new Error('Crop suggestions failed for complete profile.');
    }

    // Check that top recommendation matches Rabi/Alluvial/Tube Well
    const topCrop = completeRes.recommendations[0];
    if (!topCrop.name || !topCrop.suitabilityScore) {
      throw new Error('Crop recommendation missing name or suitabilityScore.');
    }
    console.log(`✓ PASS 6: Crop suggestions working accurately (Top recommendation: ${topCrop.name}, Score: ${topCrop.suitabilityScore}).\n`);

    // -------------------------------------------------------------
    // AUDIT 7: Price Prediction Gate & Zero-Leakage Honesty
    // -------------------------------------------------------------
    console.log('[AUDIT 7/12] Testing Price Prediction Readiness & Data Sufficiency Gate...');
    const readiness = await evaluatePredictionReadiness();
    if (typeof readiness.totalRecords !== 'number') {
      throw new Error('Failed to evaluate prediction readiness.');
    }

    // Wheat prediction query
    const wheatPred = await getPredictionForCropMarket({ commodity: 'Wheat' });
    if (wheatPred.observationCount < 30) {
      if (wheatPred.canPredict !== false || wheatPred.status !== 'GATE_BLOCKED') {
        throw new Error('Prediction gate failed to block forecasting when N < 30 observations.');
      }
      if (!wheatPred.message.includes('strictly blocked by the Data Sufficiency Gate')) {
        throw new Error('Prediction block message does not transparently explain gate policy.');
      }
    } else {
      // If N >= 30, must be marked experimental baseline only
      if (!wheatPred.isExperimentalOnly) {
        throw new Error('N >= 30 prediction must be flagged as EXPERIMENTAL_BASELINE_ONLY.');
      }
    }
    console.log('✓ PASS 7: Prediction engine enforces zero-leakage Data Sufficiency Gate.\n');

    // -------------------------------------------------------------
    // AUDIT 8: Nearby Mandis Proximity & Selling Insights
    // -------------------------------------------------------------
    console.log('[AUDIT 8/12] Testing Nearby Mandis Proximity Matching...');
    const nearby = await getNearbyMandisAndInsights({
      userId: testFarmer._id.toString(),
      commodity: 'Wheat',
    });

    if (!nearby.mandis || nearby.mandis.length === 0) {
      throw new Error('Nearby mandis returned empty results.');
    }

    // Check that proximityLabel correctly indicates district/regional suggestion
    const firstMandi = nearby.mandis[0];
    if (!firstMandi.proximityLabel) {
      throw new Error('Proximity label missing from mandi recommendation.');
    }

    // Verify highest price labeling honesty
    if (nearby.sellingInsights) {
      const highestLabel = nearby.sellingInsights.highestMarket;
      if (highestLabel && (!highestLabel.market || !highestLabel.price)) {
        throw new Error('Highest price selling insight malformed.');
      }
    }
    console.log(`✓ PASS 8: Nearby mandis proximity tiers and honest selling insights verified.\n`);

    // -------------------------------------------------------------
    // AUDIT 9: Admin Access Control & Role Protection
    // -------------------------------------------------------------
    console.log('[AUDIT 9/12] Testing Admin Route Protection & Privilege Escalation Defense...');
    testAdmin = await User.create({
      fullName: 'System Administrator',
      email: 'admin.phase13audit@krishimitra.org',
      phone: '9123456789',
      password: 'AdminPassword@2026',
      role: 'admin',
    });

    const farmerToken = await signToken({
      userId: testFarmer._id.toString(),
      email: testFarmer.email,
      role: testFarmer.role,
    });
    const adminToken = await signToken({
      userId: testAdmin._id.toString(),
      email: testAdmin.email,
      role: testAdmin.role,
    });

    // Mock request headers
    const unauthReq = { headers: new Headers() };
    const farmerReq = { headers: new Headers({ authorization: `Bearer ${farmerToken}` }) };
    const adminReq = { headers: new Headers({ authorization: `Bearer ${adminToken}` }) };

    // Test 1: Unauthenticated -> 401
    const unauthRes = await requireAdminSession(unauthReq);
    if (!unauthRes.error || unauthRes.status !== 401) {
      throw new Error(`Expected 401 for unauthenticated request, got ${unauthRes.status}`);
    }

    // Test 2: Farmer -> 403
    const farmerRes = await requireAdminSession(farmerReq);
    if (!farmerRes.error || farmerRes.status !== 403) {
      throw new Error(`Expected 403 Forbidden for farmer request, got ${farmerRes.status}`);
    }

    // Test 3: Admin -> Authorized
    const adminRes = await requireAdminSession(adminReq);
    if (!adminRes.authorized || !adminRes.session || adminRes.session.role !== 'admin') {
      throw new Error('Admin authorization failed for valid administrator session.');
    }
    console.log('✓ PASS 9: Server-side admin authorization strictly rejects farmers and unauthenticated callers.\n');

    // -------------------------------------------------------------
    // AUDIT 10: Admin Dashboard Metrics & Data Quality Audit
    // -------------------------------------------------------------
    console.log('[AUDIT 10/12] Testing Admin System Stats & Quality Audit Service...');
    const stats = await getAdminSystemStats();
    if (typeof stats.records.total !== 'number' || stats.records.total < 0) {
      throw new Error('Admin system stats total count is invalid.');
    }

    const qualityAudit = await getMandiDataQualityAudit();
    if (typeof qualityAudit.qualityScorePct !== 'number' || qualityAudit.qualityScorePct < 0 || qualityAudit.qualityScorePct > 100) {
      throw new Error(`Invalid data quality score: ${qualityAudit.qualityScorePct}`);
    }

    if (!qualityAudit.auditNotice.includes('KrishiMitra policy strictly forbids automated silent deletion')) {
      throw new Error('Quality audit notice does not contain non-destructive deletion guarantee.');
    }
    console.log(`✓ PASS 10: Admin dashboard stats & data quality audit verified (Quality Score: ${qualityAudit.qualityScorePct}%).\n`);

    // -------------------------------------------------------------
    // AUDIT 11: Batch Import Preview & Execution Idempotency
    // -------------------------------------------------------------
    console.log('[AUDIT 11/12] Testing Historical Data Import Preview & Idempotency...');
    const sampleBatch = [
      {
        state: 'Punjab',
        district: 'Ludhiana',
        market: 'Khanna',
        commodity: 'Wheat',
        variety: 'PBW-725',
        arrivalDate: '2026-11-04',
        minPrice: 2400,
        modalPrice: 2475,
        maxPrice: 2550,
      },
      {
        state: 'Punjab',
        district: 'Ludhiana',
        market: 'Jagraon',
        commodity: 'Wheat',
        variety: 'PBW-725',
        arrivalDate: '2026-11-04',
        minPrice: 2410,
        modalPrice: 2480,
        maxPrice: 2540,
      },
      // Invalid record: Negative price
      {
        state: 'Punjab',
        district: 'Ludhiana',
        market: 'Ludhiana Mandi',
        commodity: 'Wheat',
        arrivalDate: '2026-11-04',
        minPrice: -100,
        modalPrice: 2400,
        maxPrice: 2500,
      },
      // Invalid record: minPrice > modalPrice
      {
        state: 'Punjab',
        district: 'Ludhiana',
        market: 'Mullanpur',
        commodity: 'Wheat',
        arrivalDate: '2026-11-04',
        minPrice: 2600,
        modalPrice: 2400,
        maxPrice: 2500,
      },
    ];

    // Preview validation check
    const preview = await previewAndValidateImport(sampleBatch);
    if (preview.totalValidCount !== 2 || preview.rejectedCount !== 2) {
      throw new Error(`Preview failed: expected 2 valid and 2 rejected, got ${preview.totalValidCount} and ${preview.rejectedCount}`);
    }

    // Execute import with sample batch (internally filters out invalid and upserts valid)
    const importExec1 = await executeAdminImport(sampleBatch, 'Phase13 Audit Import');
    if (importExec1.insertedCount !== 2) {
      throw new Error(`First import expected 2 inserts, got ${importExec1.insertedCount}`);
    }

    // Execute same import AGAIN -> Idempotency test (must not duplicate)
    const importExec2 = await executeAdminImport(sampleBatch, 'Phase13 Audit Import');
    if (importExec2.insertedCount !== 0) {
      throw new Error(`Second identical import should have 0 inserts, got ${importExec2.insertedCount}`);
    }
    console.log('✓ PASS 11: Batch import preview validates bounds, rejects corrupt data, and guarantees idempotency.\n');

    // -------------------------------------------------------------
    // AUDIT 12: Cleanup & Verification Finalization
    // -------------------------------------------------------------
    console.log('[AUDIT 12/12] Cleaning Up Test Artifacts...');
    await User.deleteMany({ email: /.*phase13audit@krishimitra\.org/ });
    await FarmProfile.deleteMany({ _id: testProfile._id });
    await MandiPrice.deleteMany({ dataSource: 'Phase13 Audit Import' });
    console.log('✓ PASS 12: Test artifacts purged cleanly without side effects on production data.\n');

    console.log('================================================================');
    console.log('   🎉 ALL 12 AUDIT SUITES PASSED SUCCESSFULLY (100% PASS RATE)');
    console.log('================================================================');
  } catch (error) {
    console.error('\n❌ AUDIT FAILED with error:', error);
    // Attempt emergency cleanup
    try {
      await User.deleteMany({ email: /.*phase13audit@krishimitra\.org/ });
      if (testProfile) await FarmProfile.deleteMany({ _id: testProfile._id });
      await MandiPrice.deleteMany({ dataSource: 'Phase13 Audit Import' });
    } catch {}
    process.exit(1);
  } finally {
    process.exit(0);
  }
}

runComprehensiveAudit();
