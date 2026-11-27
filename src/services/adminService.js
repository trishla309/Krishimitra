import connectDB from '../lib/db.js';
import MandiPrice from '../models/MandiPrice.js';
import User from '../models/User.js';
import FarmProfile from '../models/FarmProfile.js';
import CropDiagnosis from '../models/CropDiagnosis.js';
import { parseArrivalDate } from './mandiService.js';
import { escapeRegex } from '../lib/utils.js';

/**
 * Aggregates high-level system, mandi, and data source statistics for the Admin Dashboard.
 */
export async function getAdminSystemStats() {
  await connectDB();

  const [
    totalMandiRecords,
    distinctStates,
    distinctDistricts,
    distinctMarkets,
    distinctCommodities,
    latestRecord,
    oldestRecord,
    dataSourceBreakdown,
    totalUsers,
    totalFarmers,
    totalAdmins,
    totalFarmProfiles,
    totalCropDiagnoses,
  ] = await Promise.all([
    MandiPrice.countDocuments({}),
    MandiPrice.distinct('state'),
    MandiPrice.distinct('district'),
    MandiPrice.distinct('market'),
    MandiPrice.distinct('commodity'),
    MandiPrice.findOne({}).sort({ arrivalDate: -1, retrievedAt: -1 }).lean(),
    MandiPrice.findOne({}).sort({ arrivalDate: 1 }).lean(),
    MandiPrice.aggregate([
      { $group: { _id: '$dataSource', count: { $sum: 1 }, latestDate: { $max: '$arrivalDate' } } },
      { $sort: { count: -1 } },
    ]),
    User.countDocuments({}),
    User.countDocuments({ role: 'farmer' }),
    User.countDocuments({ role: 'admin' }),
    FarmProfile.countDocuments({}),
    CropDiagnosis.countDocuments({}),
  ]);

  const distinctDates = await MandiPrice.distinct('arrivalDate');

  return {
    records: {
      total: totalMandiRecords,
      uniqueStates: distinctStates.length,
      uniqueDistricts: distinctDistricts.length,
      uniqueMarkets: distinctMarkets.length,
      uniqueCommodities: distinctCommodities.length,
      uniqueMarketDates: distinctDates.length,
    },
    dates: {
      latestMarketDate: latestRecord?.arrivalDate ? latestRecord.arrivalDate.toISOString() : null,
      oldestMarketDate: oldestRecord?.arrivalDate ? oldestRecord.arrivalDate.toISOString() : null,
      latestRetrievalTimestamp: latestRecord?.retrievedAt ? latestRecord.retrievedAt.toISOString() : null,
    },
    users: {
      totalUsers,
      farmers: totalFarmers,
      admins: totalAdmins,
      farmProfiles: totalFarmProfiles,
      totalCropDiagnoses,
    },
    dataSources: dataSourceBreakdown.map((ds) => ({
      name: ds._id || 'Unknown Source',
      recordCount: ds.count,
      latestDate: ds.latestDate ? new Date(ds.latestDate).toISOString() : null,
    })),
    liveApi: {
      isConfigured: Boolean(process.env.DATAGOV_API_KEY),
      provider: 'data.gov.in / Agmarknet API',
      status: process.env.DATAGOV_API_KEY ? 'API Key Configured' : 'No Key (Using Verified Bulletin Datasets)',
    },
  };
}

/**
 * Performs a comprehensive data quality audit across stored MandiPrice documents.
 * Checks for missing fields, price bounds anomalies, zero/negative prices, and non-standard units.
 */
export async function getMandiDataQualityAudit() {
  await connectDB();

  const total = await MandiPrice.countDocuments({});
  if (total === 0) {
    return {
      totalRecords: 0,
      cleanRecordsCount: 0,
      flaggedRecordsCount: 0,
      qualityScorePct: 100,
      issueSummary: {
        missingFields: 0,
        negativePrices: 0,
        zeroPrices: 0,
        boundsAnomalies: 0,
        nonStandardUnits: 0,
      },
      flaggedRecords: [],
      auditNotice: 'Database has no records yet.',
    };
  }

  // Scan all records for anomalies
  const records = await MandiPrice.find({}).sort({ arrivalDate: -1 }).lean();

  let missingFieldsCount = 0;
  let negativePricesCount = 0;
  let zeroPricesCount = 0;
  let boundsAnomaliesCount = 0;
  let nonStandardUnitsCount = 0;

  const flaggedRecords = [];

  for (const r of records) {
    const reasons = [];

    // 1. Missing mandatory fields check
    if (!r.state || !r.district || !r.market || !r.commodity || !r.arrivalDate || r.modalPrice === undefined || r.modalPrice === null) {
      missingFieldsCount++;
      reasons.push('Missing mandatory APMC fields (state, district, market, commodity, arrivalDate, or modalPrice).');
    }

    // 2. Negative price check
    if ((r.modalPrice !== null && r.modalPrice < 0) || (r.minPrice !== null && r.minPrice < 0) || (r.maxPrice !== null && r.maxPrice < 0)) {
      negativePricesCount++;
      reasons.push('Contains negative price value.');
    }

    // 3. Zero price anomaly
    if (r.modalPrice === 0) {
      zeroPricesCount++;
      reasons.push('Modal price reported as ₹0/Quintal (suspect reporting anomaly).');
    }

    // 4. Price bounds check: minPrice <= modalPrice <= maxPrice (when values exist)
    let hasBoundsIssue = false;
    if (r.minPrice !== null && r.minPrice !== undefined && r.modalPrice !== null && r.modalPrice !== undefined) {
      if (r.minPrice > r.modalPrice) {
        hasBoundsIssue = true;
        reasons.push(`Minimum price (₹${r.minPrice}) is higher than modal price (₹${r.modalPrice}).`);
      }
    }
    if (r.maxPrice !== null && r.maxPrice !== undefined && r.modalPrice !== null && r.modalPrice !== undefined) {
      if (r.modalPrice > r.maxPrice) {
        hasBoundsIssue = true;
        reasons.push(`Modal price (₹${r.modalPrice}) is higher than maximum price (₹${r.maxPrice}).`);
      }
    }
    if (r.minPrice !== null && r.minPrice !== undefined && r.maxPrice !== null && r.maxPrice !== undefined) {
      if (r.minPrice > r.maxPrice) {
        hasBoundsIssue = true;
        reasons.push(`Minimum price (₹${r.minPrice}) is higher than maximum price (₹${r.maxPrice}).`);
      }
    }
    if (hasBoundsIssue) {
      boundsAnomaliesCount++;
    }

    // 5. Unit standard check
    if (r.priceUnit && r.priceUnit !== '₹/Quintal') {
      nonStandardUnitsCount++;
      reasons.push(`Non-standard price unit: "${r.priceUnit}" (expected ₹/Quintal).`);
    }

    if (reasons.length > 0) {
      flaggedRecords.push({
        id: r._id.toString(),
        commodity: r.commodity,
        market: r.market,
        district: r.district,
        state: r.state,
        arrivalDate: r.arrivalDate ? r.arrivalDate.toISOString().split('T')[0] : 'N/A',
        minPrice: r.minPrice,
        maxPrice: r.maxPrice,
        modalPrice: r.modalPrice,
        priceUnit: r.priceUnit || 'N/A',
        dataSource: r.dataSource || 'N/A',
        reasons,
      });
    }
  }

  const flaggedCount = flaggedRecords.length;
  const cleanCount = Math.max(0, total - flaggedCount);
  const qualityScorePct = Math.round((cleanCount / total) * 100);

  return {
    totalRecords: total,
    cleanRecordsCount: cleanCount,
    flaggedRecordsCount: flaggedCount,
    qualityScorePct,
    issueSummary: {
      missingFields: missingFieldsCount,
      negativePrices: negativePricesCount,
      zeroPrices: zeroPricesCount,
      boundsAnomalies: boundsAnomaliesCount,
      nonStandardUnits: nonStandardUnitsCount,
    },
    flaggedRecords,
    auditNotice: 'Data quality checks flag anomalies for administrator inspection. KrishiMitra policy strictly forbids automated silent deletion of historical APMC data.',
  };
}

/**
 * Searches and paginates mandi price records for the admin inspector table.
 */
export async function getAdminMandiRecords({
  commodity = '',
  state = '',
  district = '',
  market = '',
  date = '',
  sortBy = 'arrivalDate',
  sortOrder = 'desc',
  page = 1,
  limit = 25,
} = {}) {
  await connectDB();

  const filter = {};

  if (commodity && typeof commodity === 'string' && commodity.trim()) {
    filter.commodity = { $regex: escapeRegex(commodity.trim()), $options: 'i' };
  }
  if (state && typeof state === 'string' && state.trim()) {
    filter.state = { $regex: `^${escapeRegex(state.trim())}$`, $options: 'i' };
  }
  if (district && typeof district === 'string' && district.trim()) {
    filter.district = { $regex: `^${escapeRegex(district.trim())}$`, $options: 'i' };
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
  const pageSize = Math.min(100, Math.max(1, parseInt(limit, 10) || 25));
  const skip = (pageNum - 1) * pageSize;

  const order = sortOrder === 'asc' ? 1 : -1;
  const sort = {};
  if (sortBy === 'modalPrice') {
    sort.modalPrice = order;
  } else if (sortBy === 'commodity') {
    sort.commodity = order;
  } else if (sortBy === 'market') {
    sort.market = order;
  } else {
    sort.arrivalDate = order;
    sort.modalPrice = -1;
  }

  const [records, total, distinctCommodities, distinctStates] = await Promise.all([
    MandiPrice.find(filter).sort(sort).skip(skip).limit(pageSize).lean(),
    MandiPrice.countDocuments(filter),
    MandiPrice.distinct('commodity'),
    MandiPrice.distinct('state'),
  ]);

  const serialized = records.map((r) => {
    // Check for any data flags on this record
    const flags = [];
    if (r.modalPrice <= 0) flags.push('Invalid Modal Price');
    if (r.minPrice !== null && r.minPrice > r.modalPrice) flags.push('Min > Modal');
    if (r.maxPrice !== null && r.modalPrice > r.maxPrice) flags.push('Modal > Max');
    if (r.priceUnit && r.priceUnit !== '₹/Quintal') flags.push('Non-standard Unit');

    return {
      id: r._id.toString(),
      state: r.state,
      district: r.district,
      market: r.market,
      commodity: r.commodity,
      variety: r.variety || 'Normal',
      grade: r.grade || 'FAQ',
      arrivalDate: r.arrivalDate ? r.arrivalDate.toISOString().split('T')[0] : null,
      minPrice: r.minPrice,
      maxPrice: r.maxPrice,
      modalPrice: r.modalPrice,
      priceUnit: r.priceUnit || '₹/Quintal',
      arrivalQuantity: r.arrivalQuantity,
      arrivalUnit: r.arrivalUnit || 'Tonnes',
      dataSource: r.dataSource || 'AGMARKNET / data.gov.in',
      retrievedAt: r.retrievedAt ? r.retrievedAt.toISOString() : null,
      flags,
      isValid: flags.length === 0,
    };
  });

  return {
    records: serialized,
    total,
    page: pageNum,
    pageSize,
    totalPages: Math.ceil(total / pageSize) || 1,
    filterOptions: {
      commodities: distinctCommodities.sort(),
      states: distinctStates.sort(),
    },
  };
}

/**
 * Pre-validates incoming records before ingestion.
 * Reports counts for valid to insert (new), valid to update (overwrite), and invalid to reject with specific reasons.
 * DOES NOT write to database.
 */
export async function previewAndValidateImport(rawRecords) {
  await connectDB();

  if (!Array.isArray(rawRecords) || rawRecords.length === 0) {
    return {
      success: false,
      error: 'Please provide an array of records to validate.',
      totalSubmitted: 0,
      validNewCount: 0,
      validUpdateCount: 0,
      rejectedCount: 0,
      rejectedDetails: [],
      sampleValidRecords: [],
    };
  }

  const validNew = [];
  const validUpdate = [];
  const rejected = [];

  // Track unique compound keys inside this batch to catch batch duplicates
  const batchSeenKeys = new Set();

  for (let i = 0; i < rawRecords.length; i++) {
    const raw = rawRecords[i];
    const rowNum = i + 1;
    const errors = [];

    if (!raw || typeof raw !== 'object') {
      rejected.push({ rowNum, record: raw, errors: ['Record must be a valid JSON object.'] });
      continue;
    }

    const state = (raw.state || raw.State || '').trim();
    const district = (raw.district || raw.District || '').trim();
    const market = (raw.market || raw.Market || '').trim();
    const commodity = (raw.commodity || raw.Commodity || '').trim();
    const variety = (raw.variety || raw.Variety || 'Normal').trim();
    const grade = (raw.grade || raw.Grade || 'FAQ').trim();
    const dateStr = raw.arrival_date || raw.Arrival_Date || raw.arrivalDate || raw.market_date;
    const arrivalDate = parseArrivalDate(dateStr);

    if (!state) errors.push('Missing state name.');
    if (!district) errors.push('Missing district name.');
    if (!market) errors.push('Missing mandi / market name.');
    if (!commodity) errors.push('Missing commodity / crop name.');
    if (!arrivalDate) errors.push(`Invalid arrival date format: "${dateStr}". Expected DD/MM/YYYY or YYYY-MM-DD.`);

    const rawModal = raw.modal_price || raw.Modal_Price || raw.modalPrice;
    if (rawModal === undefined || rawModal === null || rawModal === '' || isNaN(Number(rawModal))) {
      errors.push('Missing or invalid modal price.');
    } else if (Number(rawModal) < 0) {
      errors.push('Modal price cannot be negative.');
    }

    const modalPrice = Number(rawModal);

    const rawMin = raw.min_price || raw.Min_Price || raw.minPrice;
    const rawMax = raw.max_price || raw.Max_Price || raw.maxPrice;
    const minPrice = rawMin !== undefined && rawMin !== null && rawMin !== '' && !isNaN(Number(rawMin))
      ? Number(rawMin)
      : null;
    const maxPrice = rawMax !== undefined && rawMax !== null && rawMax !== '' && !isNaN(Number(rawMax))
      ? Number(rawMax)
      : null;

    if (minPrice !== null && minPrice < 0) errors.push('Minimum price cannot be negative.');
    if (maxPrice !== null && maxPrice < 0) errors.push('Maximum price cannot be negative.');

    if (minPrice !== null && modalPrice !== null && minPrice > modalPrice) {
      errors.push(`Minimum price (₹${minPrice}) cannot exceed modal price (₹${modalPrice}).`);
    }
    if (maxPrice !== null && modalPrice !== null && modalPrice > maxPrice) {
      errors.push(`Modal price (₹${modalPrice}) cannot exceed maximum price (₹${maxPrice}).`);
    }

    // Check intra-batch duplicate
    if (arrivalDate && state && district && market && commodity) {
      const dateKey = arrivalDate.toISOString().split('T')[0];
      const batchKey = `${state.toLowerCase()}|${district.toLowerCase()}|${market.toLowerCase()}|${commodity.toLowerCase()}|${variety.toLowerCase()}|${dateKey}`;
      if (batchSeenKeys.has(batchKey)) {
        errors.push('Duplicate record in the same submission batch (same state, market, commodity, variety, and date).');
      } else {
        batchSeenKeys.add(batchKey);
      }
    }

    if (errors.length > 0) {
      rejected.push({
        rowNum,
        commodity: commodity || 'Unknown',
        market: market || 'Unknown',
        date: dateStr || 'N/A',
        errors,
      });
      continue;
    }

    // Check if record already exists in database
    const existing = await MandiPrice.findOne({
      state,
      district,
      market,
      commodity,
      variety,
      arrivalDate,
    }).select('_id modalPrice').lean();

    const normalized = {
      state,
      district,
      market,
      commodity,
      variety,
      grade,
      arrivalDate,
      dateString: arrivalDate.toISOString().split('T')[0],
      minPrice,
      maxPrice,
      modalPrice,
      priceUnit: '₹/Quintal',
      arrivalQuantity: raw.arrival_quantity ? Number(raw.arrival_quantity) : null,
      arrivalUnit: 'Tonnes',
      isUpdate: Boolean(existing),
      previousModalPrice: existing ? existing.modalPrice : null,
    };

    if (existing) {
      validUpdate.push(normalized);
    } else {
      validNew.push(normalized);
    }
  }

  const sampleValid = [...validNew, ...validUpdate].slice(0, 5).map((r) => ({
    commodity: r.commodity,
    market: r.market,
    district: r.district,
    state: r.state,
    arrivalDate: r.dateString,
    modalPrice: r.modalPrice,
    minPrice: r.minPrice,
    maxPrice: r.maxPrice,
    action: r.isUpdate ? 'Update Existing' : 'Insert New',
  }));

  return {
    success: true,
    totalSubmitted: rawRecords.length,
    validNewCount: validNew.length,
    validUpdateCount: validUpdate.length,
    totalValidCount: validNew.length + validUpdate.length,
    rejectedCount: rejected.length,
    rejectedDetails: rejected,
    sampleValidRecords: sampleValid,
    validRecords: [...validNew, ...validUpdate],
    canExecute: (validNew.length + validUpdate.length) > 0,
  };
}

/**
 * Executes safe import of pre-validated records into MongoDB Atlas using bulk upsert.
 */
export async function executeAdminImport(rawRecords, sourceName = 'Official Admin Import') {
  await connectDB();

  const preview = await previewAndValidateImport(rawRecords);
  if (!preview.canExecute || !preview.validRecords || preview.validRecords.length === 0) {
    return {
      success: false,
      error: 'Cannot execute import: No valid records passed validation.',
      preview,
    };
  }

  // Use strictly the pre-validated clean records from preview
  const operations = preview.validRecords.map((r) => ({
    updateOne: {
      filter: {
        state: r.state,
        district: r.district,
        market: r.market,
        commodity: r.commodity,
        variety: r.variety,
        arrivalDate: r.arrivalDate,
      },
      update: {
        $set: {
          minPrice: r.minPrice,
          maxPrice: r.maxPrice,
          modalPrice: r.modalPrice,
          grade: r.grade,
          priceUnit: r.priceUnit || '₹/Quintal',
          arrivalQuantity: r.arrivalQuantity,
          arrivalUnit: r.arrivalUnit || 'Tonnes',
          dataSource: sourceName,
          retrievedAt: new Date(),
        },
        $setOnInsert: {
          state: r.state,
          district: r.district,
          market: r.market,
          commodity: r.commodity,
          variety: r.variety,
          arrivalDate: r.arrivalDate,
        },
      },
      upsert: true,
    },
  }));

  const result = await MandiPrice.bulkWrite(operations, { ordered: false });

  return {
    success: true,
    totalSubmitted: rawRecords.length,
    processedCount: operations.length,
    insertedCount: result.upsertedCount || 0,
    updatedCount: result.modifiedCount || 0,
    matchedCount: result.matchedCount || 0,
    rejectedCount: preview.rejectedCount,
    source: sourceName,
    importedAt: new Date().toISOString(),
  };
}

/**
 * Retrieves paginated users list with joined farm profiles for the Admin Console.
 */
export async function getAdminUsersList({ page = 1, limit = 20, search = '', role = '' } = {}) {
  await connectDB();
  const query = {};
  if (role) {
    query.role = role;
  }
  if (search) {
    const escaped = escapeRegex(search.trim());
    query.$or = [
      { fullName: { $regex: escaped, $options: 'i' } },
      { email: { $regex: escaped, $options: 'i' } },
      { phone: { $regex: escaped, $options: 'i' } },
    ];
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * pageSize;

  const [total, users] = await Promise.all([
    User.countDocuments(query),
    User.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(pageSize)
      .select('-password')
      .lean(),
  ]);

  const userIds = users.map((u) => u._id);
  const farmProfiles = await FarmProfile.find({ user: { $in: userIds } }).lean();
  const farmMap = new Map();
  for (const fp of farmProfiles) {
    farmMap.set(fp.user.toString(), fp);
  }

  const enrichedUsers = users.map((u) => {
    const fp = farmMap.get(u._id.toString()) || null;
    return {
      _id: u._id.toString(),
      fullName: u.fullName,
      email: u.email,
      phone: u.phone,
      role: u.role || 'farmer',
      preferredLanguage: u.preferredLanguage || 'en',
      createdAt: u.createdAt?.toISOString(),
      farmProfile: fp
        ? {
            state: fp.state,
            district: fp.district,
            village: fp.village,
            farmArea: fp.farmArea,
            farmAreaUnit: fp.farmAreaUnit,
            soilType: fp.soilType,
            irrigationSource: fp.irrigationSource,
            farmingSeason: fp.farmingSeason,
            currentCrops: fp.currentCrops,
          }
        : null,
    };
  });

  return {
    users: enrichedUsers,
    total,
    page: pageNum,
    limit: pageSize,
    totalPages: Math.ceil(total / pageSize) || 1,
  };
}

/**
 * Retrieves Crop Doctor AI telemetry and historical diagnostic inquiry logs for Admin.
 */
export async function getAdminCropDiagnosesData({ page = 1, limit = 20, crop = '', category = '', tier = '' } = {}) {
  await connectDB();
  const query = {};
  if (crop) {
    query.crop = { $regex: escapeRegex(crop.trim()), $options: 'i' };
  }
  if (category) {
    query.category = category;
  }
  if (tier) {
    query.confidenceTier = tier;
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * pageSize;

  const [
    total,
    items,
    categoryBreakdown,
    tierBreakdown,
    avgConfidenceResult,
    topDiseases,
  ] = await Promise.all([
    CropDiagnosis.countDocuments(query),
    CropDiagnosis.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(pageSize)
      .populate('user', 'fullName email phone')
      .lean(),
    CropDiagnosis.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]),
    CropDiagnosis.aggregate([
      { $group: { _id: '$confidenceTier', count: { $sum: 1 } } },
    ]),
    CropDiagnosis.aggregate([
      { $group: { _id: null, avgConfidence: { $avg: '$confidenceScore' } } },
    ]),
    CropDiagnosis.aggregate([
      { $group: { _id: '$diseaseName', count: { $sum: 1 }, crop: { $first: '$crop' } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]),
  ]);

  const avgConfidence = avgConfidenceResult[0]?.avgConfidence ? Math.round(avgConfidenceResult[0].avgConfidence) : 0;

  return {
    diagnoses: items.map((d) => ({
      _id: d._id.toString(),
      crop: d.crop,
      plantPart: d.plantPart,
      region: d.region,
      cropStage: d.cropStage,
      category: d.category,
      diseaseName: d.diseaseName,
      scientificName: d.scientificName,
      confidenceScore: d.confidenceScore,
      confidenceTier: d.confidenceTier,
      severity: d.severity,
      visualSymptoms: d.visualSymptoms,
      immediateChemicalAction: d.immediateChemicalAction,
      organicRemedy: d.organicRemedy,
      culturalPrevention: d.culturalPrevention,
      phiWarning: d.phiWarning,
      escalationAdvisory: d.escalationAdvisory,
      createdAt: d.createdAt?.toISOString(),
      user: d.user
        ? {
            fullName: d.user.fullName,
            email: d.user.email,
            phone: d.user.phone,
          }
        : null,
    })),
    total,
    page: pageNum,
    totalPages: Math.ceil(total / pageSize) || 1,
    analytics: {
      totalScans: total,
      avgConfidence,
      categories: categoryBreakdown.reduce((acc, curr) => {
        acc[curr._id] = curr.count;
        return acc;
      }, {}),
      tiers: tierBreakdown.reduce((acc, curr) => {
        acc[curr._id] = curr.count;
        return acc;
      }, {}),
      topDiseases: topDiseases.map((td) => ({
        disease: td._id,
        crop: td.crop,
        count: td.count,
      })),
    },
  };
}

