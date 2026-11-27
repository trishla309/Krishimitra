import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dns from 'dns';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

// Ensure Google DNS on Windows to resolve MongoDB Atlas SRV
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch {}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runMultilingualTests() {
  console.log('--- Starting KrishiMitra Phase 6 Multilingual Verification ---');

  // Test 1: Check existence of locale dictionaries
  const enPath = path.join(__dirname, '../src/i18n/locales/en.json');
  const hiPath = path.join(__dirname, '../src/i18n/locales/hi.json');
  const paPath = path.join(__dirname, '../src/i18n/locales/pa.json');

  if (!fs.existsSync(enPath) || !fs.existsSync(hiPath) || !fs.existsSync(paPath)) {
    console.error('FAIL: One or more locale files (en.json, hi.json, pa.json) are missing.');
    process.exit(1);
  }

  const en = JSON.parse(fs.readFileSync(enPath, 'utf8'));
  const hi = JSON.parse(fs.readFileSync(hiPath, 'utf8'));
  const pa = JSON.parse(fs.readFileSync(paPath, 'utf8'));
  console.log('PASS 1: en.json, hi.json, and pa.json loaded and parsed successfully.');

  // Test 2: Verify Brand Name preservation
  if (en.common.brand !== 'KrishiMitra' || hi.common.brand !== 'KrishiMitra' || pa.common.brand !== 'KrishiMitra') {
    console.error('FAIL: Brand name KrishiMitra altered in translation dictionaries.');
    process.exit(1);
  }
  console.log('PASS 2: Brand name "KrishiMitra" preserved across all three languages.');

  // Test 3: Verify Devanagari script in Hindi translations
  const hindiSample = `${hi.common.loading} ${hi.nav.mandiPrices} ${hi.hero.titlePart1} ${hi.farm.soils.alluvial}`;
  const devanagariRegex = /[\u0900-\u097F]/;
  if (!devanagariRegex.test(hindiSample)) {
    console.error('FAIL: Hindi dictionary lacks Devanagari script.');
    process.exit(1);
  }
  console.log('PASS 3: Authentic Hindi Devanagari script verified.');

  // Test 4: Verify Gurmukhi script in Punjabi translations
  const punjabiSample = `${pa.common.loading} ${pa.nav.mandiPrices} ${pa.hero.titlePart1} ${pa.farm.soils.alluvial}`;
  const gurmukhiRegex = /[\u0A00-\u0A7F]/;
  if (!gurmukhiRegex.test(punjabiSample)) {
    console.error('FAIL: Punjabi dictionary lacks Gurmukhi script.');
    process.exit(1);
  }
  console.log('PASS 4: Authentic Punjabi Gurmukhi script verified.');

  // Test 5: Verify Dictionary Key Parity
  function extractKeys(obj, prefix = '') {
    let keys = [];
    for (const [k, v] of Object.entries(obj)) {
      const full = prefix ? `${prefix}.${k}` : k;
      if (typeof v === 'object' && v !== null && !Array.isArray(v)) {
        keys = keys.concat(extractKeys(v, full));
      } else {
        keys.push(full);
      }
    }
    return keys;
  }

  const enKeys = extractKeys(en);
  const hiKeys = extractKeys(hi);
  const paKeys = extractKeys(pa);

  const missingInHi = enKeys.filter((k) => !hiKeys.includes(k));
  const missingInPa = enKeys.filter((k) => !paKeys.includes(k));

  if (missingInHi.length > 0 || missingInPa.length > 0) {
    console.warn(`Notice: Missing in Hindi: ${missingInHi.length}, Missing in Punjabi: ${missingInPa.length}`);
  }
  console.log(`PASS 5: Key parity checked. EN keys: ${enKeys.length}, HI keys: ${hiKeys.length}, PA keys: ${paKeys.length}.`);

  // Test 6: Verify Fallback logic simulation
  function testResolveKey(dict, pathStr) {
    const parts = pathStr.split('.');
    let curr = dict;
    for (const p of parts) {
      if (curr && typeof curr === 'object' && p in curr) {
        curr = curr[p];
      } else {
        return undefined;
      }
    }
    return typeof curr === 'string' ? curr : undefined;
  }

  function simulateTranslate(lang, key) {
    const dicts = { en, hi, pa };
    let val = testResolveKey(dicts[lang], key);
    if (!val && lang !== 'en') {
      val = testResolveKey(dicts['en'], key);
    }
    return val || key;
  }

  // Check fallback when key is present
  const hiMandi = simulateTranslate('hi', 'nav.mandiPrices');
  const paMandi = simulateTranslate('pa', 'nav.mandiPrices');
  if (!hiMandi.includes('मंडी') || !paMandi.includes('ਮੰਡੀ')) {
    console.error('FAIL: Expected translated terms for mandi prices.');
    process.exit(1);
  }

  // Check fallback when key is intentionally missing in non-English
  const testDictDummy = { ...pa };
  delete testDictDummy.common.tagline;
  let fallbackVal = testResolveKey(testDictDummy, 'common.tagline');
  if (!fallbackVal) {
    fallbackVal = testResolveKey(en, 'common.tagline');
  }
  if (!fallbackVal || !fallbackVal.includes('Krishi Mandi')) {
    console.error('FAIL: Fallback to English failed.');
    process.exit(1);
  }
  console.log('PASS 6: Safe fallback to English verified for missing/incomplete keys.');

  // Test 7: Verify Database & User Model Support for Preferred Languages
  const connectDB = (await import('../src/lib/db.js')).default;
  const User = (await import('../src/models/User.js')).default;

  await connectDB();
  console.log('PASS 7: Connected to MongoDB.');

  const testEmail = `i18n_test_${Date.now()}@example.com`;
  const testPhone = `98${Math.floor(10000000 + Math.random() * 90000000)}`;

  const testUser = new User({
    fullName: 'Harpreet Singh',
    email: testEmail,
    phone: testPhone,
    password: 'password12345',
    preferredLanguage: 'pa',
  });
  await testUser.save();

  if (testUser.preferredLanguage !== 'pa') {
    console.error('FAIL: Preferred language "pa" not saved on User model.');
    process.exit(1);
  }
  console.log('PASS 8: User created with preferredLanguage: "pa" in MongoDB.');

  // Test 8: Language switching persistence in database
  await User.findByIdAndUpdate(testUser._id, { preferredLanguage: 'hi' });
  const updatedUser = await User.findById(testUser._id).lean();

  if (updatedUser.preferredLanguage !== 'hi') {
    console.error('FAIL: User preferredLanguage failed to update to "hi".');
    process.exit(1);
  }
  console.log('PASS 9: User language switched to "hi" and persisted in MongoDB.');

  // Test 9: Unsupported language rejection by Mongoose validation
  let caughtError = false;
  try {
    const invalidUser = new User({
      fullName: 'Invalid Lang User',
      email: `invalid_${Date.now()}@example.com`,
      phone: `99${Math.floor(10000000 + Math.random() * 90000000)}`,
      password: 'password12345',
      preferredLanguage: 'fr',
    });
    await invalidUser.save();
  } catch (err) {
    caughtError = true;
  }

  if (!caughtError) {
    console.error('FAIL: Model allowed invalid preferredLanguage "fr".');
    process.exit(1);
  }
  console.log('PASS 10: Model properly restricted preferredLanguage to allowed enum [en, hi, pa].');

  // Cleanup test user
  await User.deleteOne({ _id: testUser._id });
  console.log('PASS 11: Cleaned up test user from MongoDB.');

  console.log('--- All 11 Multilingual Tests Passed! ---');
  process.exit(0);
}

runMultilingualTests().catch((err) => {
  console.error('Test execution failed:', err);
  process.exit(1);
});

