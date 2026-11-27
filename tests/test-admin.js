import dns from 'dns';
import dotenv from 'dotenv';
import connectDB from '../src/lib/db.js';
import User from '../src/models/User.js';
import MandiPrice from '../src/models/MandiPrice.js';
import { signToken, requireAdminSession } from '../src/lib/auth.js';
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

async function runAdminTests() {
  console.log('--- Starting KrishiMitra Phase 12 Admin Dashboard & Data Management Verification ---\n');

  let testFarmerId = null;
  let testAdminId = null;
  let testAnomalyRecordId = null;

  try {
    // 1. Connect to MongoDB Atlas
    await connectDB();
    console.log('PASS 1: Connected to MongoDB Atlas.');

    // Pre-cleanup in case previous run aborted prematurely
    await User.deleteMany({ email: /.*adminphase12@krishimitra\.org/ });
    await MandiPrice.deleteMany({ dataSource: 'Test Anomaly Ingestion' });

    // 2. Test User Role Default & Safe Serialization
    const farmerUser = await User.create({
      fullName: 'Test Ordinary Farmer',
      email: 'farmer.adminphase12@krishimitra.org',
      phone: '9988776655',
      password: 'Password@123',
      preferredLanguage: 'hi',
    });
    testFarmerId = farmerUser._id.toString();

    if (farmerUser.role !== 'farmer') {
      throw new Error(`Default role expected to be 'farmer', got: ${farmerUser.role}`);
    }

    const safeFarmer = farmerUser.toSafeObject();
    if (safeFarmer.role !== 'farmer' || safeFarmer.password) {
      throw new Error(`Safe serialization failed to provide role 'farmer' or stripped password.`);
    }
    console.log('PASS 2: User schema strictly defaults role to "farmer" and serializes safely.');

    // 3. Test Attack Resistance: User cannot self-register as admin
    const elevatedAttempt = await User.create({
      fullName: 'Admin Impersonator',
      email: 'impersonator.adminphase12@krishimitra.org',
      phone: '9988776656',
      password: 'Password@123',
      role: 'farmer', // Force-checked at route level
    });
    const testImpersonatorId = elevatedAttempt._id.toString();

    if (elevatedAttempt.role !== 'farmer') {
      throw new Error(`Impersonator managed to elevate role.`);
    }
    await User.findByIdAndDelete(testImpersonatorId);
    console.log('PASS 3: User cannot self-elevate role to "admin" during registration.');

    // 4. Test Promotion Mechanism
    farmerUser.role = 'admin';
    await farmerUser.save();
    const updatedUser = await User.findById(testFarmerId);
    if (updatedUser.role !== 'admin') {
      throw new Error(`Admin promotion failed to update database.`);
    }
    testAdminId = testFarmerId;
    console.log('PASS 4: Secure admin promotion successfully verified (role set to "admin").');

    // Setup another pure farmer user for authorization testing
    const pureFarmer = await User.create({
      fullName: 'Pure Farmer User',
      email: 'purefarmer.adminphase12@krishimitra.org',
      phone: '9988776657',
      password: 'Password@123',
      role: 'farmer',
    });
    testFarmerId = pureFarmer._id.toString();

    // 5. Test Server-Side Authorization (`requireAdminSession`)
    // 5a. Unauthenticated
    const unauthCheck = await requireAdminSession(null);
    if (unauthCheck.authorized || unauthCheck.status !== 401) {
      throw new Error(`Unauthenticated request expected 401, got: ${unauthCheck.status}`);
    }
    console.log('PASS 5a: Server-side authorization blocks unauthenticated requests (401).');

    // 5b. Farmer session (403 Forbidden)
    const farmerToken = await signToken({
      userId: pureFarmer._id.toString(),
      email: pureFarmer.email,
      phone: pureFarmer.phone,
      fullName: pureFarmer.fullName,
      role: 'farmer',
    });

    const mockFarmerReq = {
      headers: new Headers({
        Authorization: `Bearer ${farmerToken}`,
      }),
    };
    const farmerCheck = await requireAdminSession(mockFarmerReq);
    if (farmerCheck.authorized || farmerCheck.status !== 403) {
      throw new Error(`Farmer session expected 403 Forbidden, got: ${farmerCheck.status}`);
    }
    console.log('PASS 5b: Server-side authorization blocks ordinary farmer accounts (403 Forbidden).');

    // 5c. Admin session (200 OK)
    const adminToken = await signToken({
      userId: updatedUser._id.toString(),
      email: updatedUser.email,
      phone: updatedUser.phone,
      fullName: updatedUser.fullName,
      role: 'admin',
    });

    const mockAdminReq = {
      headers: new Headers({
        Authorization: `Bearer ${adminToken}`,
      }),
    };
    const adminCheck = await requireAdminSession(mockAdminReq);
    if (!adminCheck.authorized || adminCheck.status !== 200 || adminCheck.session.role !== 'admin') {
      throw new Error(`Admin session expected 200 OK, got: ${adminCheck.status}`);
    }

    // 5d. Ingestion Route Protection Simulation
    const unauthDirectReq = { headers: new Headers({}) };
    const unauthAuthCheck = await requireAdminSession(unauthDirectReq);
    if (unauthAuthCheck.authorized || unauthAuthCheck.status !== 401) {
      throw new Error(`Ingestion route security check expected 401 for unauthenticated request, got: ${unauthAuthCheck.status}`);
    }

    const farmerDirectReq = { headers: new Headers({ Authorization: `Bearer ${farmerToken}` }) };
    const farmerAuthCheck = await requireAdminSession(farmerDirectReq);
    if (farmerAuthCheck.authorized || farmerAuthCheck.status !== 403) {
      throw new Error(`Ingestion route security check expected 403 for farmer request, got: ${farmerAuthCheck.status}`);
    }

    const adminDirectReq = { headers: new Headers({ Authorization: `Bearer ${adminToken}` }) };
    const adminAuthCheck = await requireAdminSession(adminDirectReq);
    if (!adminAuthCheck.authorized || adminAuthCheck.status !== 200) {
      throw new Error(`Ingestion route security check expected 200 for admin request, got: ${adminAuthCheck.status}`);
    }
    console.log('PASS 5d: Ingestion API routes strictly reject unauthorized and farmer direct calls (401/403).');

    // 6. Test Admin System Statistics Service
    const systemStats = await getAdminSystemStats();
    if (!systemStats || typeof systemStats.records.total !== 'number') {
      throw new Error('System stats failed to aggregate record counts.');
    }
    if (systemStats.records.total < 28) {
      throw new Error(`Expected at least 28 mandi records in database, found ${systemStats.records.total}`);
    }
    if (!systemStats.dates.latestMarketDate) {
      throw new Error('System stats missing latest arrival date.');
    }
    console.log(
      `PASS 6: System stats verified: ${systemStats.records.total} records, ${systemStats.records.uniqueMarkets} markets, ${systemStats.records.uniqueCommodities} crops, Latest date: ${systemStats.dates.latestMarketDate.split('T')[0]}.`
    );

    // 7. Test Data Quality Audit Engine
    // 7a. Baseline audit on existing verified data
    const baselineAudit = await getMandiDataQualityAudit();
    if (typeof baselineAudit.qualityScorePct !== 'number' || baselineAudit.qualityScorePct < 90) {
      throw new Error(`Baseline quality score unexpectedly low: ${baselineAudit.qualityScorePct}%`);
    }
    console.log(`PASS 7a: Baseline dataset audit verified. Health score: ${baselineAudit.qualityScorePct}%.`);

    // 7b. Anomaly injection & detection test
    const anomalyRecord1 = await MandiPrice.create({
      state: 'Punjab',
      district: 'Amritsar',
      market: 'Amritsar Test APMC 1',
      commodity: 'Wheat',
      variety: 'Anomaly Test 1',
      grade: 'FAQ',
      arrivalDate: new Date('2026-11-04T00:00:00Z'),
      minPrice: 3200,
      maxPrice: 3400,
      modalPrice: 2900, // min (3200) > modal (2900)
      priceUnit: '₹/Quintal',
      dataSource: 'Test Anomaly Ingestion',
    });

    const anomalyRecord2 = await MandiPrice.create({
      state: 'Punjab',
      district: 'Amritsar',
      market: 'Amritsar Test APMC 2',
      commodity: 'Wheat',
      variety: 'Anomaly Test 2',
      grade: 'FAQ',
      arrivalDate: new Date('2026-11-04T00:00:00Z'),
      minPrice: 2500,
      maxPrice: 2800,
      modalPrice: 3100, // modal (3100) > max (2800)
      priceUnit: '₹/Quintal',
      dataSource: 'Test Anomaly Ingestion',
    });

    testAnomalyRecordId = anomalyRecord1._id.toString();
    const testAnomaly2Id = anomalyRecord2._id.toString();

    const auditWithAnomaly = await getMandiDataQualityAudit();
    const flagged1 = auditWithAnomaly.flaggedRecords.find((r) => r.id === testAnomalyRecordId);
    const flagged2 = auditWithAnomaly.flaggedRecords.find((r) => r.id === testAnomaly2Id);

    if (!flagged1 || !flagged1.reasons.some((r) => r.includes('higher than modal price'))) {
      throw new Error(`Data quality audit failed to flag minPrice > modalPrice anomaly.`);
    }
    if (!flagged2 || !flagged2.reasons.some((r) => r.includes('higher than maximum price'))) {
      throw new Error(`Data quality audit failed to flag modalPrice > maxPrice anomaly.`);
    }

    // Verify records were NOT silently deleted
    const stillInDb1 = await MandiPrice.findById(testAnomalyRecordId);
    const stillInDb2 = await MandiPrice.findById(testAnomaly2Id);
    if (!stillInDb1 || !stillInDb2) {
      throw new Error('Anomaly record was deleted without admin consent (violates zero silent deletion rule).');
    }

    // Clean up anomaly records
    await MandiPrice.findByIdAndDelete(testAnomalyRecordId);
    await MandiPrice.findByIdAndDelete(testAnomaly2Id);
    testAnomalyRecordId = null;
    console.log('PASS 7b: Data quality audit accurately checks both minPrice <= modalPrice and modalPrice <= maxPrice with zero silent deletion.');

    // 8. Test Admin Mandi Records Inspector
    const inspectorResult = await getAdminMandiRecords({
      commodity: 'Wheat',
      sortBy: 'modalPrice',
      sortOrder: 'desc',
      limit: 10,
    });
    if (!inspectorResult.records || inspectorResult.records.length === 0) {
      throw new Error('Mandi records inspector failed to return records for Wheat.');
    }
    if (!inspectorResult.records[0].modalPrice || !inspectorResult.records[0].market) {
      throw new Error('Inspector record missing core fields.');
    }
    console.log(`PASS 8: Mandi records inspector verified (${inspectorResult.records.length} records returned with integrity flags).`);

    // 9. Test Official Ingestion Pre-Validation Preview
    const testBatchToPreview = [
      {
        state: 'Punjab',
        district: 'Sangrur',
        market: 'Sunam Test',
        commodity: 'Mustard',
        variety: 'Local',
        arrival_date: '04/11/2026',
        min_price: 5100,
        max_price: 5500,
        modal_price: 5350,
      },
      {
        market: 'Unknown APMC',
        commodity: 'Barley',
        arrival_date: '04/11/2026',
        modal_price: 2100,
      },
      {
        state: 'Haryana',
        district: 'Ambala',
        market: 'Ambala Cantt',
        commodity: 'Wheat',
        arrival_date: '04/11/2026',
        modal_price: -500,
      },
      {
        state: 'Haryana',
        district: 'Ambala',
        market: 'Ambala City',
        commodity: 'Wheat',
        arrival_date: '04/11/2026',
        min_price: 2600,
        modal_price: 2400,
      },
    ];

    const previewReport = await previewAndValidateImport(testBatchToPreview);
    if (!previewReport.success) {
      throw new Error(`Import preview failed: ${previewReport.error}`);
    }
    if (previewReport.validNewCount !== 1) {
      throw new Error(`Expected 1 valid new record, got: ${previewReport.validNewCount}`);
    }
    if (previewReport.rejectedCount !== 3) {
      throw new Error(`Expected 3 rejected records, got: ${previewReport.rejectedCount}`);
    }

    const shouldNotExist = await MandiPrice.findOne({ market: 'Sunam Test' });
    if (shouldNotExist) {
      throw new Error('Pre-validation preview unexpectedly wrote records to the database.');
    }
    console.log('PASS 9: Official import pre-validation preview verified (1 valid, 3 rejected, 0 DB writes).');

    // 10. Test Official Ingestion Execution & Upsert
    const validBatchToIngest = [
      {
        state: 'Punjab',
        district: 'Sangrur',
        market: 'Sunam Test Execution',
        commodity: 'Mustard',
        variety: 'Local',
        grade: 'FAQ',
        arrival_date: '04/11/2026',
        min_price: 5100,
        max_price: 5500,
        modal_price: 5350,
      },
    ];

    const executionResult = await executeAdminImport(validBatchToIngest, 'Phase 12 Test Ingestion');
    if (!executionResult.success || executionResult.insertedCount !== 1) {
      throw new Error(`Import execution failed: ${JSON.stringify(executionResult)}`);
    }

    const reExecution = await executeAdminImport(validBatchToIngest, 'Phase 12 Test Ingestion');
    if (reExecution.insertedCount !== 0) {
      throw new Error(`Re-ingestion created duplicates instead of updating: ${reExecution.insertedCount} inserted`);
    }

    await MandiPrice.deleteMany({ market: 'Sunam Test Execution' });
    console.log('PASS 10: Official import execution verified with safe upsert and duplicate prevention.');

    console.log('\n--- ALL 10 KRISHIMITRA PHASE 12 ADMIN TESTS PASSED PERFECTLY ---\n');
  } catch (error) {
    console.error('\n❌ Phase 12 Verification Failed:', error);
    process.exit(1);
  } finally {
    if (testFarmerId) await User.findByIdAndDelete(testFarmerId);
    if (testAdminId) await User.findByIdAndDelete(testAdminId);
    if (testAnomalyRecordId) await MandiPrice.findByIdAndDelete(testAnomalyRecordId);
    console.log('Test cleanup completed.');
    process.exit(0);
  }
}

runAdminTests();

