import dotenv from 'dotenv';
import connectDB from '../src/lib/db.js';
import User from '../src/models/User.js';
import { signToken } from '../src/lib/auth.js';
import { POST as analyzePOST } from '../src/app/api/crop-doctor/analyze/route.js';
import { GET as historyGET } from '../src/app/api/crop-doctor/history/route.js';

dotenv.config({ path: '.env.local' });

async function testUpgrades() {
  console.log('--- Testing Crop Doctor Agronomic Upgrades & Safety Rules ---');
  await connectDB();

  const user = await User.findOne({ email: 'trishtha97@gmail.com' });
  const token = await signToken({
    userId: user._id.toString(),
    email: user.email,
    role: user.role,
  });

  const authHeaders = {
    cookies: {
      get: (name) => (name === 'km_auth_token' ? { value: token } : null),
    },
    headers: new Headers({ 'Content-Type': 'application/json' }),
  };

  // 1. Test Healthy Crop Classification
  console.log('\n[TEST 1] Testing HEALTHY_CROP diagnosis outcome...');
  const reqHealthy = {
    ...authHeaders,
    json: async () => ({
      crop: 'Wheat',
      sampleId: 'sample-healthy-wheat',
    }),
  };
  const resHealthy = await analyzePOST(reqHealthy);
  const dataHealthy = await resHealthy.json();
  if (dataHealthy.data?.category !== 'HEALTHY_CROP') {
    throw new Error(`Expected HEALTHY_CROP, got: ${dataHealthy.data?.category}`);
  }
  if (!dataHealthy.data?.immediateChemicalAction?.[0]?.includes('No chemical')) {
    throw new Error('Expected no chemical spray for healthy crop');
  }
  console.log('✓ PASS 1: Healthy crop correctly classified with NO chemical sprays.');

  // 2. Test Abiotic / Wind Damage Classification
  console.log('\n[TEST 2] Testing ABIOTIC_PHYSICAL_DAMAGE diagnosis outcome...');
  const reqWind = {
    ...authHeaders,
    json: async () => ({
      crop: 'Wheat',
      sampleId: 'sample-wind-damage',
    }),
  };
  const resWind = await analyzePOST(reqWind);
  const dataWind = await resWind.json();
  if (dataWind.data?.category !== 'ABIOTIC_PHYSICAL_DAMAGE') {
    throw new Error(`Expected ABIOTIC_PHYSICAL_DAMAGE, got: ${dataWind.data?.category}`);
  }
  if (!dataWind.data?.immediateChemicalAction?.[0]?.includes('No chemical')) {
    throw new Error('Expected no chemical spray for abiotic physical injury');
  }
  console.log('✓ PASS 2: Abiotic physical damage correctly classified with NO chemical sprays.');

  // 3. Test Pre-Harvest Interval (PHI) Safety Lock
  console.log('\n[TEST 3] Testing Pre-Harvest Interval (PHI) Chemical Spray Lock...');
  const reqPhi = {
    ...authHeaders,
    json: async () => ({
      crop: 'Wheat',
      sampleId: 'sample-wheat-rust',
      cropStage: 'Ready for Harvest / Mature',
    }),
  };
  const resPhi = await analyzePOST(reqPhi);
  const dataPhi = await resPhi.json();
  if (!dataPhi.data?.phiWarning) {
    throw new Error('Expected phiWarning: true for mature crop');
  }
  if (!dataPhi.data?.immediateChemicalAction?.[0]?.includes('PRE-HARVEST INTERVAL')) {
    throw new Error('Expected PHI chemical spray lock text');
  }
  console.log('✓ PASS 3: Pre-Harvest Interval (PHI) Lock correctly suppressed all chemical sprays.');

  // 4. Test MongoDB Diagnosis History Retrieval
  console.log('\n[TEST 4] Testing Diagnosis History Persistence in MongoDB...');
  const reqHistory = {
    ...authHeaders,
  };
  const resHistory = await historyGET(reqHistory);
  const dataHistory = await resHistory.json();
  if (!dataHistory.success || !Array.isArray(dataHistory.history) || dataHistory.history.length === 0) {
    throw new Error('Failed to retrieve diagnosis history from MongoDB');
  }
  console.log(`✓ PASS 4: Retrieved ${dataHistory.history.length} persistent diagnosis records from MongoDB.`);

  console.log('\n🎉 ALL 4 AGRONOMIC ACCURACY & SAFETY UPGRADE TESTS PASSED 100%!');
  process.exit(0);
}

testUpgrades().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
