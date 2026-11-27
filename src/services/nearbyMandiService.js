import connectDB from '../lib/db.js';
import MandiPrice from '../models/MandiPrice.js';
import FarmProfile from '../models/FarmProfile.js';
import { escapeRegex } from '../lib/utils.js';
import { createCachedQuery } from '../lib/cache.js';
import { resolveCoordinates, estimateRoadDistanceKm } from '../data/indianDistrictCoords.js';

/**
 * Normalizes text for case-insensitive matching
 */
function cleanText(str) {
  return typeof str === 'string' ? str.trim() : '';
}

let cachedCommodities = null;
let lastCommoditiesFetch = 0;
async function getCachedDistinctCommodities() {
  const now = Date.now();
  if (cachedCommodities && now - lastCommoditiesFetch < 1000 * 60 * 15) {
    return cachedCommodities;
  }
  try {
    cachedCommodities = (await MandiPrice.distinct('commodity')).filter(Boolean).sort();
    lastCommoditiesFetch = now;
    return cachedCommodities;
  } catch {
    return ['Wheat', 'Paddy', 'Mustard', 'Potato', 'Cotton'];
  }
}

/**
 * Fetches nearby mandi recommendations and selling insights based on farmer location and crop filter
 */
async function _getNearbyMandisAndInsights({
  userId = null,
  commodity = null,
  state = null,
  district = null,
  village = null,
  sortBy = 'relevance',
} = {}) {
  await connectDB();

  // 1. Resolve farmer's location from FarmProfile if not explicitly provided
  let effectiveState = cleanText(state);
  let effectiveDistrict = cleanText(district);
  let effectiveVillage = cleanText(village);
  let isProfileLoaded = false;
  let farmerCrops = [];

  if (userId && (!effectiveState || !effectiveDistrict)) {
    const profile = await FarmProfile.findOne({ user: userId }).lean();
    if (profile) {
      isProfileLoaded = true;
      if (!effectiveState && profile.state) effectiveState = profile.state.trim();
      if (!effectiveDistrict && profile.district) effectiveDistrict = profile.district.trim();
      if (!effectiveVillage && profile.village) effectiveVillage = profile.village.trim();
      if (Array.isArray(profile.currentCrops)) {
        farmerCrops = profile.currentCrops.map(cleanText).filter(Boolean);
      }
    }
  }

  // 2. Resolve selected crop fast
  let selectedCrop = cleanText(commodity);
  let availableCrops = [];

  if (!selectedCrop) {
    availableCrops = await getCachedDistinctCommodities();
    if (farmerCrops.length > 0) {
      const matched = farmerCrops.find((fc) =>
        availableCrops.some((ac) => ac.toLowerCase() === fc.toLowerCase())
      );
      selectedCrop = matched || farmerCrops[0];
    } else if (availableCrops.some((c) => c.toLowerCase() === 'wheat')) {
      selectedCrop = 'Wheat';
    } else {
      selectedCrop = availableCrops[0] || 'Wheat';
    }
  } else {
    // Lazy load available crops in background or from cache
    availableCrops = cachedCommodities || ['Wheat', 'Paddy', 'Mustard', 'Potato', 'Cotton'];
  }

  // 4. Fetch latest records strictly within the farmer's State (no out-of-state noise)
  const cropFilter = {
    commodity: { $regex: new RegExp(`^${escapeRegex(selectedCrop)}$`, 'i') },
  };
  if (effectiveState) {
    cropFilter.state = { $regex: new RegExp(`^${escapeRegex(effectiveState)}$`, 'i') };
  }

  const records = await MandiPrice.find(cropFilter)
    .sort({ arrivalDate: -1, retrievedAt: -1, modalPrice: -1 })
    .limit(100)
    .lean();

  // Deduplicate strictly keeping the most recent arrivalDate per market
  const latestByMarket = new Map();
  for (const doc of records) {
    const marketKey = `${doc.state || ''}_${doc.district || ''}_${doc.market || ''}`.toLowerCase();
    const existing = latestByMarket.get(marketKey);
    if (!existing) {
      latestByMarket.set(marketKey, doc);
    } else if (doc.arrivalDate && existing.arrivalDate && new Date(doc.arrivalDate) > new Date(existing.arrivalDate)) {
      latestByMarket.set(marketKey, doc);
    }
  }

  const uniqueMarketRecords = Array.from(latestByMarket.values());

  // 5. Resolve coordinates & approximate road distance from farmer's district
  const normalizedDistrict = effectiveDistrict.toLowerCase();
  const normalizedState = effectiveState.toLowerCase();
  const farmCoords = resolveCoordinates({
    state: effectiveState || 'Punjab',
    district: effectiveDistrict || '',
  });

  const categorizedMandis = uniqueMarketRecords
    .map((mandi) => {
      const mandiDistrict = cleanText(mandi.district).toLowerCase();
      const mandiState = cleanText(mandi.state).toLowerCase();

      // Strictly exclude out-of-state mandis when farmer's state is known
      if (normalizedState && mandiState !== normalizedState) {
        return null;
      }

      let matchLevel = 'SAME_STATE_NEARBY';
      let relevanceScore = 2;
      let proximityLabel = `${mandi.district}, ${mandi.state}`;

      if (normalizedDistrict && mandiDistrict === normalizedDistrict) {
        matchLevel = 'DISTRICT_MATCH';
        relevanceScore = 3;
        proximityLabel = `Your District (${mandi.district})`;
      }

      const coords = resolveCoordinates({
        state: mandi.state,
        district: mandi.district,
        market: mandi.market,
      });

      const approxDistanceKm =
        normalizedDistrict && mandiDistrict === normalizedDistrict && !mandi.market.toLowerCase().includes(normalizedDistrict)
          ? Math.min(35, estimateRoadDistanceKm(farmCoords.lat, farmCoords.lng, coords.lat, coords.lng))
          : estimateRoadDistanceKm(farmCoords.lat, farmCoords.lng, coords.lat, coords.lng);

      const arrivalTime = mandi.arrivalDate ? new Date(mandi.arrivalDate).getTime() : 0;
      const isOlderRate = arrivalTime > 0 && Date.now() - arrivalTime > 3 * 24 * 60 * 60 * 1000;

      return {
        _id: mandi._id.toString(),
        market: mandi.market,
        district: mandi.district,
        state: mandi.state,
        commodity: mandi.commodity,
        variety: mandi.variety || 'Standard / FAQ',
        modalPrice: mandi.modalPrice,
        perKgPrice: typeof mandi.modalPrice === 'number' ? Number((mandi.modalPrice / 100).toFixed(2)) : null,
        minPrice: mandi.minPrice,
        maxPrice: mandi.maxPrice,
        priceUnit: mandi.priceUnit || '₹/Quintal',
        arrivalDate: mandi.arrivalDate ? mandi.arrivalDate.toISOString().split('T')[0] : null,
        isOlderRate,
        retrievedAt: mandi.retrievedAt ? mandi.retrievedAt.toISOString() : null,
        dataSource: mandi.dataSource || 'Official Agmarknet',
        matchLevel,
        relevanceScore,
        proximityLabel,
        lat: coords.lat,
        lng: coords.lng,
        approxDistanceKm,
      };
    })
    .filter(Boolean);

  // 6. Compute Selling Insights (Highest, Lowest, Spread, Summary)
  let sellingInsights = null;
  if (categorizedMandis.length > 0) {
    // Sort descending by price to find highest
    const sortedByPriceDesc = [...categorizedMandis].sort((a, b) => (b.modalPrice || 0) - (a.modalPrice || 0));
    const highest = sortedByPriceDesc[0];
    const lowest = sortedByPriceDesc[sortedByPriceDesc.length - 1];
    const priceDifference = Math.max(0, (highest.modalPrice || 0) - (lowest.modalPrice || 0));

    // Calculate diff vs highest for each mandi
    for (const m of categorizedMandis) {
      m.diffVsHighest = Math.max(0, (highest.modalPrice || 0) - (m.modalPrice || 0));
    }

    // Check unique dates across records
    const uniqueDates = Array.from(new Set(categorizedMandis.map((m) => m.arrivalDate).filter(Boolean)));
    const datesConsistent = uniqueDates.length <= 1;

    // Check whether the reported date matches calendar today
    const todayStr = new Date().toISOString().split('T')[0];
    const isToday = highest.arrivalDate === todayStr;

    // Check if there is a district match
    const districtMatches = categorizedMandis.filter((m) => m.matchLevel === 'DISTRICT_MATCH');
    const highestInDistrict = districtMatches.length > 0
      ? [...districtMatches].sort((a, b) => b.modalPrice - a.modalPrice)[0]
      : null;

    // Generate dynamic, farmer-friendly summary sentences based strictly on real records
    const summarySentences = [];
    if (highest) {
      const dateQualifier = isToday ? 'today' : `on recorded date ${highest.arrivalDate}`;
      summarySentences.push(
        `Among the ${categorizedMandis.length} recorded market(s) for ${selectedCrop}, ${highest.market} (${highest.district}) reported the highest available modal price of ₹${highest.modalPrice.toLocaleString('en-IN')}/quintal (${dateQualifier}).`
      );
    }
    if (priceDifference > 0) {
      summarySentences.push(
        `The price difference between the highest market (${highest.market}) and lowest market (${lowest.market}) is ₹${priceDifference.toLocaleString('en-IN')}/quintal.`
      );
    } else if (categorizedMandis.length > 1) {
      summarySentences.push(
        `All recorded markets report the same modal price of ₹${highest.modalPrice.toLocaleString('en-IN')}/quintal.`
      );
    }
    if (highestInDistrict && highestInDistrict.market !== highest.market) {
      const diffVsDistrict = highest.modalPrice - highestInDistrict.modalPrice;
      summarySentences.push(
        `Within your district (${effectiveDistrict}), ${highestInDistrict.market} reported ₹${highestInDistrict.modalPrice.toLocaleString('en-IN')}/quintal (₹${diffVsDistrict} lower than top regional market ${highest.market}).`
      );
    }
    summarySentences.push(
      isToday
        ? `Prices reflect today's verified market arrivals (${highest.arrivalDate}) and may fluctuate with daily volumes.`
        : `Prices reflect the latest available verified market arrival bulletin (${highest.arrivalDate || 'date shown'})—not a live spot quote for today.`
    );

    // Multi-date price movement note
    let priceMovement = null;
    if (uniqueDates.length > 1) {
      priceMovement = `Records span ${uniqueDates.length} distinct market arrival dates (${uniqueDates.sort().join(', ')}).`;
    } else {
      priceMovement = `Single arrival date recorded (${uniqueDates[0] || 'latest bulletin'}). Multi-day trends will update as more daily bulletins arrive.`;
    }

    sellingInsights = {
      crop: selectedCrop,
      isToday,
      highestRateLabel: isToday
        ? 'Highest Reported Price Today'
        : `Highest Available Reported Price (as of ${highest.arrivalDate || 'Recorded Date'})`,
      districtRateLabel: isToday
        ? 'Your District Top Price Today'
        : `Your District Highest Reported Rate`,
      highestMandi: highest,
      lowestMandi: lowest,
      highestInDistrict,
      priceDifference,
      priceUnit: highest.priceUnit || '₹/Quintal',
      marketDate: highest.arrivalDate,
      totalMandisCount: categorizedMandis.length,
      districtMandisCount: districtMatches.length,
      datesConsistent,
      uniqueDates,
      priceMovement,
      summarySentences,
    };
  }

  // 7. Apply User-Selected Sorting
  let sortedMandis = [...categorizedMandis];
  if (sortBy === 'price_desc') {
    sortedMandis.sort((a, b) => (b.modalPrice || 0) - (a.modalPrice || 0));
  } else if (sortBy === 'price_asc') {
    sortedMandis.sort((a, b) => (a.modalPrice || 0) - (b.modalPrice || 0));
  } else if (sortBy === 'date_desc') {
    sortedMandis.sort((a, b) => new Date(b.arrivalDate || 0) - new Date(a.arrivalDate || 0));
  } else {
    // Default: 'relevance' (District match first, then closest approximate distance)
    sortedMandis.sort((a, b) => {
      if (b.relevanceScore !== a.relevanceScore) {
        return b.relevanceScore - a.relevanceScore;
      }
      if ((a.approxDistanceKm || 0) !== (b.approxDistanceKm || 0)) {
        return (a.approxDistanceKm || 0) - (b.approxDistanceKm || 0);
      }
      return (b.modalPrice || 0) - (a.modalPrice || 0);
    });
  }

  return {
    success: true,
    userLocation: {
      state: effectiveState || null,
      district: effectiveDistrict || null,
      village: effectiveVillage || null,
      lat: farmCoords.lat,
      lng: farmCoords.lng,
      isApproximate: true,
      hasSavedProfile: isProfileLoaded && Boolean(effectiveState && effectiveDistrict),
      source: isProfileLoaded ? 'Saved Farm Profile' : effectiveDistrict ? 'Manual Selection' : 'Default / Not Set',
    },
    farmerCrops,
    selectedCrop,
    availableCrops,
    sortBy,
    sellingInsights,
    mandis: sortedMandis,
    totalRecordsFound: sortedMandis.length,
    limitations: [
      'Proximity matching is administrative district-based, not actual geographic distance. Mandis in other districts within your state are regional suggestions and may not be the closest physical markets.',
      'All market-to-district relationships (e.g., Khanna in Ludhiana district) are derived directly from official Agmarknet / APMC records.',
      'Prices reflect the highest available reported price for the recorded market arrival date (not guaranteed live spot prices for today unless dated today).',
      'Modal prices are official APMC auction benchmarks. They do not calculate or deduct farmer transport costs, packaging expenses, or loading fees.',
      'Selling recommendations are descriptive historical comparisons; they do not guarantee future profits or assured buying prices.',
    ],
  };
}

export const getNearbyMandisAndInsights = createCachedQuery(
  _getNearbyMandisAndInsights,
  ['nearby-mandis'],
  { revalidate: 300, tags: ['nearby-mandis'] }
);

