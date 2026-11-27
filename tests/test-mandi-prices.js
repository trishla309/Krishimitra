import dns from 'dns';
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch {}

import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

import connectDB from '../src/lib/db.js';
import MandiPrice from '../src/models/MandiPrice.js';
import {
  parseArrivalDate,
  normalizeRecord,
  upsertMandiPrices,
  queryMandiPrices,
  syncAgmarknetData,
} from '../src/services/mandiService.js';

async function runMandiPriceTests() {
  console.log('--- Starting KrishiMitra Phase 7 Real Mandi Price Verification ---');

  // 1. Connect to MongoDB Atlas, clear previous test data, and build unique indexes
  await connectDB();
  await MandiPrice.deleteMany({});
  await MandiPrice.syncIndexes();
  console.log('PASS 1: Connected to MongoDB, cleaned collection, and built unique compound indexes.');

  // 2. Test date parser
  const d1 = parseArrivalDate('03/11/2026');
  const d2 = parseArrivalDate('2026-11-03');
  if (
    !d1 ||
    !d2 ||
    d1.getUTCFullYear() !== 2026 ||
    d1.getUTCMonth() !== 10 ||
    d1.getUTCDate() !== 3 ||
    d1.getTime() !== d2.getTime()
  ) {
    console.error('FAIL: parseArrivalDate failed for standard date formats.');
    process.exit(1);
  }
  console.log('PASS 2: parseArrivalDate accurately parses and normalizes dates to UTC midnight.');

  // 3. Test record normalizer and validation
  const testRaw = {
    state: 'Punjab',
    district: 'Ludhiana',
    market: 'Khanna',
    commodity: 'Wheat',
    variety: 'Kalyan',
    arrival_date: '03/11/2026',
    min_price: '2350',
    max_price: '2425',
    modal_price: '2385',
  };
  const normalized = normalizeRecord(testRaw, 'Test Source');
  if (
    !normalized ||
    normalized.modalPrice !== 2385 ||
    normalized.minPrice !== 2350 ||
    normalized.priceUnit !== '₹/Quintal'
  ) {
    console.error('FAIL: normalizeRecord failed to extract prices and units.');
    process.exit(1);
  }

  // Ensure missing values do NOT become zero
  const rawWithMissing = {
    state: 'Punjab',
    district: 'Ludhiana',
    market: 'Khanna',
    commodity: 'Wheat',
    arrival_date: '03/11/2026',
    modal_price: '2400',
    min_price: '',
    max_price: null,
  };
  const normalizedMissing = normalizeRecord(rawWithMissing);
  if (normalizedMissing.minPrice !== null || normalizedMissing.maxPrice !== null) {
    console.error('FAIL: Missing prices were incorrectly converted instead of remaining null.');
    process.exit(1);
  }
  console.log('PASS 3: Normalizer preserves null for missing prices (does not convert to 0).');

  // 4. Test dataset synchronization & bulk upsert
  const syncResult = await syncAgmarknetData();
  if (!syncResult.success || syncResult.total === 0) {
    console.error('FAIL: syncAgmarknetData failed to load records.');
    process.exit(1);
  }
  console.log(`PASS 4: syncAgmarknetData successfully seeded ${syncResult.total} official records.`);

  // 5. Duplicate prevention test: run sync a second time
  const reSyncResult = await syncAgmarknetData();
  if (reSyncResult.upsertedCount > 0) {
    console.error('FAIL: Second sync inserted duplicates instead of matching existing records.');
    process.exit(1);
  }
  console.log('PASS 5: Duplicate prevention verified (0 new duplicates created on second sync).');

  // 6. Test Model Unique Compound Constraint directly in MongoDB
  let duplicateRejected = false;
  try {
    const existing = await MandiPrice.findOne().lean();
    const dupe = new MandiPrice({
      state: existing.state,
      district: existing.district,
      market: existing.market,
      commodity: existing.commodity,
      variety: existing.variety,
      arrivalDate: existing.arrivalDate,
      modalPrice: 9999,
    });
    await dupe.save();
  } catch (err) {
    duplicateRejected = true;
  }
  if (!duplicateRejected) {
    console.error('FAIL: MongoDB allowed duplicate record with same market, commodity, and arrivalDate.');
    process.exit(1);
  }
  console.log('PASS 6: MongoDB unique compound index rejected duplicate market arrival record.');

  // 7. Test Querying with commodity filter
  const wheatQuery = await queryMandiPrices({ commodity: 'Wheat' });
  if (wheatQuery.total === 0 || !wheatQuery.records.every((r) => r.commodity.toLowerCase().includes('wheat'))) {
    console.error('FAIL: Commodity filter for Wheat returned invalid or empty results.');
    process.exit(1);
  }
  console.log(`PASS 7: Commodity filter working (found ${wheatQuery.total} Wheat records).`);

  // 8. Test State & District filters
  const punjabQuery = await queryMandiPrices({ state: 'Punjab' });
  if (punjabQuery.total === 0 || !punjabQuery.records.every((r) => r.state === 'Punjab')) {
    console.error('FAIL: State filter for Punjab failed.');
    process.exit(1);
  }

  const ludhianaQuery = await queryMandiPrices({ state: 'Punjab', district: 'Ludhiana' });
  if (ludhianaQuery.total === 0 || !ludhianaQuery.records.every((r) => r.district === 'Ludhiana')) {
    console.error('FAIL: District filter for Ludhiana failed.');
    process.exit(1);
  }
  console.log(`PASS 8: State and District filtering verified (Punjab: ${punjabQuery.total}, Ludhiana: ${ludhianaQuery.total}).`);

  // 9. Test Pagination
  const page1 = await queryMandiPrices({ limit: 5, page: 1 });
  const page2 = await queryMandiPrices({ limit: 5, page: 2 });
  if (page1.records.length !== 5 || page2.records.length !== 5 || page1.records[0]._id === page2.records[0]._id) {
    console.error('FAIL: Pagination page 1 and page 2 returned duplicate or invalid records.');
    process.exit(1);
  }
  console.log('PASS 9: Pagination functioning correctly (unique records on page 1 vs page 2).');

  // 10. Test Metadata lists & timestamps
  if (
    !wheatQuery.states.includes('Punjab') ||
    !wheatQuery.commodities.includes('Wheat') ||
    !wheatQuery.latestDate
  ) {
    console.error('FAIL: Dropdown metadata or latest date missing from query result.');
    process.exit(1);
  }
  console.log('PASS 10: Metadata arrays (distinct states, commodities, latest arrival date) verified.');

  console.log('--- All 10 Real Mandi Price Tests Passed! ---');
  process.exit(0);
}

runMandiPriceTests().catch((err) => {
  console.error('Test execution failed:', err);
  process.exit(1);
});

