import fs from 'fs';
import path from 'path';
import dns from 'dns';
import connectDB from '../lib/db.js';
import MandiPrice from '../models/MandiPrice.js';
import { escapeRegex } from '../lib/utils.js';
import { createCachedQuery, invalidateCache } from '../lib/cache.js';
import { UP_DISTRICTS } from '../data/upDistricts.js';

try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch {
  // Ignore in browser or restricted environments
}

const DATAGOV_RESOURCE_ID = '9ef84268-d588-465a-a308-a864a43d0070';
const DATAGOV_BASE_URL = 'https://api.data.gov.in/resource';

function getDataGovApiKey() {
  return process.env.DATA_GOV_API_KEY || process.env.DATAGOV_API_KEY || '';
}

/**
 * Fetches live records from data.gov.in using filters[state.keyword] first,
 * then retrying once with filters[state] if 0 records are returned.
 */
async function fetchLiveDataGovRecords({ state = '', commodity = '', limit = 1000 } = {}) {
  const apiKey = getDataGovApiKey();
  if (!apiKey) return [];

  const cleanState = typeof state === 'string' ? state.trim() : '';
  const cleanCrop = typeof commodity === 'string' ? commodity.trim() : '';

  const runFetch = async (stateFilterKey) => {
    let url = `${DATAGOV_BASE_URL}/${DATAGOV_RESOURCE_ID}?api-key=${encodeURIComponent(apiKey)}&format=json&limit=${limit}`;
    if (cleanState && stateFilterKey) {
      url += `&filters[${stateFilterKey}]=${encodeURIComponent(cleanState)}`;
    }
    if (cleanCrop) {
      url += `&filters[commodity]=${encodeURIComponent(cleanCrop)}`;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': 'KrishiMitra-Platform/1.0' },
        signal: controller.signal,
      });
      if (!response.ok) return [];
      const json = await response.json();
      return Array.isArray(json?.records) ? json.records : [];
    } finally {
      clearTimeout(timer);
    }
  };

  if (cleanState) {
    const keywordRecords = await runFetch('state.keyword').catch(() => []);
    if (keywordRecords.length > 0) return keywordRecords;
    return runFetch('state').catch(() => []);
  }

  return runFetch(null).catch(() => []);
}

/**
 * Parses arrival date string (e.g. DD/MM/YYYY or YYYY-MM-DD) into UTC midnight Date
 */
export function parseArrivalDate(dateStr) {
  if (!dateStr) return null;
  if (dateStr instanceof Date) {
    const d = new Date(dateStr);
    d.setUTCHours(0, 0, 0, 0);
    return d;
  }

  const str = String(dateStr).trim();

  // Handle DD/MM/YYYY
  if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(str)) {
    const [day, month, year] = str.split('/').map(Number);
    const d = new Date(Date.UTC(year, month - 1, day, 0, 0, 0));
    return isNaN(d.getTime()) ? null : d;
  }

  // Handle YYYY-MM-DD
  if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(str)) {
    const [year, month, day] = str.split('-').map(Number);
    const d = new Date(Date.UTC(year, month - 1, day, 0, 0, 0));
    return isNaN(d.getTime()) ? null : d;
  }

  const parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    parsed.setUTCHours(0, 0, 0, 0);
    return parsed;
  }

  return null;
}

/**
 * Normalizes a raw Agmarknet or data.gov.in record into standard MandiPrice schema
 */
export function normalizeRecord(raw, source = 'AGMARKNET / data.gov.in') {
  if (!raw || typeof raw !== 'object') return null;

  const state = (raw.state || raw.State || '').trim();
  const district = (raw.district || raw.District || '').trim();
  const market = (raw.market || raw.Market || '').trim();
  const commodity = (raw.commodity || raw.Commodity || '').trim();
  const variety = (raw.variety || raw.Variety || 'Normal').trim();
  const grade = (raw.grade || raw.Grade || 'FAQ').trim();
  const dateStr = raw.arrival_date || raw.Arrival_Date || raw.market_date || raw.arrivalDate;
  const arrivalDate = parseArrivalDate(dateStr);

  const rawMin = raw.min_price || raw.Min_Price || raw.minPrice;
  const rawMax = raw.max_price || raw.Max_Price || raw.maxPrice;
  const rawModal = raw.modal_price || raw.Modal_Price || raw.modalPrice;

  const minPrice = rawMin !== undefined && rawMin !== null && rawMin !== '' && !isNaN(Number(rawMin))
    ? Number(rawMin)
    : null;

  const maxPrice = rawMax !== undefined && rawMax !== null && rawMax !== '' && !isNaN(Number(rawMax))
    ? Number(rawMax)
    : null;

  const modalPrice = rawModal !== undefined && rawModal !== null && rawModal !== '' && !isNaN(Number(rawModal))
    ? Number(rawModal)
    : null;

  // Validation: mandatory fields must exist and modalPrice must be non-negative
  if (!state || !district || !market || !commodity || !arrivalDate || modalPrice === null || modalPrice < 0) {
    return null;
  }

  // Reject negative prices if min/max are provided
  if (minPrice !== null && minPrice < 0) return null;
  if (maxPrice !== null && maxPrice < 0) return null;

  // Enforce Minimum Price <= Modal Price <= Maximum Price (when bounds exist)
  if (minPrice !== null && minPrice > modalPrice) return null;
  if (maxPrice !== null && modalPrice > maxPrice) return null;
  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) return null;

  const rawQty = raw.arrival_quantity || raw.Arrival_Quantity || raw.arrivalQuantity;
  const arrivalQuantity = rawQty !== undefined && rawQty !== null && rawQty !== '' && !isNaN(Number(rawQty))
    ? Number(rawQty)
    : null;

  return {
    state,
    district,
    market,
    commodity,
    variety,
    grade,
    arrivalDate,
    minPrice,
    maxPrice,
    modalPrice,
    priceUnit: '₹/Quintal',
    arrivalQuantity,
    arrivalUnit: 'Tonnes',
    dataSource: source,
    retrievedAt: new Date(),
  };
}

/**
 * Upserts normalized mandi price records to MongoDB in bulk, avoiding duplicates
 */
export async function upsertMandiPrices(records, source = 'AGMARKNET / data.gov.in') {
  await connectDB();

  const validRecords = [];
  for (const raw of records) {
    const normalized = normalizeRecord(raw, source);
    if (normalized) {
      validRecords.push(normalized);
    }
  }

  if (validRecords.length === 0) {
    return { success: false, total: 0, upsertedCount: 0, message: 'No valid records to insert' };
  }

  const operations = validRecords.map((item) => ({
    updateOne: {
      filter: {
        state: item.state,
        district: item.district,
        market: item.market,
        commodity: item.commodity,
        variety: item.variety,
        arrivalDate: item.arrivalDate,
      },
      update: {
        $set: {
          minPrice: item.minPrice,
          maxPrice: item.maxPrice,
          modalPrice: item.modalPrice,
          priceUnit: item.priceUnit,
          arrivalQuantity: item.arrivalQuantity,
          arrivalUnit: item.arrivalUnit,
          grade: item.grade,
          dataSource: item.dataSource,
          retrievedAt: item.retrievedAt,
        },
        $setOnInsert: {
          state: item.state,
          district: item.district,
          market: item.market,
          commodity: item.commodity,
          variety: item.variety,
          arrivalDate: item.arrivalDate,
        },
      },
      upsert: true,
    },
  }));

  const bulkResult = await MandiPrice.bulkWrite(operations, { ordered: false });

  await invalidateCache('', [
    'mandi-prices',
    'mandi-trends',
    'mandi-compare',
    'prediction-readiness',
    'nearby-mandis',
  ]);

  return {
    success: true,
    total: validRecords.length,
    upsertedCount: bulkResult.upsertedCount || 0,
    modifiedCount: bulkResult.modifiedCount || 0,
    matchedCount: bulkResult.matchedCount || 0,
  };
}

/**
 * Loads official Agmarknet bulletin dataset from disk
 */
export function loadOfficialAgmarknetDataset() {
  const filePath = path.join(process.cwd(), 'src', 'data', 'agmarknet_latest.json');
  if (!fs.existsSync(filePath)) {
    return [];
  }
  const raw = fs.readFileSync(filePath, 'utf8');
  return JSON.parse(raw);
}

/**
 * Synchronizes Agmarknet mandi data.
 * Checks for live data.gov.in API key; if unavailable or blocked, falls back to official Agmarknet dataset file.
 */
export async function syncAgmarknetData() {
  const apiKey = getDataGovApiKey();

  if (apiKey) {
    try {
      const records = await fetchLiveDataGovRecords({ limit: 1000 });
      if (records.length > 0) {
        const result = await upsertMandiPrices(records, 'data.gov.in (Official Live API)');
        return {
          ...result,
          source: 'data.gov.in (Official Live API)',
          isLive: true,
        };
      }
    } catch (err) {
      console.warn('Live data.gov.in fetch encountered error, using local Agmarknet bulletin:', err.message);
    }
  }

  // Fallback to verified official Agmarknet daily bulletin dataset
  const localData = loadOfficialAgmarknetDataset();
  const result = await upsertMandiPrices(localData, 'AGMARKNET Daily Bulletin');

  return {
    ...result,
    source: 'AGMARKNET Daily Bulletin',
    isLive: false,
    apiKeyConfigured: Boolean(apiKey),
    note: apiKey ? 'Live API request timed out, served from verified Agmarknet bulletin.' : 'To enable automatic live sync from data.gov.in, add DATA_GOV_API_KEY in .env.local.',
  };
}

/**
 * Queries stored mandi prices from MongoDB with filters, pagination, and dropdown lists
 */
async function _queryMandiPrices({
  commodity = '',
  state = '',
  district = '',
  market = '',
  date = '',
  page = 1,
  limit = 20,
} = {}) {
  await connectDB();

  // If database is empty on first query, seed immediately from local Agmarknet bulletin
  // and kick off live data.gov.in sync asynchronously in the background.
  const countInDb = await MandiPrice.estimatedDocumentCount();
  if (countInDb === 0) {
    const localData = loadOfficialAgmarknetDataset();
    if (localData.length > 0) {
      await upsertMandiPrices(localData, 'AGMARKNET Daily Bulletin');
    }
    syncAgmarknetData().catch((err) => {
      console.warn('Background Agmarknet sync error:', err?.message);
    });
  }

  // When a state is selected and DATA_GOV_API_KEY is configured, try targeted live fetch if not yet synced today
  if (state && typeof state === 'string' && state.trim() && getDataGovApiKey()) {
    await syncOnDemandStateCrop({
      state: state.trim(),
      commodity: typeof commodity === 'string' ? commodity.trim() : '',
    }).catch(() => {});
  }

  const filter = {};

  if (commodity && typeof commodity === 'string' && commodity.trim()) {
    filter.commodity = { $regex: escapeRegex(commodity.trim()), $options: 'i' };
  }

  if (state && typeof state === 'string' && state.trim()) {
    filter.state = state.trim();
  }

  if (district && typeof district === 'string' && district.trim()) {
    filter.district = district.trim();
  }

  if (market && typeof market === 'string' && market.trim()) {
    filter.market = { $regex: escapeRegex(market.trim()), $options: 'i' };
  }

  if (date && typeof date === 'string' && date.trim()) {
    const parsedDate = parseArrivalDate(date.trim());
    if (parsedDate) {
      const nextDay = new Date(parsedDate);
      nextDay.setUTCDate(nextDay.getUTCDate() + 1);
      filter.arrivalDate = { $gte: parsedDate, $lt: nextDay };
    }
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * pageSize;

  let [records, total, distinctStates, distinctDistricts, distinctCommodities, latestRecord] = await Promise.all([
    MandiPrice.find(filter)
      .sort({ arrivalDate: -1, modalPrice: -1 })
      .skip(skip)
      .limit(pageSize)
      .lean(),
    MandiPrice.countDocuments(filter),
    MandiPrice.distinct('state'),
    state ? MandiPrice.distinct('district', { state: state.trim() }) : MandiPrice.distinct('district'),
    MandiPrice.distinct('commodity'),
    MandiPrice.findOne().sort({ arrivalDate: -1 }).select('arrivalDate retrievedAt dataSource').lean(),
  ]);

  let districtFallbackUsed = false;
  let districtFallbackMessage = null;

  // If a specific district was selected and has no reported records, fall back to state-wide latest rates
  if (total === 0 && district && typeof district === 'string' && district.trim() && state && state.trim()) {
    const fallbackFilter = { ...filter };
    delete fallbackFilter.district;

    let fallbackRecords = await MandiPrice.find(fallbackFilter)
      .sort({ arrivalDate: -1, modalPrice: -1 })
      .skip(skip)
      .limit(pageSize)
      .lean();
    let fallbackTotal = await MandiPrice.countDocuments(fallbackFilter);

    // If commodity/market/date narrowed it to 0 as well, show latest available rates in that state
    if (fallbackTotal === 0) {
      const stateOnlyFilter = { state: state.trim() };
      fallbackRecords = await MandiPrice.find(stateOnlyFilter)
        .sort({ arrivalDate: -1, modalPrice: -1 })
        .skip(skip)
        .limit(pageSize)
        .lean();
      fallbackTotal = await MandiPrice.countDocuments(stateOnlyFilter);
    }

    if (fallbackTotal > 0) {
      records = fallbackRecords;
      total = fallbackTotal;
      districtFallbackUsed = true;
      districtFallbackMessage = `No auction rates reported today for ${district.trim()} yet — showing nearby or latest available rates`;
    }
  }

  const isUttarPradesh = typeof state === 'string' && state.trim().toLowerCase() === 'uttar pradesh';
  const mergedDistricts = isUttarPradesh
    ? Array.from(new Set([...UP_DISTRICTS, ...distinctDistricts.filter(Boolean)])).sort((a, b) =>
        a.localeCompare(b)
      )
    : distinctDistricts.filter(Boolean).sort();

  const serialized = records.map((r) => ({
    ...r,
    _id: r._id.toString(),
    arrivalDate: r.arrivalDate ? r.arrivalDate.toISOString() : null,
    retrievedAt: r.retrievedAt ? r.retrievedAt.toISOString() : null,
    createdAt: r.createdAt ? r.createdAt.toISOString() : null,
    updatedAt: r.updatedAt ? r.updatedAt.toISOString() : null,
  }));

  const hasLiveRecord = serialized.some(
    (r) => typeof r.dataSource === 'string' && r.dataSource.toLowerCase().includes('data.gov.in') && r.dataSource.toLowerCase().includes('live')
  );
  const latestIsLive =
    typeof latestRecord?.dataSource === 'string' &&
    latestRecord.dataSource.toLowerCase().includes('data.gov.in') &&
    latestRecord.dataSource.toLowerCase().includes('live');
  const sourceFlag = hasLiveRecord || (serialized.length === 0 && latestIsLive) ? 'live' : 'fallback';

  return {
    records: serialized,
    total,
    totalRecords: total,
    source: sourceFlag,
    districtFallbackUsed,
    districtFallbackMessage,
    page: pageNum,
    pageSize,
    totalPages: Math.ceil(total / pageSize) || 1,
    states: distinctStates.sort(),
    districts: mergedDistricts,
    commodities: distinctCommodities.sort(),
    latestDate: latestRecord?.arrivalDate ? latestRecord.arrivalDate.toISOString() : null,
    lastUpdated: latestRecord?.retrievedAt ? latestRecord.retrievedAt.toISOString() : null,
    dataSource: latestRecord?.dataSource || 'AGMARKNET / data.gov.in',
  };
}

export const queryMandiPrices = createCachedQuery(_queryMandiPrices, ['mandi-prices'], {
  revalidate: 300,
  tags: ['mandi-prices'],
});

const backgroundSyncTimestamps = new Map();
const BACKGROUND_SYNC_COOLDOWN_MS = 10 * 60 * 1000;

/**
 * Triggers non-blocking background sync with data.gov.in (deduplicated with a 10-min cooldown)
 */
export function triggerBackgroundStateCropSync({ state, commodity }) {
  if (!getDataGovApiKey() || !state) return;
  const key = `${state.trim().toLowerCase()}:${(commodity || '').trim().toLowerCase()}`;
  const now = Date.now();
  const lastRun = backgroundSyncTimestamps.get(key) || 0;
  if (now - lastRun < BACKGROUND_SYNC_COOLDOWN_MS) return;

  backgroundSyncTimestamps.set(key, now);
  syncOnDemandStateCrop({ state, commodity }).catch((err) => {
    console.warn('Background state-crop sync error:', err?.message);
  });
}

/**
 * Automatically triggers a targeted on-demand fetch from data.gov.in for a specific state & commodity
 * if MongoDB doesn't have today's live arrival data yet.
 */
export async function syncOnDemandStateCrop({ state, commodity = '' }) {
  const apiKey = getDataGovApiKey();
  if (!apiKey || !state) return { synced: false, reason: 'missing_params_or_key' };

  try {
    const todayUtc = new Date();
    todayUtc.setUTCHours(0, 0, 0, 0);

    const cleanState = state.trim();
    const cleanCrop = typeof commodity === 'string' ? commodity.trim() : '';

    const existsFilter = {
      state: { $regex: new RegExp(`^${escapeRegex(cleanState)}$`, 'i') },
      arrivalDate: { $gte: todayUtc },
      dataSource: { $regex: /live/i },
    };
    if (cleanCrop) {
      existsFilter.commodity = { $regex: new RegExp(`^${escapeRegex(cleanCrop)}$`, 'i') };
    }

    const hasToday = await MandiPrice.exists(existsFilter);

    if (hasToday) {
      return { synced: false, reason: 'already_up_to_date' };
    }

    // 1. Primary targeted fetch (uses filters[state.keyword] with filters[state] retry)
    let records = [];
    if (cleanCrop) {
      records = await fetchLiveDataGovRecords({
        state: cleanState,
        commodity: cleanCrop,
        limit: 1000,
      }).catch(() => []);
    }

    // 2. State-wide live fetch if no crop specified or 0 records returned for specific crop
    if (records.length === 0) {
      records = await fetchLiveDataGovRecords({
        state: cleanState,
        limit: 1000,
      }).catch(() => []);
    }

    if (records.length > 0) {
      const upsertResult = await upsertMandiPrices(records, 'data.gov.in (Official Live API)');
      return {
        synced: true,
        count: records.length,
        upsertResult,
      };
    }

    return { synced: false, reason: 'no_live_records_available' };
  } catch (err) {
    console.warn(`On-demand sync error for ${state} - ${commodity}:`, err.message);
    return { synced: false, error: err.message };
  }
}

/**
 * Helper to calculate median of an array of numbers
 */
function calculateMedian(numbers) {
  if (!numbers || numbers.length === 0) return 0;
  const sorted = [...numbers].filter((n) => typeof n === 'number' && !isNaN(n)).sort((a, b) => a - b);
  if (sorted.length === 0) return 0;
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 !== 0) {
    return sorted[mid];
  }
  return Number(((sorted[mid - 1] + sorted[mid]) / 2).toFixed(2));
}

/**
 * Retrieves historical price observations and descriptive analytics for trend charting.
 * Strictly groups by unique arrival_date (YYYY-MM-DD) so no repeated dates appear on the X-axis.
 * When a specific mandi is selected: plots exact daily modal_price (with min_price and max_price).
 * When 'All Mandis' is selected: plots daily median modal_price across the state.
 */
async function _getHistoricalTrends({
  commodity = 'Wheat',
  state = 'Punjab',
  district = '',
  market = '',
  variety = '',
  range = 'all',
} = {}) {
  await connectDB();

  const targetCommodity = (commodity && typeof commodity === 'string' && commodity.trim())
    ? commodity.trim()
    : 'Wheat';

  const requestedState = (state && typeof state === 'string' && state.trim() && state.trim().toLowerCase() !== 'all')
    ? state.trim()
    : 'Punjab';

  // Serve immediately from MongoDB; trigger background data.gov.in sync asynchronously
  triggerBackgroundStateCropSync({ state: requestedState, commodity: targetCommodity });

  const commRegex = new RegExp(`^${escapeRegex(targetCommodity)}$`, 'i');

  // 1. Fetch available states for this commodity
  const availableStates = (await MandiPrice.distinct('state', { commodity: commRegex })).filter(Boolean).sort();

  // Enforce state selection (never mix multiple states into one trend line)
  let selectedState = requestedState;
  if (!availableStates.includes(selectedState) && availableStates.length > 0) {
    selectedState = availableStates.includes('Punjab') ? 'Punjab' : availableStates[0];
  }

  // 2. Cascading: Available districts for this commodity + state
  const availableDistricts = (await MandiPrice.distinct('district', {
    commodity: commRegex,
    state: selectedState,
  })).filter(Boolean).sort();

  let selectedDistrict = district && typeof district === 'string' ? district.trim() : '';
  if (selectedDistrict && !availableDistricts.includes(selectedDistrict)) {
    selectedDistrict = '';
  }

  // 3. Cascading: Available markets for this commodity + state (+ district if chosen)
  const marketQuery = { commodity: commRegex, state: selectedState };
  if (selectedDistrict) marketQuery.district = selectedDistrict;
  const availableMarkets = (await MandiPrice.distinct('market', marketQuery)).filter(Boolean).sort();

  let selectedMarket = market && typeof market === 'string' ? market.trim() : '';
  if (selectedMarket && !availableMarkets.includes(selectedMarket)) {
    selectedMarket = '';
  }

  // 4. Cascading: Available varieties
  const varietyQuery = { commodity: commRegex, state: selectedState };
  if (selectedDistrict) varietyQuery.district = selectedDistrict;
  if (selectedMarket) varietyQuery.market = selectedMarket;
  const availableVarieties = (await MandiPrice.distinct('variety', varietyQuery)).filter(Boolean).sort();

  let selectedVariety = variety && typeof variety === 'string' ? variety.trim() : '';
  if (selectedVariety && !availableVarieties.includes(selectedVariety)) {
    selectedVariety = '';
  }

  // 5. Construct query filter for actual price records
  const recordsFilter = {
    commodity: commRegex,
    state: selectedState,
  };

  if (selectedDistrict) recordsFilter.district = selectedDistrict;
  if (selectedMarket) recordsFilter.market = selectedMarket;
  if (selectedVariety) recordsFilter.variety = selectedVariety;

  // Handle date range
  if (range && range !== 'all') {
    const latestDoc = await MandiPrice.findOne(recordsFilter).sort({ arrivalDate: -1 }).select('arrivalDate').lean();
    if (latestDoc?.arrivalDate) {
      const anchorDate = new Date(latestDoc.arrivalDate);
      let daysBack = 7;
      if (range === '30d') daysBack = 30;
      if (range === '3m') daysBack = 90;

      const startDate = new Date(anchorDate);
      startDate.setUTCDate(startDate.getUTCDate() - daysBack);
      startDate.setUTCHours(0, 0, 0, 0);
      recordsFilter.arrivalDate = { $gte: startDate, $lte: anchorDate };
    }
  }

  // Fetch raw matching records
  const rawRecords = await MandiPrice.find(recordsFilter)
    .sort({ arrivalDate: 1, modalPrice: 1 })
    .lean();

  // 6. Group records strictly by unique arrival_date (YYYY-MM-DD)
  const groupedByDate = new Map();
  for (const r of rawRecords) {
    if (!r.arrivalDate) continue;
    const dateStr = r.arrivalDate.toISOString().split('T')[0];
    if (!groupedByDate.has(dateStr)) {
      groupedByDate.set(dateStr, []);
    }
    groupedByDate.get(dateStr).push(r);
  }

  const sortedDates = Array.from(groupedByDate.keys()).sort();
  const isSingleMandi = Boolean(selectedMarket && selectedMarket.trim() && selectedMarket !== 'All');

  const points = sortedDates.map((dateStr) => {
    const recordsOnDate = groupedByDate.get(dateStr);

    let modalPrice = 0;
    let minPrice = null;
    let maxPrice = null;
    let marketLabel = '';
    let varietyLabel = '';

    if (isSingleMandi) {
      // Specific Mandi: plot exact daily modal_price, min_price, max_price
      const matched = selectedVariety
        ? recordsOnDate.find((r) => r.variety?.toLowerCase() === selectedVariety.toLowerCase())
        : null;
      const target = matched || recordsOnDate[0];

      modalPrice = target.modalPrice;
      minPrice = target.minPrice !== null && target.minPrice !== undefined ? target.minPrice : target.modalPrice;
      maxPrice = target.maxPrice !== null && target.maxPrice !== undefined ? target.maxPrice : target.modalPrice;
      marketLabel = target.market;
      varietyLabel = target.variety || 'Standard';
    } else {
      // All Mandis within state (or district): plot daily median modal price across state
      const modals = recordsOnDate.map((r) => r.modalPrice).filter((v) => typeof v === 'number' && !isNaN(v));
      modalPrice = calculateMedian(modals);

      const mins = recordsOnDate.map((r) => r.minPrice).filter((v) => typeof v === 'number' && !isNaN(v));
      const maxs = recordsOnDate.map((r) => r.maxPrice).filter((v) => typeof v === 'number' && !isNaN(v));

      minPrice = mins.length > 0 ? Math.min(...mins) : modalPrice;
      maxPrice = maxs.length > 0 ? Math.max(...maxs) : modalPrice;
      marketLabel = selectedDistrict ? `All Mandis (${selectedDistrict})` : `All Mandis (${selectedState})`;
      varietyLabel = 'State Median';
    }

    const pricePerKg = Number((modalPrice / 100).toFixed(2));
    const minPricePerKg = minPrice !== null ? Number((minPrice / 100).toFixed(2)) : null;
    const maxPricePerKg = maxPrice !== null ? Number((maxPrice / 100).toFixed(2)) : null;

    return {
      id: `${dateStr}_${marketLabel}`,
      date: dateStr,
      arrivalDate: new Date(dateStr).toISOString(),
      modalPrice,
      pricePerKg,
      minPrice,
      minPricePerKg,
      maxPrice,
      maxPricePerKg,
      market: marketLabel,
      district: selectedDistrict || 'All Districts',
      state: selectedState,
      variety: varietyLabel,
      priceUnit: '₹/Quintal',
      priceUnitKg: '₹/kg',
      observationsCount: recordsOnDate.length,
    };
  });

  const distinctDates = sortedDates;
  const hasSufficientData = points.length >= 2;

  // 7. Calculate 4 bottom observation cards strictly from this grouped daily time-series
  let insights = null;
  if (points.length > 0) {
    const modalPrices = points.map((p) => p.modalPrice);
    const highestVal = Math.max(...modalPrices);
    const lowestVal = Math.min(...modalPrices);

    const highestPoint = points.find((p) => p.modalPrice === highestVal);
    const lowestPoint = points.find((p) => p.modalPrice === lowestVal);
    const firstPoint = points[0];
    const lastPoint = points[points.length - 1];

    const changeAmount = Number((lastPoint.modalPrice - firstPoint.modalPrice).toFixed(2));
    const changePct = firstPoint.modalPrice > 0
      ? Number(((changeAmount / firstPoint.modalPrice) * 100).toFixed(2))
      : 0;

    insights = {
      observationCount: points.length,
      distinctDatesCount: points.length,
      highest: {
        price: highestVal,
        pricePerKg: Number((highestVal / 100).toFixed(2)),
        date: highestPoint?.date,
        market: highestPoint?.market,
      },
      lowest: {
        price: lowestVal,
        pricePerKg: Number((lowestVal / 100).toFixed(2)),
        date: lowestPoint?.date,
        market: lowestPoint?.market,
      },
      latest: {
        price: lastPoint.modalPrice,
        pricePerKg: Number((lastPoint.modalPrice / 100).toFixed(2)),
        date: lastPoint.date,
        market: lastPoint.market,
      },
      first: {
        price: firstPoint.modalPrice,
        pricePerKg: Number((firstPoint.modalPrice / 100).toFixed(2)),
        date: firstPoint.date,
        market: firstPoint.market,
      },
      last: {
        price: lastPoint.modalPrice,
        pricePerKg: Number((lastPoint.modalPrice / 100).toFixed(2)),
        date: lastPoint.date,
        market: lastPoint.market,
      },
      changeAmount,
      changeAmountPerKg: Number((changeAmount / 100).toFixed(2)),
      changePct,
      spread: Number((highestVal - lowestVal).toFixed(2)),
      spreadPerKg: Number(((highestVal - lowestVal) / 100).toFixed(2)),
      priceUnit: '₹/Quintal',
      priceUnitKg: '₹/kg',
      timeframeStart: firstPoint.date,
      timeframeEnd: lastPoint.date,
      disclaimer: 'Official Agmarknet APMC market observations. Not financial advice or guaranteed future prices.',
    };
  }

  let totalAvailableHistoryDays = 0;
  let availableSpanText = 'No recorded arrivals';
  if (sortedDates.length === 1) {
    totalAvailableHistoryDays = 1;
    availableSpanText = `1 day available (${sortedDates[0]})`;
  } else if (sortedDates.length > 1) {
    const dStart = new Date(sortedDates[0]);
    const dEnd = new Date(sortedDates[sortedDates.length - 1]);
    totalAvailableHistoryDays = Math.round((dEnd - dStart) / (1000 * 60 * 60 * 24)) + 1;
    availableSpanText = `${totalAvailableHistoryDays} days (${sortedDates[0]} to ${sortedDates[sortedDates.length - 1]})`;
  }

  return {
    commodity: targetCommodity,
    selectedState,
    selectedDistrict,
    selectedMarket: selectedMarket || 'All',
    selectedVariety: selectedVariety || 'All',
    points,
    distinctDates,
    hasSufficientData,
    insights,
    totalAvailableHistoryDays,
    availableSpanText,
    dataLimitations: hasSufficientData
      ? null
      : distinctDates.length === 1
        ? `Only 1 market arrival date (${distinctDates[0]}) recorded for this selection. At least 2 distinct dates are required to plot a trend line. Showing verified observations without generating fake historical values.`
        : 'No records available for the selected filters.',
    availableStates,
    availableDistricts,
    availableMarkets,
    availableVarieties,
  };
}

export const getHistoricalTrends = createCachedQuery(_getHistoricalTrends, ['mandi-trends'], {
  revalidate: 600,
  tags: ['mandi-trends'],
});

/**
 * Compares 2 to 4 mandis for a given commodity on the same or latest date
 */
async function _compareMandis({
  commodity,
  markets = [],
  date,
} = {}) {
  await connectDB();

  if (!commodity || typeof commodity !== 'string' || !commodity.trim()) {
    return {
      error: 'Commodity is required for mandi comparison.',
      chartData: [],
      insights: null,
    };
  }

  const rawMarkets = Array.isArray(markets)
    ? markets
    : typeof markets === 'string'
      ? markets.split(',').map((m) => m.trim()).filter(Boolean)
      : [];

  const cleanMarkets = Array.from(new Set(rawMarkets.map((m) => m.trim()))).slice(0, 4);

  // Available markets for this commodity
  const allCommodityMarkets = await MandiPrice.distinct('market', {
    commodity: { $regex: new RegExp(`^${commodity.trim()}$`, 'i') },
  });

  if (cleanMarkets.length < 2) {
    return {
      error: 'Please select between 2 and 4 mandis to compare.',
      availableMarkets: allCommodityMarkets.sort(),
      chartData: [],
      insights: null,
    };
  }

  // Determine comparison date
  let comparisonDate = null;
  if (date) {
    comparisonDate = parseArrivalDate(date);
  } else {
    const latestRecord = await MandiPrice.findOne({
      commodity: { $regex: new RegExp(`^${commodity.trim()}$`, 'i') },
    })
      .sort({ arrivalDate: -1 })
      .select('arrivalDate')
      .lean();
    if (latestRecord?.arrivalDate) {
      comparisonDate = new Date(latestRecord.arrivalDate);
      comparisonDate.setUTCHours(0, 0, 0, 0);
    }
  }

  if (!comparisonDate) {
    return {
      error: 'No market records found for this commodity.',
      availableMarkets: allCommodityMarkets.sort(),
      chartData: [],
      insights: null,
    };
  }

  const nextDay = new Date(comparisonDate);
  nextDay.setUTCDate(nextDay.getUTCDate() + 1);

  // Fetch records for each market
  const chartData = [];
  let dateMismatch = false;
  let unitMismatch = false;
  const firstUnit = '₹/Quintal';

  for (const marketName of cleanMarkets) {
    // Try to find on the target date first
    let record = await MandiPrice.findOne({
      commodity: { $regex: new RegExp(`^${commodity.trim()}$`, 'i') },
      market: { $regex: new RegExp(`^${marketName}$`, 'i') },
      arrivalDate: { $gte: comparisonDate, $lt: nextDay },
    }).lean();

    let isDifferentDate = false;

    // If no report on target date, find the most recent available date
    if (!record) {
      record = await MandiPrice.findOne({
        commodity: { $regex: new RegExp(`^${commodity.trim()}$`, 'i') },
        market: { $regex: new RegExp(`^${marketName}$`, 'i') },
      })
        .sort({ arrivalDate: -1 })
        .lean();

      if (record) {
        isDifferentDate = true;
        dateMismatch = true;
      }
    }

    if (record) {
      const recDate = record.arrivalDate ? record.arrivalDate.toISOString().split('T')[0] : null;
      const isCorrectDate = !isDifferentDate;
      const isCorrectUnit = (!record.priceUnit || record.priceUnit === firstUnit);

      if (record.priceUnit && record.priceUnit !== firstUnit) {
        unitMismatch = true;
      }

      chartData.push({
        market: record.market,
        district: record.district,
        state: record.state,
        commodity: record.commodity,
        variety: record.variety,
        grade: record.grade,
        modalPrice: record.modalPrice,
        minPrice: record.minPrice,
        maxPrice: record.maxPrice,
        priceUnit: record.priceUnit || '₹/Quintal',
        arrivalDate: recDate,
        isDifferentDate,
        isEligibleForRanking: isCorrectDate && isCorrectUnit && typeof record.modalPrice === 'number',
        ineligibilityReason: !isCorrectDate
          ? `Reported on different date (${recDate})`
          : !isCorrectUnit
          ? `Unit (${record.priceUnit}) differs from ₹/Quintal`
          : null,
        hasData: true,
      });
    } else {
      chartData.push({
        market: marketName,
        hasData: false,
        modalPrice: null,
        isEligibleForRanking: false,
        ineligibilityReason: 'No report recorded for this market.',
        note: 'No report available for this market.',
      });
    }
  }

  // Strictly rank mandis sharing the same crop, comparison date, and ₹/Quintal unit
  const validRankablePoints = chartData.filter((d) => d.isEligibleForRanking);

  let insights = null;
  if (validRankablePoints.length >= 2) {
    const prices = validRankablePoints.map((p) => p.modalPrice);
    const highestVal = Math.max(...prices);
    const lowestVal = Math.min(...prices);

    const highest = validRankablePoints.find((p) => p.modalPrice === highestVal);
    const lowest = validRankablePoints.find((p) => p.modalPrice === lowestVal);
    const spread = highestVal - lowestVal;
    const spreadPct = lowestVal > 0 ? Number(((spread / lowestVal) * 100).toFixed(2)) : 0;
    const avgPrice = Math.round(prices.reduce((a, b) => a + b, 0) / prices.length);

    chartData.forEach((p) => {
      if (p.isEligibleForRanking) {
        p.isHighest = p.modalPrice === highestVal;
        p.isLowest = p.modalPrice === lowestVal;
        p.diffVsLowest = p.modalPrice - lowestVal;
        p.diffVsAverage = p.modalPrice - avgPrice;
      } else {
        p.isHighest = false;
        p.isLowest = false;
        p.diffVsLowest = null;
        p.diffVsAverage = null;
      }
    });

    insights = {
      highestMandi: {
        market: highest.market,
        district: highest.district,
        state: highest.state,
        price: highest.modalPrice,
        date: highest.arrivalDate,
        unit: highest.priceUnit,
      },
      lowestMandi: {
        market: lowest.market,
        district: lowest.district,
        state: lowest.state,
        price: lowest.modalPrice,
        date: lowest.arrivalDate,
        unit: lowest.priceUnit,
      },
      spread,
      spreadPct,
      avgPrice,
      summaryText: `${highest.market} (${highest.state}) reported the highest modal rate at ₹${highest.modalPrice}/Quintal, which is ₹${spread}/Quintal (+${spreadPct}%) higher than ${lowest.market} (${lowest.state}) at ₹${lowest.modalPrice}/Quintal for arrival date ${highest.arrivalDate}.`,
      disclaimer: 'Observations strictly compare records on the same arrival date and ₹/Quintal unit. Excludes records with missing dates or mismatched units.',
    };
  }

  return {
    commodity: commodity.trim(),
    comparisonDate: comparisonDate ? comparisonDate.toISOString().split('T')[0] : null,
    chartData,
    validCount: validRankablePoints.length,
    dateMismatch,
    unitMismatch,
    insights,
    availableMarkets: allCommodityMarkets.sort(),
  };
}

export const compareMandis = createCachedQuery(_compareMandis, ['mandi-compare'], {
  revalidate: 300,
  tags: ['mandi-compare'],
});
