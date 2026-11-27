/**
 * Approximate latitude/longitude coordinates for Indian states & major agricultural districts/markets.
 * Used for plotting visual hub-and-spoke mandi connection maps (no paid geocoding API required).
 */

export const STATE_CENTER_COORDS = {
  punjab: [31.1471, 75.3412],
  haryana: [29.0588, 76.0856],
  'uttar pradesh': [26.8467, 80.9462],
  maharashtra: [19.7515, 75.7139],
  'madhya pradesh': [22.9734, 78.6569],
  rajasthan: [27.0238, 74.2179],
  gujarat: [22.2587, 71.1924],
  bihar: [25.0961, 85.3131],
  'west bengal': [22.9868, 87.855],
  karnataka: [15.3173, 75.7139],
  'tamil nadu': [11.1271, 78.6569],
  telangana: [18.1124, 79.0193],
  'andhra pradesh': [15.9129, 79.74],
  odisha: [20.9517, 85.0985],
  chhattisgarh: [21.2787, 81.8661],
  jharkhand: [23.6102, 85.2799],
  uttarakhand: [30.0668, 79.0193],
  'himachal pradesh': [31.1048, 77.1734],
  assam: [26.2006, 92.9376],
};

export const DISTRICT_COORDS = {
  // Punjab & Mandi Towns
  ludhiana: [30.901, 75.8573],
  khanna: [30.7071, 76.217],
  jagraon: [30.7885, 75.4737],
  doraha: [30.7995, 76.0235],
  samrala: [30.8364, 76.1917],
  raikot: [30.6524, 75.5964],
  machhiwara: [30.9163, 76.1963],
  sahnewal: [30.8409, 75.9736],
  mullanpur: [30.8473, 75.6681],
  jalandhar: [31.326, 75.5762],
  'lohian khas': [31.1167, 75.1833],
  nakodar: [31.1256, 75.4737],
  phillaur: [31.0289, 75.7867],
  phagwara: [31.224, 75.7708],
  amritsar: [31.634, 74.8723],
  rayya: [31.5597, 75.2636],
  patiala: [30.3398, 76.3869],
  nabha: [30.3766, 76.1536],
  rajpura: [30.484, 76.594],
  samana: [30.1592, 76.1918],
  bathinda: [30.211, 74.9455],
  sangrur: [30.2458, 75.8421],
  sunam: [30.1281, 75.7995],
  dhuri: [30.3694, 75.8648],
  moga: [30.823, 75.1743],
  firozpur: [30.9257, 74.6131],
  fazilka: [30.4036, 74.028],
  abohar: [30.1469, 74.1995],
  hoshiarpur: [31.5143, 75.9115],
  gurdaspur: [32.0419, 75.4053],
  kapurthala: [31.3723, 75.3821],
  muktsar: [30.4762, 74.5122],
  malout: [30.1931, 74.4991],
  gidderbaha: [30.2016, 74.6512],
  faridkot: [30.6774, 74.7539],
  barnala: [30.3819, 75.5468],
  mansa: [29.9995, 75.3937],
  rupnagar: [30.9664, 76.5331],
  kharar: [30.7465, 76.6467],
  mohali: [30.7046, 76.7179],
  derabassi: [30.5877, 76.8427],
  sirhind: [30.6435, 76.385],
  fatehgarh: [30.6435, 76.385],
  tarn: [31.4519, 74.9277],

  // Haryana
  karnal: [29.6857, 76.9905],
  hisar: [29.1492, 75.7217],
  sirsa: [29.5321, 75.0318],
  ambala: [30.3782, 76.7767],
  kurukshetra: [29.9695, 76.8783],
  rohtak: [28.8955, 76.6066],
  sonipat: [28.9931, 77.0151],
  panipat: [29.3909, 76.9635],
  kaithal: [29.8015, 76.3998],
  jind: [29.3211, 76.3143],
  bhiwani: [28.7975, 76.1322],
  fatehabad: [29.5153, 75.4559],
  gurugram: [28.4595, 77.0266],

  // Uttar Pradesh
  lucknow: [26.8467, 80.9462],
  kanpur: [26.4499, 80.3319],
  agra: [27.1767, 78.0081],
  varanasi: [25.3176, 82.9739],
  meerut: [28.9845, 77.7064],
  bareilly: [28.367, 79.4304],
  aligarh: [27.8974, 78.088],
  moradabad: [28.8386, 78.7733],
  saharanpur: [29.9675, 77.5451],
  muzaffarnagar: [29.4727, 77.7085],
  mathura: [27.4924, 77.6737],
  gorakhpur: [26.7606, 83.3732],
  prayagraj: [25.4358, 81.8463],
  jhansi: [25.4484, 78.5685],
  hapur: [28.7306, 77.7759],
  bulandshahr: [28.407, 77.8498],

  // Maharashtra
  nashik: [19.9975, 73.7898],
  pune: [18.5204, 73.8567],
  nagpur: [21.1458, 79.0882],
  aurangabad: [19.8762, 75.3433],
  solapur: [17.6599, 75.9064],
  ahmednagar: [19.0948, 74.748],
  jalgaon: [21.0077, 75.5626],
  kolhapur: [16.705, 74.2433],
  satara: [17.6805, 74.0183],
  sangli: [16.8524, 74.5815],
  akola: [20.7002, 77.0082],
  amravati: [20.932, 77.7523],
  latur: [18.4088, 76.5604],
  lasalgaon: [20.145, 74.239],

  // Madhya Pradesh
  indore: [22.7196, 75.8577],
  bhopal: [23.2599, 77.4126],
  ujjain: [23.1765, 75.7885],
  jabalpur: [23.1815, 79.9864],
  gwalior: [26.2183, 78.1828],
  sagar: [23.8388, 78.7378],
  dewas: [22.9676, 76.0534],
  vidisha: [23.5251, 77.8081],
  sehore: [23.2032, 77.0844],
  ratlam: [23.3315, 75.0367],
  mandsaur: [24.0768, 75.0693],
  neemuch: [24.4764, 74.8726],

  // Rajasthan
  jaipur: [26.9124, 75.7873],
  kota: [25.2138, 75.8648],
  jodhpur: [26.2389, 73.0243],
  bikaner: [28.0229, 73.3119],
  alwar: [27.553, 76.6346],
  sriganganagar: [29.9038, 73.8772],
  hanumangarh: [29.5815, 74.3294],
  bharatpur: [27.2152, 77.503],
  udaipur: [24.5854, 73.7125],
  ajmer: [26.4499, 74.6399],
  sikari: [27.6094, 75.1399],

  // Gujarat
  rajkot: [22.3039, 70.8022],
  ahmedabad: [23.0225, 72.5714],
  surat: [21.1702, 72.8311],
  vadodara: [22.3072, 73.1812],
  unjha: [23.8037, 72.3905],
  gondal: [21.9612, 70.7988],
  junagadh: [21.5222, 70.4579],
  mehsana: [23.588, 72.3693],
  amreli: [21.6015, 71.2204],

  // Bihar & West Bengal & Karnataka & Others
  patna: [25.5941, 85.1376],
  gaya: [24.7914, 85.0002],
  muzaffarpur: [26.1209, 85.3647],
  bhagalpur: [25.2425, 86.9842],
  purnia: [25.7771, 87.4753],
  kolkata: [22.5726, 88.3639],
  bardhaman: [23.2324, 87.8615],
  hooghly: [22.9089, 88.3967],
  bengaluru: [12.9716, 77.5946],
  hubli: [15.3647, 75.124],
  mysuru: [12.2958, 76.6394],
  belagavi: [15.8497, 74.4977],
  hyderabad: [17.385, 78.4867],
  warangal: [17.9689, 79.5941],
  chennai: [13.0827, 80.2707],
  coimbatore: [11.0168, 76.9558],
  madurai: [9.9252, 78.1198],
};

function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

/**
 * Resolves approximate [lat, lng] for a district/market/state with small deterministic offset
 * for distinct markets within the same district so map pins don't stack on top of each other.
 */
export function resolveCoordinates({ state = '', district = '', market = '' }) {
  const cleanDistrict = (district || '').trim().toLowerCase();
  const cleanMarket = (market || '').trim().toLowerCase();
  const cleanState = (state || '').trim().toLowerCase();

  let base = null;

  // Check market name first (e.g. Khanna, Lasalgaon, Unjha)
  for (const key of Object.keys(DISTRICT_COORDS)) {
    if (cleanMarket.includes(key)) {
      base = DISTRICT_COORDS[key];
      break;
    }
  }

  // Check district name
  if (!base) {
    for (const key of Object.keys(DISTRICT_COORDS)) {
      if (cleanDistrict.includes(key)) {
        base = DISTRICT_COORDS[key];
        break;
      }
    }
  }

  // Fallback to state center
  if (!base) {
    base = STATE_CENTER_COORDS[cleanState] || [28.6139, 77.209];
  }

  if (!market) {
    return { lat: base[0], lng: base[1] };
  }

  // Small deterministic offset (~3-12 km) if market differs from district center
  const h = hashString(`${cleanDistrict}:${cleanMarket}`);
  const angle = (h % 360) * (Math.PI / 180);
  const radius = cleanMarket && !cleanMarket.includes(cleanDistrict) ? 0.06 + (h % 5) * 0.015 : 0.02;

  return {
    lat: Number((base[0] + Math.sin(angle) * radius).toFixed(4)),
    lng: Number((base[1] + Math.cos(angle) * radius).toFixed(4)),
  };
}

/**
 * Haversine straight-line distance in km, multiplied by 1.25 for approximate road distance.
 */
export function estimateRoadDistanceKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const straightKm = R * c;
  return Math.max(3, Math.round(straightKm * 1.25));
}
