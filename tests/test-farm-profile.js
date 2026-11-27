const dns = require('dns');
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch {}

require('dotenv').config({ path: '.env.local' });
const mongoose = require('mongoose');

async function runTests() {
  console.log('--- Starting KrishiMitra Farm Profile & Dashboard Verification ---');

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('FAIL: MONGODB_URI not found in .env.local');
    process.exit(1);
  }

  await mongoose.connect(uri);
  console.log('PASS 1: Connected to MongoDB.');

  const { default: User } = await import('../src/models/User.js');
  const { default: FarmProfile } = await import('../src/models/FarmProfile.js');

  const userAEmail = `test.user.a.${Date.now()}@example.com`;
  const userBEmail = `test.user.b.${Date.now()}@example.com`;

  // 1. Create two separate test users
  const userA = new User({
    fullName: 'Farmer A (Punjab)',
    email: userAEmail,
    phone: `98${Math.floor(10000000 + Math.random() * 90000000)}`,
    password: 'Password@1234',
    preferredLanguage: 'pa',
  });
  await userA.save();

  const userB = new User({
    fullName: 'Farmer B (Haryana)',
    email: userBEmail,
    phone: `99${Math.floor(10000000 + Math.random() * 90000000)}`,
    password: 'Password@1234',
    preferredLanguage: 'hi',
  });
  await userB.save();
  console.log('PASS 2: Created two isolated test users.');

  // 2. Create Farm Profile for User A
  const farmProfileA = new FarmProfile({
    user: userA._id,
    state: 'Punjab',
    district: 'Ludhiana',
    village: 'Khanna',
    farmArea: 12.5,
    farmAreaUnit: 'acre',
    soilType: 'Alluvial',
    irrigationSource: 'Borewell / Tube well',
    farmingSeason: 'Rabi (Winter)',
    currentCrops: ['Wheat', 'Mustard'],
  });
  await farmProfileA.save();
  console.log('PASS 3: Saved farm profile for User A in MongoDB.');

  // 3. Validation: Missing required field should fail
  let validationCaught = false;
  try {
    const invalidProfile = new FarmProfile({
      user: userB._id,
      state: '',
      district: 'Karnal',
      farmArea: -5,
    });
    await invalidProfile.save();
  } catch (err) {
    validationCaught = true;
  }
  if (!validationCaught) {
    console.error('FAIL: Invalid farm profile did not trigger validation error!');
    process.exit(1);
  }
  console.log('PASS 4: Server-side validation rejected invalid/missing profile fields.');

  // 4. Retrieve saved profile for User A
  const retrievedA = await FarmProfile.findOne({ user: userA._id }).lean();
  if (
    !retrievedA ||
    retrievedA.state !== 'Punjab' ||
    retrievedA.district !== 'Ludhiana' ||
    retrievedA.farmArea !== 12.5
  ) {
    console.error('FAIL: Retrieved profile data mismatch for User A.');
    process.exit(1);
  }
  console.log('PASS 5: Successfully retrieved User A farm profile with exact fields.');

  // 5. Update / Edit Profile for User A
  await FarmProfile.findOneAndUpdate(
    { user: userA._id },
    {
      $set: {
        farmArea: 15.0,
        village: 'Khanna Kalan',
        currentCrops: ['Wheat', 'Mustard', 'Gram'],
      },
    },
    { new: true }
  );

  const updatedA = await FarmProfile.findOne({ user: userA._id }).lean();
  if (updatedA.farmArea !== 15.0 || updatedA.village !== 'Khanna Kalan' || updatedA.currentCrops.length !== 3) {
    console.error('FAIL: Profile update failed to persist in MongoDB.');
    process.exit(1);
  }
  console.log('PASS 6: Successfully updated and verified modified profile fields in MongoDB.');

  // 6. User Isolation Check: User B has no profile yet
  const profileForB = await FarmProfile.findOne({ user: userB._id }).lean();
  if (profileForB !== null) {
    console.error('FAIL: User B unexpectedly retrieved a profile!');
    process.exit(1);
  }
  console.log('PASS 7: User-specific isolation verified; User B cannot see User A profile.');

  // 7. Duplicate Prevention Check: Cannot create second profile for User A
  let duplicateCaught = false;
  try {
    const duplicateProfileA = new FarmProfile({
      user: userA._id,
      state: 'Punjab',
      district: 'Patiala',
      farmArea: 8.0,
    });
    await duplicateProfileA.save();
  } catch (err) {
    if (err.code === 11000 || err.message.includes('duplicate')) {
      duplicateCaught = true;
    }
  }
  if (!duplicateCaught) {
    console.error('FAIL: Duplicate farm profile for User A was not rejected by unique index!');
    process.exit(1);
  }
  console.log('PASS 8: Unique constraint verified; duplicate farm profile for same user rejected.');

  // Clean up test records
  await FarmProfile.deleteMany({ user: { $in: [userA._id, userB._id] } });
  await User.deleteMany({ _id: { $in: [userA._id, userB._id] } });
  console.log('PASS 9: Test records cleaned up from database.');

  await mongoose.connection.close();
  console.log('--- All 9 Farm Profile & Dashboard Tests Passed! ---');
  process.exit(0);
}

runTests().catch((err) => {
  console.error('Test execution error:', err);
  process.exit(1);
});

