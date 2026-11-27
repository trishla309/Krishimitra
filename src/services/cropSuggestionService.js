import connectDB from '../lib/db.js';
import FarmProfile from '../models/FarmProfile.js';
import MandiPrice from '../models/MandiPrice.js';
import { CROP_KNOWLEDGE_BASE } from '../data/cropKnowledgeBase.js';
import { escapeRegex } from '../lib/utils.js';
import { createCachedQuery } from '../lib/cache.js';

/**
 * Normalizes season string for matching
 */
function normalizeSeason(seasonStr) {
  if (!seasonStr) return '';
  const s = seasonStr.toLowerCase();
  if (s.includes('rabi') || s.includes('winter')) return 'rabi';
  if (s.includes('kharif') || s.includes('monsoon')) return 'kharif';
  if (s.includes('zaid') || s.includes('summer')) return 'zaid';
  if (s.includes('year') || s.includes('annual')) return 'year-round';
  return s;
}

/**
 * Computes median of numeric array
 */
function computeMedian(values) {
  const nums = values.filter((n) => typeof n === 'number' && !isNaN(n) && n > 0).sort((a, b) => a - b);
  if (nums.length === 0) return null;
  const mid = Math.floor(nums.length / 2);
  return nums.length % 2 !== 0 ? nums[mid] : Math.round((nums[mid - 1] + nums[mid]) / 2);
}

/**
 * Formats INR amounts into Lakhs / Thousands
 */
function formatIndianEarnings(amount) {
  if (!amount || isNaN(amount) || amount <= 0) return null;
  if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(2)} Lakh`;
  }
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

/**
 * Converts farm area to acres for yield * price calculation
 */
function toAcres(area, unit) {
  const num = Number(area);
  if (!num || isNaN(num) || num <= 0) return 1;
  const u = (unit || 'acre').toLowerCase();
  if (u.includes('hectare')) return num * 2.471;
  if (u.includes('bigha')) return num * 0.62;
  return num;
}

/**
 * Builds a commodity regex that also matches common Agmarknet aliases (e.g. Paddy / Rice)
 */
function buildCommodityRegex(cropName) {
  if (cropName.toLowerCase() === 'paddy') {
    return /^(Paddy|Paddy\(Dhan\)\(Common\)|Rice)$/i;
  }
  if (cropName.toLowerCase() === 'gram') {
    return /^(Gram|Bengal Gram\(Gram\)\(Whole\)|Chana)$/i;
  }
  return new RegExp(`^${escapeRegex(cropName)}$`, 'i');
}

/**
 * Evaluates crop suitability for a farmer profile
 * @param {Object} profile - User's FarmProfile document
 * @returns {Array} List of evaluated crops with reasons and suitability rank
 */
export async function generateCropSuggestions(profile) {
  if (!profile || !profile.state || !profile.soilType || !profile.irrigationSource) {
    return {
      profileComplete: false,
      farmSummary: null,
      recommendations: [],
      otherSeasonCrops: [],
      message: 'Farm profile is incomplete. Please complete your farm profile to get personalized crop recommendations.',
    };
  }

  const farmerSeason = normalizeSeason(profile.farmingSeason);
  const farmerSoil = profile.soilType;
  const farmerIrrigation = profile.irrigationSource;
  const farmerState = profile.state;
  const currentCrops = Array.isArray(profile.currentCrops) ? profile.currentCrops : [];
  const isRainfed = farmerIrrigation === 'Rainfed';

  // Connect to DB for mandi price lookups
  await connectDB();

  const evaluatedCrops = await Promise.all(
    CROP_KNOWLEDGE_BASE.map(async (crop) => {
      const reasons = [];
      let suitabilityScore = 0;
      let suitabilityLevel = 'Conditionally Suitable';
      let isSeasonMatch = false;

    // 1. Season Evaluation
    const cropNormalizedSeasons = crop.seasons.map(normalizeSeason);
    if (
      farmerSeason === 'year-round' ||
      cropNormalizedSeasons.includes(farmerSeason) ||
      cropNormalizedSeasons.includes('year-round')
    ) {
      isSeasonMatch = true;
      suitabilityScore += 40;
      reasons.push({
        type: 'season',
        icon: '🗓️',
        title: 'Season Match',
        detail: `Suited for ${profile.farmingSeason || 'current'} season (Sowing: ${crop.sowingWindow}).`,
      });
    }

    // 2. Soil Evaluation
    const isSoilMatch = crop.soilTypes.some(
      (st) => st.toLowerCase() === farmerSoil.toLowerCase() || farmerSoil.toLowerCase().includes(st.toLowerCase())
    );

    if (isSoilMatch) {
      suitabilityScore += 30;
      reasons.push({
        type: 'soil',
        icon: '🌱',
        title: 'Soil Compatibility',
        detail: `Thrives in your ${farmerSoil} soil. Root development and nutrient uptake are well-supported.`,
      });
    } else {
      reasons.push({
        type: 'soil_caution',
        icon: '⚠️',
        title: 'Soil Management Needed',
        detail: `Typically prefers ${crop.soilTypes.join(', ')}. Requires special soil conditioning or organic manuring in ${farmerSoil} soil.`,
      });
    }

    // 3. Irrigation / Water Evaluation
    if (isRainfed) {
      if (crop.minWaterNeed === 'high') {
        // High water crop in rainfed land is strongly discouraged
        suitabilityScore -= 50;
        reasons.push({
          type: 'water_warning',
          icon: '🚫',
          title: 'High Water Risk',
          detail: `Requires heavy irrigation; not advisable under rainfed conditions without assured supplementary water.`,
        });
      } else if (crop.minWaterNeed === 'low') {
        suitabilityScore += 25;
        reasons.push({
          type: 'water',
          icon: '💧',
          title: 'Low Water Requirement',
          detail: `Drought-hardy crop with low water requirement; ideal for rainfed conditions with conserved moisture.`,
        });
      } else {
        // Moderate water need
        suitabilityScore += 5;
        reasons.push({
          type: 'water_caution',
          icon: '💧',
          title: 'Moderate Water Need',
          detail: `Can be cultivated under rainfed conditions if monsoon rains or soil moisture retention are sufficient.`,
        });
      }
    } else {
      // Farmer has irrigation (Tube well, Canal, Drip, Sprinkler)
      suitabilityScore += 25;
      reasons.push({
        type: 'water',
        icon: '💧',
        title: 'Irrigation Assured',
        detail: `Water requirement (${crop.waterNeedLevel}) is well supported by your ${farmerIrrigation} system.`,
      });
    }

    // 4. Regional / State Adaptability
    const isStateMatch = crop.suitableStates.some(
      (st) => st.toLowerCase() === farmerState.toLowerCase()
    );
    if (isStateMatch) {
      suitabilityScore += 10;
      reasons.push({
        type: 'region',
        icon: '📍',
        title: 'Regional Adaptability',
        detail: `Established agro-climatic crop in ${farmerState} with local seed varieties and market infrastructure.`,
      });
    }

    // 5. Crop Rotation Bonus
    const currentCropNames = currentCrops.map((c) => c.toLowerCase());
    const isAfterCereal = currentCropNames.some((c) => c.includes('wheat') || c.includes('paddy') || c.includes('rice'));
    const isLegume = crop.category.toLowerCase().includes('pulse') || crop.category.toLowerCase().includes('legume');

    if (isAfterCereal && isLegume) {
      suitabilityScore += 15;
      reasons.push({
        type: 'rotation',
        icon: '🔄',
        title: 'Crop Rotation Benefit',
        detail: `Nitrogen-fixing pulse crop: Helps restore soil fertility, reduces fertilizer cost, and breaks weed/pest cycles.`,
      });
    }

    // Determine Suitability Tier
    if (isSeasonMatch && isSoilMatch && (!isRainfed || crop.minWaterNeed !== 'high') && suitabilityScore >= 75) {
      suitabilityLevel = 'Highly Recommended';
    } else if (isSeasonMatch && suitabilityScore >= 45) {
      suitabilityLevel = 'Recommended';
    } else {
      suitabilityLevel = 'Conditionally Suitable';
    }

    // 6. Nationwide 3-Step Nearest-Mandi Price Lookup
    // Priority 1: Nearest District Mandi latest modal price
    // Priority 2: State Median Modal Price
    // Priority 3: Government MSP / National Reference Rate
    const farmerDistrict = (profile.district || '').trim();
    const commRegex = buildCommodityRegex(crop.name);
    const stateRegex = farmerState ? new RegExp(`^${escapeRegex(farmerState)}$`, 'i') : null;
    const districtRegex = farmerDistrict ? new RegExp(`^${escapeRegex(farmerDistrict)}$`, 'i') : null;

    let marketData = {
      isAvailable: false,
      priceSourceLevel: crop.mspSupported ? 'GOVT_MSP' : 'NATIONAL_REF',
      locationLabel: crop.mspSupported ? 'Govt. MSP Reference' : 'National Reference Rate',
      modalPrice: crop.mspSupported && crop.mspRate ? crop.mspRate : crop.nationalReferenceRate || null,
      perKgPrice: null,
      minPrice: null,
      maxPrice: null,
      market: null,
      state: farmerState || null,
      district: farmerDistrict || null,
      arrivalDate: null,
      priceUnit: '₹/Quintal',
      dataSource: crop.mspSupported ? 'Govt. of India MSP' : 'National Reference',
      note: 'Reference rate',
    };

    try {
      let matchedDoc = null;

      // Step 1: Nearest District Mandi
      if (stateRegex && districtRegex) {
        matchedDoc = await MandiPrice.findOne({
          commodity: commRegex,
          state: stateRegex,
          district: districtRegex,
        })
          .sort({ arrivalDate: -1, modalPrice: -1 })
          .lean();
      }

      if (matchedDoc && typeof matchedDoc.modalPrice === 'number') {
        marketData = {
          isAvailable: true,
          priceSourceLevel: 'DISTRICT_MANDI',
          locationLabel: `${matchedDoc.market} APMC`,
          modalPrice: matchedDoc.modalPrice,
          perKgPrice: Number((matchedDoc.modalPrice / 100).toFixed(2)),
          minPrice: matchedDoc.minPrice,
          maxPrice: matchedDoc.maxPrice,
          market: matchedDoc.market,
          district: matchedDoc.district,
          state: matchedDoc.state,
          arrivalDate: matchedDoc.arrivalDate ? matchedDoc.arrivalDate.toISOString().split('T')[0] : null,
          priceUnit: matchedDoc.priceUnit || '₹/Quintal',
          dataSource: matchedDoc.dataSource || 'AGMARKNET / data.gov.in',
          note: `Nearest District Mandi: ${matchedDoc.market} (${matchedDoc.district}, ${matchedDoc.state})`,
        };
      } else if (stateRegex) {
        // Step 2: State Median Modal Price
        const stateDocs = await MandiPrice.find({
          commodity: commRegex,
          state: stateRegex,
        })
          .sort({ arrivalDate: -1 })
          .limit(30)
          .lean();

        const stateMedian = computeMedian(stateDocs.map((d) => d.modalPrice));
        if (stateMedian !== null) {
          const latestStateDoc = stateDocs[0];
          marketData = {
            isAvailable: true,
            priceSourceLevel: 'STATE_MEDIAN',
            locationLabel: `${farmerState} State Avg`,
            modalPrice: stateMedian,
            perKgPrice: Number((stateMedian / 100).toFixed(2)),
            minPrice: latestStateDoc?.minPrice ?? null,
            maxPrice: latestStateDoc?.maxPrice ?? null,
            market: `${farmerState} State Median`,
            district: farmerDistrict || latestStateDoc?.district || null,
            state: farmerState,
            arrivalDate: latestStateDoc?.arrivalDate ? latestStateDoc.arrivalDate.toISOString().split('T')[0] : null,
            priceUnit: '₹/Quintal',
            dataSource: 'AGMARKNET State Median',
            note: `State Median across ${stateDocs.length} recent ${farmerState} arrivals`,
          };
        }
      }

      // Step 3: Government MSP / National Reference Rate fallback
      if (!marketData.isAvailable && marketData.modalPrice) {
        marketData.isAvailable = true;
        marketData.perKgPrice = Number((marketData.modalPrice / 100).toFixed(2));
      }
    } catch (err) {
      console.warn(`Could not load mandi rate for ${crop.name}:`, err);
      if (marketData.modalPrice) {
        marketData.isAvailable = true;
        marketData.perKgPrice = Number((marketData.modalPrice / 100).toFixed(2));
      }
    }

    // 7. Estimated Earnings using farmer's saved Farm Size (Acres)
    const effectiveAcres = toAcres(profile.farmArea, profile.farmAreaUnit);
    const yieldPerAcre = crop.expectedYieldPerAcre || 10;
    const ratePerQuintal = marketData.modalPrice || crop.mspRate || crop.nationalReferenceRate || 0;
    const estimatedAmount = Math.round(yieldPerAcre * effectiveAcres * ratePerQuintal);

    const estimatedEarnings = {
      amount: estimatedAmount,
      formatted: formatIndianEarnings(estimatedAmount),
      yieldPerAcre,
      effectiveAcres: Number(effectiveAcres.toFixed(1)),
      farmArea: profile.farmArea || 1,
      farmAreaUnit: profile.farmAreaUnit || 'acre',
    };

    return {
      ...crop,
      suitabilityScore,
      suitabilityLevel,
      isSeasonMatch,
      reasons,
      marketData,
      estimatedEarnings,
    };
  })
);

  // Assign honest, differentiated ranking badges after sorting
  const assignRankingBadges = (list) => {
    let bestChoiceAssigned = false;
    return list.map((crop) => {
      let badgeType = 'SUITABLE';
      let badgeLabel = 'Suitable for Your Farm';

      if (!bestChoiceAssigned && crop.mspSupported && crop.suitabilityScore >= 65) {
        bestChoiceAssigned = true;
        badgeType = 'BEST_CHOICE';
        badgeLabel = '#1 Best Choice (Low Risk)';
      } else if (!crop.mspSupported) {
        badgeType = 'HIGH_PROFIT_VOLATILE';
        badgeLabel = 'High Profit / Price Volatile';
      } else if (crop.minWaterNeed === 'low' || crop.category.toLowerCase().includes('pulse')) {
        badgeType = 'LOW_WATER_ENRICHER';
        badgeLabel = 'Low Water / Soil Enricher';
      } else if (crop.mspSupported) {
        badgeType = 'MSP_STABLE';
        badgeLabel = 'MSP Supported / Stable';
      }

      return {
        ...crop,
        rankingBadge: {
          type: badgeType,
          label: badgeLabel,
        },
      };
    });
  };

  // Partition into Primary (Season Match) and Other Seasons
  const sortedRecommendations = evaluatedCrops
    .filter((c) => c.isSeasonMatch && c.suitabilityScore > 0)
    .sort((a, b) => {
      // Prioritize suitability score, with slight stability preference for MSP crops
      const scoreDiff = b.suitabilityScore - a.suitabilityScore;
      if (scoreDiff !== 0) return scoreDiff;
      return (b.mspSupported ? 1 : 0) - (a.mspSupported ? 1 : 0);
    });

  const sortedOtherSeason = evaluatedCrops
    .filter((c) => !c.isSeasonMatch)
    .sort((a, b) => b.suitabilityScore - a.suitabilityScore);

  const recommendations = assignRankingBadges(sortedRecommendations);
  const otherSeasonCrops = assignRankingBadges(sortedOtherSeason);

  return {
    profileComplete: true,
    farmSummary: {
      state: profile.state,
      district: profile.district,
      village: profile.village,
      soilType: profile.soilType,
      irrigationSource: profile.irrigationSource,
      farmingSeason: profile.farmingSeason,
      farmArea: profile.farmArea,
      farmAreaUnit: profile.farmAreaUnit || 'acre',
      currentCrops: profile.currentCrops || [],
    },
    recommendations,
    otherSeasonCrops,
    totalSuggested: recommendations.length,
    disclaimer:
      'Agronomic crop recommendations are based on ICAR and state agricultural university criteria regarding soil texture, water requirements, and seasonal suitability. They do not constitute a financial guarantee of harvest yield or future mandi prices.',
  };
}

/**
 * Helper to fetch crop suggestions for a user by user ID
 */
async function _getCropSuggestionsForUser(userId) {
  await connectDB();
  const profile = await FarmProfile.findOne({ user: userId }).lean();
  return generateCropSuggestions(profile);
}

export const getCropSuggestionsForUser = createCachedQuery(
  _getCropSuggestionsForUser,
  ['crop-suggestions'],
  {
    revalidate: 300,
    tags: ['crop-suggestions'],
    shouldCache: (res) => Boolean(res?.profileComplete),
  }
);

