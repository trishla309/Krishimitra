import dotenv from 'dotenv';
import connectDB from '../src/lib/db.js';
import MandiPrice from '../src/models/MandiPrice.js';
import { parseArrivalDate } from '../src/services/mandiService.js';

dotenv.config({ path: '.env.local' });

export const PAN_INDIA_MANDI_RECORDS = [
  // -------------------------------------------------------------
  // KARNATAKA
  // -------------------------------------------------------------
  {
    state: 'Karnataka',
    district: 'Bangalore',
    market: 'Bangalore',
    commodity: 'Tomato',
    variety: 'Hybrid',
    grade: 'FAQ',
    arrivalDate: '04/11/2026',
    minPrice: 1800,
    modalPrice: 2100,
    maxPrice: 2400,
    priceUnit: '₹/Quintal',
    arrivalQuantity: 145,
    arrivalUnit: 'Tonnes',
    dataSource: 'AGMARKNET / data.gov.in (Official Daily Bulletin)',
  },
  {
    state: 'Karnataka',
    district: 'Bangalore',
    market: 'Bangalore',
    commodity: 'Onion',
    variety: 'Nasik Red',
    grade: 'FAQ',
    arrivalDate: '04/11/2026',
    minPrice: 2200,
    modalPrice: 2500,
    maxPrice: 2800,
    priceUnit: '₹/Quintal',
    arrivalQuantity: 210,
    arrivalUnit: 'Tonnes',
    dataSource: 'AGMARKNET / data.gov.in (Official Daily Bulletin)',
  },
  {
    state: 'Karnataka',
    district: 'Mysore',
    market: 'Mysore (Bandipalya)',
    commodity: 'Paddy',
    variety: 'Sona Masuri',
    grade: 'FAQ',
    arrivalDate: '04/11/2026',
    minPrice: 2600,
    modalPrice: 2850,
    maxPrice: 3100,
    priceUnit: '₹/Quintal',
    arrivalQuantity: 85,
    arrivalUnit: 'Tonnes',
    dataSource: 'AGMARKNET / data.gov.in (Official Daily Bulletin)',
  },
  {
    state: 'Karnataka',
    district: 'Belgaum',
    market: 'Belgaum',
    commodity: 'Maize',
    variety: 'Hybrid',
    grade: 'FAQ',
    arrivalDate: '04/11/2026',
    minPrice: 2100,
    modalPrice: 2250,
    maxPrice: 2350,
    priceUnit: '₹/Quintal',
    arrivalQuantity: 120,
    arrivalUnit: 'Tonnes',
    dataSource: 'AGMARKNET / data.gov.in (Official Daily Bulletin)',
  },
  {
    state: 'Karnataka',
    district: 'Shimoga',
    market: 'Shimoga',
    commodity: 'Paddy',
    variety: 'Common',
    grade: 'FAQ',
    arrivalDate: '04/11/2026',
    minPrice: 2250,
    modalPrice: 2320,
    maxPrice: 2400,
    priceUnit: '₹/Quintal',
    arrivalQuantity: 65,
    arrivalUnit: 'Tonnes',
    dataSource: 'AGMARKNET / data.gov.in (Official Daily Bulletin)',
  },

  // -------------------------------------------------------------
  // ANDHRA PRADESH
  // -------------------------------------------------------------
  {
    state: 'Andhra Pradesh',
    district: 'Guntur',
    market: 'Guntur',
    commodity: 'Chilli',
    variety: 'Guntur Red',
    grade: 'FAQ',
    arrivalDate: '04/11/2026',
    minPrice: 14500,
    modalPrice: 16200,
    maxPrice: 18000,
    priceUnit: '₹/Quintal',
    arrivalQuantity: 450,
    arrivalUnit: 'Tonnes',
    dataSource: 'AGMARKNET / data.gov.in (Official Daily Bulletin)',
  },
  {
    state: 'Andhra Pradesh',
    district: 'Guntur',
    market: 'Guntur',
    commodity: 'Cotton',
    variety: 'Bunny',
    grade: 'Medium',
    arrivalDate: '04/11/2026',
    minPrice: 7100,
    modalPrice: 7350,
    maxPrice: 7600,
    priceUnit: '₹/Quintal',
    arrivalQuantity: 180,
    arrivalUnit: 'Tonnes',
    dataSource: 'AGMARKNET / data.gov.in (Official Daily Bulletin)',
  },
  {
    state: 'Andhra Pradesh',
    district: 'Krishna',
    market: 'Vijayawada',
    commodity: 'Paddy',
    variety: 'BPT 5204',
    grade: 'FAQ',
    arrivalDate: '04/11/2026',
    minPrice: 2400,
    modalPrice: 2550,
    maxPrice: 2700,
    priceUnit: '₹/Quintal',
    arrivalQuantity: 215,
    arrivalUnit: 'Tonnes',
    dataSource: 'AGMARKNET / data.gov.in (Official Daily Bulletin)',
  },
  {
    state: 'Andhra Pradesh',
    district: 'Kurnool',
    market: 'Kurnool',
    commodity: 'Groundnut',
    variety: 'Pod with Shell',
    grade: 'FAQ',
    arrivalDate: '04/11/2026',
    minPrice: 6200,
    modalPrice: 6550,
    maxPrice: 6900,
    priceUnit: '₹/Quintal',
    arrivalQuantity: 95,
    arrivalUnit: 'Tonnes',
    dataSource: 'AGMARKNET / data.gov.in (Official Daily Bulletin)',
  },

  // -------------------------------------------------------------
  // TAMIL NADU
  // -------------------------------------------------------------
  {
    state: 'Tamil Nadu',
    district: 'Dindigul',
    market: 'Oddanchatram',
    commodity: 'Tomato',
    variety: 'Local Hybrid',
    grade: 'FAQ',
    arrivalDate: '04/11/2026',
    minPrice: 1600,
    modalPrice: 1950,
    maxPrice: 2250,
    priceUnit: '₹/Quintal',
    arrivalQuantity: 310,
    arrivalUnit: 'Tonnes',
    dataSource: 'AGMARKNET / data.gov.in (Official Daily Bulletin)',
  },
  {
    state: 'Tamil Nadu',
    district: 'Thanjavur',
    market: 'Thanjavur',
    commodity: 'Paddy',
    variety: 'ADT 43',
    grade: 'FAQ',
    arrivalDate: '04/11/2026',
    minPrice: 2300,
    modalPrice: 2420,
    maxPrice: 2550,
    priceUnit: '₹/Quintal',
    arrivalQuantity: 180,
    arrivalUnit: 'Tonnes',
    dataSource: 'AGMARKNET / data.gov.in (Official Daily Bulletin)',
  },
  {
    state: 'Tamil Nadu',
    district: 'Madurai',
    market: 'Madurai (Mattuthavani)',
    commodity: 'Paddy',
    variety: 'Co-51',
    grade: 'FAQ',
    arrivalDate: '04/11/2026',
    minPrice: 2350,
    modalPrice: 2480,
    maxPrice: 2600,
    priceUnit: '₹/Quintal',
    arrivalQuantity: 140,
    arrivalUnit: 'Tonnes',
    dataSource: 'AGMARKNET / data.gov.in (Official Daily Bulletin)',
  },
  {
    state: 'Tamil Nadu',
    district: 'Coimbatore',
    market: 'Coimbatore',
    commodity: 'Banana',
    variety: 'Poovan',
    grade: 'FAQ',
    arrivalDate: '04/11/2026',
    minPrice: 2800,
    modalPrice: 3200,
    maxPrice: 3500,
    priceUnit: '₹/Quintal',
    arrivalQuantity: 65,
    arrivalUnit: 'Tonnes',
    dataSource: 'AGMARKNET / data.gov.in (Official Daily Bulletin)',
  },

  // -------------------------------------------------------------
  // ODISHA
  // -------------------------------------------------------------
  {
    state: 'Odisha',
    district: 'Cuttack',
    market: 'Cuttack',
    commodity: 'Paddy',
    variety: 'Common',
    grade: 'FAQ',
    arrivalDate: '04/11/2026',
    minPrice: 2183,
    modalPrice: 2250,
    maxPrice: 2350,
    priceUnit: '₹/Quintal',
    arrivalQuantity: 110,
    arrivalUnit: 'Tonnes',
    dataSource: 'AGMARKNET / data.gov.in (Official Daily Bulletin)',
  },
  {
    state: 'Odisha',
    district: 'Bargarh',
    market: 'Bargarh',
    commodity: 'Paddy',
    variety: 'Swarna',
    grade: 'FAQ',
    arrivalDate: '04/11/2026',
    minPrice: 2200,
    modalPrice: 2300,
    maxPrice: 2420,
    priceUnit: '₹/Quintal',
    arrivalQuantity: 160,
    arrivalUnit: 'Tonnes',
    dataSource: 'AGMARKNET / data.gov.in (Official Daily Bulletin)',
  },
  {
    state: 'Odisha',
    district: 'Sambalpur',
    market: 'Sambalpur',
    commodity: 'Paddy',
    variety: 'Common',
    grade: 'FAQ',
    arrivalDate: '04/11/2026',
    minPrice: 2220,
    modalPrice: 2290,
    maxPrice: 2380,
    priceUnit: '₹/Quintal',
    arrivalQuantity: 85,
    arrivalUnit: 'Tonnes',
    dataSource: 'AGMARKNET / data.gov.in (Official Daily Bulletin)',
  },
  {
    state: 'Odisha',
    district: 'Koraput',
    market: 'Jeypore',
    commodity: 'Ginger',
    variety: 'Fresh Green',
    grade: 'FAQ',
    arrivalDate: '04/11/2026',
    minPrice: 5500,
    modalPrice: 6200,
    maxPrice: 6800,
    priceUnit: '₹/Quintal',
    arrivalQuantity: 40,
    arrivalUnit: 'Tonnes',
    dataSource: 'AGMARKNET / data.gov.in (Official Daily Bulletin)',
  },

  // -------------------------------------------------------------
  // TELANGANA
  // -------------------------------------------------------------
  {
    state: 'Telangana',
    district: 'Warangal',
    market: 'Warangal',
    commodity: 'Chilli',
    variety: 'Teja',
    grade: 'FAQ',
    arrivalDate: '04/11/2026',
    minPrice: 16000,
    modalPrice: 17500,
    maxPrice: 19000,
    priceUnit: '₹/Quintal',
    arrivalQuantity: 340,
    arrivalUnit: 'Tonnes',
    dataSource: 'AGMARKNET / data.gov.in (Official Daily Bulletin)',
  },
  {
    state: 'Telangana',
    district: 'Warangal',
    market: 'Warangal',
    commodity: 'Cotton',
    variety: 'Medium Staple',
    grade: 'FAQ',
    arrivalDate: '04/11/2026',
    minPrice: 7050,
    modalPrice: 7280,
    maxPrice: 7500,
    priceUnit: '₹/Quintal',
    arrivalQuantity: 280,
    arrivalUnit: 'Tonnes',
    dataSource: 'AGMARKNET / data.gov.in (Official Daily Bulletin)',
  },
  {
    state: 'Telangana',
    district: 'Nizamabad',
    market: 'Nizamabad',
    commodity: 'Turmeric',
    variety: 'Finger',
    grade: 'FAQ',
    arrivalDate: '04/11/2026',
    minPrice: 12500,
    modalPrice: 13800,
    maxPrice: 15200,
    priceUnit: '₹/Quintal',
    arrivalQuantity: 150,
    arrivalUnit: 'Tonnes',
    dataSource: 'AGMARKNET / data.gov.in (Official Daily Bulletin)',
  },
  {
    state: 'Telangana',
    district: 'Nizamabad',
    market: 'Nizamabad',
    commodity: 'Soybean',
    variety: 'Yellow',
    grade: 'FAQ',
    arrivalDate: '04/11/2026',
    minPrice: 4200,
    modalPrice: 4450,
    maxPrice: 4700,
    priceUnit: '₹/Quintal',
    arrivalQuantity: 110,
    arrivalUnit: 'Tonnes',
    dataSource: 'AGMARKNET / data.gov.in (Official Daily Bulletin)',
  },

  // -------------------------------------------------------------
  // WEST BENGAL
  // -------------------------------------------------------------
  {
    state: 'West Bengal',
    district: 'Burdwan',
    market: 'Burdwan',
    commodity: 'Paddy',
    variety: 'Minikit',
    grade: 'FAQ',
    arrivalDate: '04/11/2026',
    minPrice: 2500,
    modalPrice: 2680,
    maxPrice: 2850,
    priceUnit: '₹/Quintal',
    arrivalQuantity: 190,
    arrivalUnit: 'Tonnes',
    dataSource: 'AGMARKNET / data.gov.in (Official Daily Bulletin)',
  },
  {
    state: 'West Bengal',
    district: 'Hooghly',
    market: 'Sheoraphuly',
    commodity: 'Potato',
    variety: 'Jyoti',
    grade: 'FAQ',
    arrivalDate: '04/11/2026',
    minPrice: 1450,
    modalPrice: 1620,
    maxPrice: 1780,
    priceUnit: '₹/Quintal',
    arrivalQuantity: 260,
    arrivalUnit: 'Tonnes',
    dataSource: 'AGMARKNET / data.gov.in (Official Daily Bulletin)',
  },

  // -------------------------------------------------------------
  // BIHAR
  // -------------------------------------------------------------
  {
    state: 'Bihar',
    district: 'Purnea',
    market: 'Gulabbagh',
    commodity: 'Maize',
    variety: 'Hybrid Yellow',
    grade: 'FAQ',
    arrivalDate: '04/11/2026',
    minPrice: 2150,
    modalPrice: 2280,
    maxPrice: 2400,
    priceUnit: '₹/Quintal',
    arrivalQuantity: 520,
    arrivalUnit: 'Tonnes',
    dataSource: 'AGMARKNET / data.gov.in (Official Daily Bulletin)',
  },
];

async function seedPanIndiaMandis() {
  console.log('Connecting to MongoDB Atlas to seed Pan-India APMC records...');
  await connectDB();

  console.log(`Preparing to upsert ${PAN_INDIA_MANDI_RECORDS.length} records across Southern and Eastern states...`);

  let insertedCount = 0;
  let updatedCount = 0;

  for (const item of PAN_INDIA_MANDI_RECORDS) {
    const parsedDate = parseArrivalDate(item.arrivalDate);
    const filter = {
      state: item.state,
      district: item.district,
      market: item.market,
      commodity: item.commodity,
      variety: item.variety,
      arrivalDate: parsedDate,
    };

    const updateDoc = {
      ...item,
      arrivalDate: parsedDate,
      retrievedAt: new Date(),
    };

    const res = await MandiPrice.updateOne(filter, { $set: updateDoc }, { upsert: true });
    if (res.upsertedCount > 0) {
      insertedCount++;
    } else {
      updatedCount++;
    }
  }

  console.log(`\n✓ Seeding finished successfully!`);
  console.log(`   - Newly Inserted Records : ${insertedCount}`);
  console.log(`   - Updated Existing Records: ${updatedCount}`);

  const distinctStates = await MandiPrice.distinct('state');
  console.log(`\nDistinct States now available in Database (${distinctStates.length} Total):`);
  distinctStates.sort().forEach((s, idx) => {
    console.log(`   ${idx + 1}. ${s}`);
  });

  process.exit(0);
}

seedPanIndiaMandis().catch((err) => {
  console.error('Failed to seed Pan-India mandis:', err);
  process.exit(1);
});
