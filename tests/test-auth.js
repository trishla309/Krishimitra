const dns = require('dns');
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch {}

require('dotenv').config({ path: '.env.local' });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Dynamically import ESM modules
async function runTests() {
  console.log('--- Starting KrishiMitra Backend Auth Verification ---');

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('FAIL: MONGODB_URI not found in .env.local');
    process.exit(1);
  }

  // 1. Database Connection
  await mongoose.connect(uri);
  console.log('PASS 1: Connected to MongoDB successfully.');

  // Import User model (using dynamic import for ESM/CommonJS boundary)
  const { default: User } = await import('../src/models/User.js');
  const { signToken, verifyToken, normalizeEmail, normalizePhone } = await import('../src/lib/auth.js');

  const testEmail = `test.farmer.${Date.now()}@krishimitra.org`;
  const testPhone = '9812345678';
  const testPassword = 'Password@1234';

  // Clean up any stale test user with same phone if exists
  await User.deleteMany({ phone: testPhone });

  // 2. Normalization check
  const normalizedEmail = normalizeEmail(`  ${testEmail.toUpperCase()}  `);
  if (normalizedEmail !== testEmail.toLowerCase()) {
    console.error(`FAIL: Email normalization mismatch: ${normalizedEmail}`);
    process.exit(1);
  }
  const normalizedPhone = normalizePhone('+91 98123-45678');
  if (normalizedPhone !== testPhone) {
    console.error(`FAIL: Phone normalization mismatch: ${normalizedPhone}`);
    process.exit(1);
  }
  console.log('PASS 2: Email and phone normalization working correctly.');

  // 3. User Registration & Password Hashing
  const newUser = new User({
    fullName: 'Ramesh Patel',
    email: testEmail,
    phone: testPhone,
    password: testPassword,
    preferredLanguage: 'hi',
  });

  await newUser.save();
  console.log('PASS 3: User registered and saved to MongoDB.');

  // Verify password was hashed and not stored in plain text
  const savedUser = await User.findById(newUser._id).select('+password');
  if (savedUser.password === testPassword) {
    console.error('FAIL: Password stored in plain text!');
    process.exit(1);
  }
  const isHashValid = await bcrypt.compare(testPassword, savedUser.password);
  if (!isHashValid) {
    console.error('FAIL: Hashed password failed bcrypt comparison.');
    process.exit(1);
  }
  console.log('PASS 4: Password securely hashed with bcrypt (never stored in plain text).');

  // Verify toSafeObject excludes password
  const safeObj = savedUser.toSafeObject();
  if (safeObj.password) {
    console.error('FAIL: toSafeObject leaked password hash!');
    process.exit(1);
  }
  console.log('PASS 5: Safe user serialization excludes password hash.');

  // 4. Duplicate Email Rejection
  let duplicateEmailCaught = false;
  try {
    const dupEmailUser = new User({
      fullName: 'Another Farmer',
      email: testEmail,
      phone: '9876543210',
      password: 'DifferentPassword123',
    });
    await dupEmailUser.save();
  } catch (err) {
    if (err.code === 11000 || err.message.includes('duplicate')) {
      duplicateEmailCaught = true;
    }
  }
  if (!duplicateEmailCaught) {
    console.error('FAIL: Duplicate email was not rejected by MongoDB unique index!');
    process.exit(1);
  }
  console.log('PASS 6: Duplicate email rejected cleanly.');

  // 5. Duplicate Phone Rejection
  let duplicatePhoneCaught = false;
  try {
    const dupPhoneUser = new User({
      fullName: 'Another Farmer',
      email: `another.${Date.now()}@example.com`,
      phone: testPhone,
      password: 'DifferentPassword123',
    });
    await dupPhoneUser.save();
  } catch (err) {
    if (err.code === 11000 || err.message.includes('duplicate')) {
      duplicatePhoneCaught = true;
    }
  }
  if (!duplicatePhoneCaught) {
    console.error('FAIL: Duplicate mobile number was not rejected by MongoDB unique index!');
    process.exit(1);
  }
  console.log('PASS 7: Duplicate mobile number rejected cleanly.');

  // 6. Login using Email
  const userByEmail = await User.findOne({ email: testEmail }).select('+password');
  const emailPasswordMatch = await userByEmail.comparePassword(testPassword);
  if (!emailPasswordMatch) {
    console.error('FAIL: Password verification via email failed.');
    process.exit(1);
  }
  console.log('PASS 8: Successful authentication using Email.');

  // 7. Login using Phone
  const userByPhone = await User.findOne({ phone: testPhone }).select('+password');
  const phonePasswordMatch = await userByPhone.comparePassword(testPassword);
  if (!phonePasswordMatch) {
    console.error('FAIL: Password verification via Phone failed.');
    process.exit(1);
  }
  console.log('PASS 9: Successful authentication using Mobile Phone.');

  // 8. Incorrect Password Handling
  const wrongPasswordMatch = await userByEmail.comparePassword('WrongPassword999!');
  if (wrongPasswordMatch) {
    console.error('FAIL: Incorrect password was accepted!');
    process.exit(1);
  }
  console.log('PASS 10: Incorrect password rejected as expected.');

  // 9. JWT Signing and Server Verification
  const token = await signToken({
    userId: savedUser._id.toString(),
    email: savedUser.email,
    phone: savedUser.phone,
    fullName: savedUser.fullName,
    preferredLanguage: savedUser.preferredLanguage,
  });

  const verifiedPayload = await verifyToken(token);
  if (!verifiedPayload || verifiedPayload.userId !== savedUser._id.toString()) {
    console.error('FAIL: JWT token verification failed or payload mismatch.');
    process.exit(1);
  }
  console.log('PASS 11: JWT session token signed, verified, and payload preserved.');

  // 10. Clean up test record
  await User.deleteOne({ _id: savedUser._id });
  console.log('PASS 12: Test record cleaned up successfully from MongoDB.');

  await mongoose.connection.close();
  console.log('--- All 12 Backend Auth Tests Passed Successfully! ---');
  process.exit(0);
}

runTests().catch((err) => {
  console.error('Test execution error:', err);
  process.exit(1);
});

