/**
 * KrishiMitra Agronomic Crop Farming Calendar Data
 * Standardized across Indian agro-climatic zones (ICAR guidelines)
 * Covers Kharif (June-Nov), Rabi (Nov-April), and Zaid (March-June)
 */

export const SEASON_INFO = [
  {
    id: 'kharif',
    name: 'Kharif',
    period: 'June – November',
    labelEn: 'Kharif = June–November',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    color: '#15803d',
  },
  {
    id: 'rabi',
    name: 'Rabi',
    period: 'November – April',
    labelEn: 'Rabi = November–April',
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-300',
    color: '#0369a1',
  },
  {
    id: 'zaid',
    name: 'Zaid',
    period: 'March – June',
    labelEn: 'Zaid = March–June',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-300',
    color: '#b45309',
  },
];

export const AGRONOMIC_TIPS = [
  'Apply Urea in 3 splits — not all at once — for 20% better nitrogen use efficiency in wheat & paddy.',
  'Always perform seed treatment with Trichoderma or Thiram before sowing to prevent root rot and wilt.',
  'Deep summer ploughing in May-June exposes soil pests and weed seeds to scorching sunlight, reducing pest incidence naturally.',
  'For Rabi wheat, Crown Root Initiation (CRI) at 20-25 days after sowing is the most critical irrigation stage.',
  'Adopt pheromone traps at 4-5 per acre for early monitoring and mass trapping of pod borers and armyworms.',
  'Avoid evening foliar sprays during humid weather to discourage fungal and powdery mildew growth.',
];

export const CALENDAR_MONTHS = [
  {
    id: 1,
    name: 'January',
    monthIndex: 0, // Jan = 0 in JS Date
    seasonId: 'rabi',
    subSeason: 'Rabi Peak',
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-200',
    operations: 'Wheat irrigation and tiller care; Potato earthing and blight watch',
    sowing: 'Late rabi vegetables in mild zones',
    irrigation: 'Avoid long moisture gaps in wheat/mustard',
    nutrient: 'Top-dress based on crop stage',
    pestWatch: 'Rust, aphid, and leaf spot watch',
    harvest: 'Cauliflower, spinach, carrot, radish harvest window',
    regionalNote: 'Odisha/AP coastal vegetable belts active',
    relevantCrops: ['Wheat', 'Potato', 'Mustard', 'Cauliflower', 'Carrot', 'Radish', 'Spinach'],
  },
  {
    id: 2,
    name: 'February',
    monthIndex: 1,
    seasonId: 'rabi',
    subSeason: 'Rabi Harvest Prep',
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-200',
    operations: 'Wheat flag-leaf stage monitoring; Summer nursery planning for tomato/chilli',
    sowing: 'Nursery for summer vegetables',
    irrigation: 'Light, stage-based irrigation for pulses',
    nutrient: 'Nitrogen top-dress for ratoon sugarcane where needed',
    pestWatch: 'Mango hopper and mustard aphid alerts',
    harvest: 'Early rabi vegetables and fodder cuts',
    regionalNote: 'Transition planning for Zaid begins',
    relevantCrops: ['Wheat', 'Pulses', 'Sugarcane', 'Mustard', 'Tomato', 'Chilli', 'Mango'],
  },
  {
    id: 3,
    name: 'March',
    monthIndex: 2,
    seasonId: 'zaid',
    subSeason: 'Zaid Start',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
    operations: 'Land prep for turmeric/ginger; Kharif input booking',
    sowing: 'Cucumber, bitter gourd, summer okra',
    irrigation: 'Frequent light irrigation in rising heat',
    nutrient: 'Compost + basal nutrients before sowing',
    pestWatch: 'Mite/thrips watch in vegetables',
    harvest: 'Wheat harvest starts in many belts',
    regionalNote: 'Coastal AP paddy nursery planning starts',
    relevantCrops: ['Wheat', 'Cucumber', 'Bitter Gourd', 'Okra', 'Turmeric', 'Ginger', 'Paddy'],
  },
  {
    id: 4,
    name: 'April',
    monthIndex: 3,
    seasonId: 'zaid',
    subSeason: 'Zaid Active',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
    operations: 'Mulching and drip checks; Heat-protection in nurseries',
    sowing: 'Turmeric, ginger, summer vegetables',
    irrigation: 'Morning/evening irrigation preferred',
    nutrient: 'Micronutrient spray for heat-stressed crops',
    pestWatch: 'Sucking pest watch in chilli and vegetables',
    harvest: 'Mango, watermelon market movement',
    regionalNote: 'Odisha upland paddy nursery preparation',
    relevantCrops: ['Turmeric', 'Ginger', 'Chilli', 'Mango', 'Watermelon', 'Paddy', 'Vegetables'],
  },
  {
    id: 5,
    name: 'May',
    monthIndex: 4,
    seasonId: 'zaid',
    subSeason: 'Pre-Kharif',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
    operations: 'Deep ploughing and bund repair; Seed treatment preparations',
    sowing: 'Main paddy nursery in Odisha; Groundnut in AP dry belts',
    irrigation: 'Conserve water, avoid noon irrigation',
    nutrient: 'FYM incorporation before monsoon',
    pestWatch: 'Termite and nursery pest monitoring',
    harvest: 'Summer vegetables, mango peak season',
    regionalNote: 'Odisha + Andhra pre-monsoon readiness month',
    relevantCrops: ['Paddy', 'Groundnut', 'Mango', 'Cotton', 'Summer Vegetables'],
  },
  {
    id: 6,
    name: 'June',
    monthIndex: 5,
    seasonId: 'kharif',
    subSeason: 'Kharif Start',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    operations: 'Main field puddling and transplant setup; Rainwater drainage channels check',
    sowing: 'Paddy, maize, soybean, cotton',
    irrigation: 'Use rainfall windows; prevent water stagnation',
    nutrient: 'Basal dose at sowing/transplanting',
    pestWatch: 'Early stem borer and leaf folder watch',
    harvest: 'Early short-duration vegetables',
    regionalNote: 'Kharif onset across most Indian states',
    relevantCrops: ['Paddy', 'Maize', 'Soybean', 'Cotton', 'Pulses'],
  },
  {
    id: 7,
    name: 'July',
    monthIndex: 6,
    seasonId: 'kharif',
    subSeason: 'Kharif Peak',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    operations: 'Weeding and gap filling; Top-dress nitrogen at tillering',
    sowing: 'Late kharif pulses/millets in suitable areas',
    irrigation: 'Drain excess rainwater quickly',
    nutrient: 'Split N application for paddy/maize',
    pestWatch: 'Blast, FAW, and bollworm scouting',
    harvest: 'Nursery outputs and short greens',
    regionalNote: 'Humid Odisha/AP belts need disease vigilance',
    relevantCrops: ['Paddy', 'Maize', 'Millets', 'Pulses', 'Cotton'],
  },
  {
    id: 8,
    name: 'August',
    monthIndex: 7,
    seasonId: 'kharif',
    subSeason: 'Kharif Management',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    operations: 'Earthing-up in maize/ginger; Canopy aeration and sanitation',
    sowing: 'Contingency crops in delayed rain pockets',
    irrigation: 'Critical moisture at flowering/panicle stages',
    nutrient: 'Foliar nutrition where deficiency appears',
    pestWatch: 'Neck blast, pod borer, sucking pest alerts',
    harvest: 'Early maize/vegetable harvest begins',
    regionalNote: 'Flood and humidity management month',
    relevantCrops: ['Maize', 'Ginger', 'Paddy', 'Soybean', 'Vegetables'],
  },
  {
    id: 9,
    name: 'September',
    monthIndex: 8,
    seasonId: 'kharif',
    subSeason: 'Kharif Harvest',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    operations: 'Harvest prep and storage cleaning; Threshing floor readiness',
    sowing: 'Rabi nursery planning in progressive zones',
    irrigation: 'Reduce irrigation before harvest maturity',
    nutrient: 'Stop heavy fertilization near maturity',
    pestWatch: 'Storage pest awareness before stocking',
    harvest: 'Early paddy, soybean, maize harvest',
    regionalNote: 'Transition toward rabi land readiness',
    relevantCrops: ['Paddy', 'Soybean', 'Maize', 'Vegetables', 'Pulses'],
  },
  {
    id: 10,
    name: 'October',
    monthIndex: 9,
    seasonId: 'rabi',
    subSeason: 'Rabi Begin',
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-200',
    operations: 'Land prep after kharif harvest; Seed treatment and sowing line planning',
    sowing: 'Wheat, mustard, potato, onion nursery',
    irrigation: 'Pre-sowing irrigation where soil is dry',
    nutrient: 'Basal nutrients and organic matter incorporation',
    pestWatch: 'Cutworm and nursery damping-off watch',
    harvest: 'Late kharif crops and paddy lots',
    regionalNote: 'Odisha/AP rabi pulses planning starts',
    relevantCrops: ['Wheat', 'Mustard', 'Potato', 'Onion', 'Paddy', 'Pulses'],
  },
  {
    id: 11,
    name: 'November',
    monthIndex: 10,
    seasonId: 'rabi',
    subSeason: 'Rabi Active',
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-200',
    operations: 'CRI-stage monitoring setup for wheat; Rabi crop stand establishment',
    sowing: 'Late wheat and pulses in suitable zones',
    irrigation: 'Timely first critical irrigation',
    nutrient: 'Stage-wise N split planning',
    pestWatch: 'Aphid/leaf disease surveillance',
    harvest: 'Ginger/turmeric harvest in many belts',
    regionalNote: 'Andhra chilli season active management',
    relevantCrops: ['Wheat', 'Pulses', 'Ginger', 'Turmeric', 'Chilli', 'Mustard'],
  },
  {
    id: 12,
    name: 'December',
    monthIndex: 11,
    seasonId: 'rabi',
    subSeason: 'Rabi Growth',
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-200',
    operations: 'Frost/cold injury observation in sensitive crops; Field sanitation and residue planning',
    sowing: 'Limited late sowing in warm pockets',
    irrigation: 'Avoid over-irrigation in cool weather',
    nutrient: 'Need-based top dressing only',
    pestWatch: 'Rust, mildew, and aphid watch',
    harvest: 'Rabi vegetables and late paddy in coastal belts',
    regionalNote: 'Focus on cold protection and frost watch',
    relevantCrops: ['Wheat', 'Mustard', 'Vegetables', 'Paddy', 'Potato'],
  },
];

/**
 * Crop-specific monthly task generator (returns 3-4 clear, actionable items per crop/month)
 * Task types: 'sowing' (🌱), 'water' (💧), 'fertilizer' (🧪), 'pest' (🐛), 'harvest' (🌾)
 */
const CROP_STAGE_MAP = {
  wheat: {
    9: [ // Oct
      { type: 'sowing', title: 'Seedbed & Sowing', detail: 'Prepare fine seedbed and treat seed with Trichoderma/Thiram before late-Oct sowing.' },
      { type: 'water', title: 'Pre-Sowing Irrigation', detail: 'Ensure adequate soil moisture (palewa) before sowing for uniform germination.' },
      { type: 'fertilizer', title: 'Basal Fertilizer', detail: 'Apply recommended Phosphorus (DAP) and Potash at sowing time.' },
    ],
    10: [ // Nov
      { type: 'sowing', title: 'Timely Wheat Sowing', detail: 'Complete main-season sowing by mid-November for maximum grain yield.' },
      { type: 'water', title: 'First CRI Irrigation', detail: 'Give critical first irrigation at 20–25 days after sowing (Crown Root Initiation).' },
      { type: 'fertilizer', title: 'First Urea Split', detail: 'Top-dress first split of Urea just after the first irrigation.' },
      { type: 'pest', title: 'Weed & Termite Check', detail: 'Watch for early broadleaf weeds and termite patches in light soils.' },
    ],
    11: [ // Dec
      { type: 'water', title: 'Light Winter Irrigation', detail: 'Irrigate at 40–45 days stage; avoid waterlogging during cold spells.' },
      { type: 'fertilizer', title: 'Second Urea Split', detail: 'Apply remaining Nitrogen top-dressing before tillering finishes.' },
      { type: 'pest', title: 'Yellow Rust & Aphid Watch', detail: 'Inspect lower leaves for yellow rust stripes and early aphid colonies.' },
    ],
    0: [ // Jan
      { type: 'water', title: 'Jointing Stage Water', detail: 'Maintain steady moisture at late tillering / jointing stage.' },
      { type: 'pest', title: 'Rust & Aphid Surveillance', detail: 'Check field borders weekly for yellow rust; spray only if threshold reached.' },
      { type: 'fertilizer', title: 'Zinc / Micronutrient Check', detail: 'Correct any pale yellowing with foliar Zinc Sulphate if needed.' },
    ],
    1: [ // Feb
      { type: 'water', title: 'Flowering & Milk Stage', detail: 'Do not skip irrigation during ear emergence and grain filling.' },
      { type: 'pest', title: 'Aphid & Karnal Bunt Watch', detail: 'Monitor ear heads for aphids as temperatures warm up.' },
      { type: 'sowing', title: 'Lodging Prevention', detail: 'Avoid irrigation on windy days to prevent tall wheat from lodging.' },
    ],
    2: [ // Mar
      { type: 'water', title: 'Final Grain-Fill Water', detail: 'Give last light irrigation at dough stage; stop 15 days before harvest.' },
      { type: 'harvest', title: 'Harvest Preparation', detail: 'Check grain moisture and arrange combine/threshing labor.' },
      { type: 'sowing', title: 'Summer Crop Planning', detail: 'Plan summer moong or green manuring immediately after wheat.' },
    ],
    3: [ // Apr
      { type: 'harvest', title: 'Wheat Harvesting', detail: 'Harvest when grains are hard and straw turns golden; store below 12% moisture.' },
      { type: 'sowing', title: 'Residue Management', detail: 'Incorporate straw or use Happy Seeder instead of burning residue.' },
      { type: 'water', title: 'Summer Moong Prep', detail: 'Pre-irrigate harvested plots if sowing short-duration summer pulses.' },
    ],
  },
  paddy: {
    4: [ // May
      { type: 'sowing', title: 'Nursery Preparation', detail: 'Prepare raised nursery beds in the second half of May; treat seed before soaking.' },
      { type: 'fertilizer', title: 'FYM & Green Manure', detail: 'Incorporate Dhaincha/farmyard manure into main paddy fields.' },
      { type: 'water', title: 'Nursery Moisture', detail: 'Keep nursery beds moist with light morning/evening watering.' },
    ],
    5: [ // Jun
      { type: 'sowing', title: 'Transplanting / DSR', detail: 'Transplant 25–30 day old seedlings or sow Direct Seeded Rice (DSR).' },
      { type: 'water', title: 'Stand Establishment', detail: 'Keep shallow 2–3 cm water for the first 2 weeks after transplanting.' },
      { type: 'fertilizer', title: 'Basal Dose & Zinc', detail: 'Apply basal Phosphorus and Zinc Sulphate to prevent Khaira disease.' },
      { type: 'pest', title: 'Weed Control', detail: 'Apply recommended pre-emergence herbicide within 3 days of transplanting.' },
    ],
    6: [ // Jul
      { type: 'water', title: 'Alternate Wetting & Drying', detail: 'Irrigate 2 days after ponded water disappears to save groundwater.' },
      { type: 'fertilizer', title: 'Tillering Urea Split', detail: 'Apply second Nitrogen split at active tillering (21–25 DAT).' },
      { type: 'pest', title: 'Leaf Folder & Stem Borer', detail: 'Monitor leaves for white streaks and deadhearts.' },
    ],
    7: [ // Aug
      { type: 'water', title: 'Panicle Initiation Water', detail: 'Ensure no moisture stress during booting and panicle initiation.' },
      { type: 'fertilizer', title: 'Final Nitrogen Split', detail: 'Apply final Urea split at 42–45 DAT based on Leaf Color Chart.' },
      { type: 'pest', title: 'Sheath Blight & BPH Watch', detail: 'Part plants near the base to check for Brown Planthopper (BPH).' },
    ],
    8: [ // Sep
      { type: 'water', title: 'Grain Filling & Drain', detail: 'Stop irrigation 10–15 days before expected harvest for uniform ripening.' },
      { type: 'pest', title: 'Neck Blast & False Smut', detail: 'Check panicles for fungal spots during humid mornings.' },
      { type: 'harvest', title: 'Early Paddy Harvest', detail: 'Harvest early-maturing varieties once 80% of grains turn golden.' },
    ],
    9: [ // Oct
      { type: 'harvest', title: 'Main Paddy Harvest', detail: 'Harvest at 20–22% grain moisture and dry properly before mandi sale.' },
      { type: 'sowing', title: 'In-Situ Straw Management', detail: 'Use Super SMS / Rotavator / Happy Seeder to prepare for Rabi Wheat.' },
      { type: 'water', title: 'Mandi Moisture Check', detail: 'Keep harvested paddy dry (under 17% moisture) to avoid mandi deductions.' },
    ],
  },
  mustard: {
    9: [ // Oct
      { type: 'sowing', title: 'Optimal Mustard Sowing', detail: 'Sow in lines (30 cm apart) during October for best branching.' },
      { type: 'fertilizer', title: 'Basal Sulphur & NPK', detail: 'Apply Sulphur (gypsum/SSP) along with DAP for higher oil content.' },
      { type: 'water', title: 'Pre-Sowing Moisture', detail: 'Ensure moist seedbed; avoid waterlogging at germination.' },
    ],
    10: [ // Nov
      { type: 'sowing', title: 'Thinning & Weeding', detail: 'Thin plants to 10–15 cm spacing at 15–20 days after sowing.' },
      { type: 'water', title: 'First Irrigation (30 DAS)', detail: 'Give light irrigation 3–4 weeks after sowing if winter rains fail.' },
      { type: 'pest', title: 'Painted Bug & Sawfly', detail: 'Check young seedlings for chewed leaves and painted bugs.' },
    ],
    11: [ // Dec
      { type: 'water', title: 'Flowering Stage Care', detail: 'Light irrigation at flowering; protect from frost with smoke/light water.' },
      { type: 'fertilizer', title: 'Top-Dress Nitrogen', detail: 'Apply remaining Urea after first irrigation.' },
      { type: 'pest', title: 'White Rust & Aphid Watch', detail: 'Monitor flower buds for mustard aphid colonies.' },
    ],
    0: [ // Jan
      { type: 'pest', title: 'Aphid Control', detail: 'Inspect top shoots; spray only if >20 aphids per plant on 10% plants.' },
      { type: 'water', title: 'Pod Formation Water', detail: 'Give one light irrigation at pod-filling if soil is dry.' },
      { type: 'sowing', title: 'Frost Protection', detail: 'Irrigate lightly if severe frost warning is issued.' },
    ],
    1: [ // Feb
      { type: 'harvest', title: 'Maturity Watch', detail: 'Stop irrigation; wait for 75–80% pods to turn yellow.' },
      { type: 'pest', title: 'Alternaria Blight Check', detail: 'Keep watch for dark spots on pods during late winter rains.' },
      { type: 'harvest', title: 'Early Harvest Prep', detail: 'Prepare threshing sheets to minimize shattering losses.' },
    ],
    2: [ // Mar
      { type: 'harvest', title: 'Mustard Harvesting', detail: 'Harvest early morning when pods are slightly damp to avoid shattering.' },
      { type: 'sowing', title: 'Dry & Clean Seed', detail: 'Sun-dry harvested seed to 8% moisture before selling or storing.' },
    ],
  },
  potato: {
    9: [ // Oct
      { type: 'sowing', title: 'Tuber Planting', detail: 'Plant healthy, treated seed tubers on ridges in well-aerated loamy soil.' },
      { type: 'fertilizer', title: 'Basal FYM & Potash', detail: 'Apply well-rotted FYM, Nitrogen, Phosphorus, and Potash at planting.' },
      { type: 'water', title: 'Light Ridge Irrigation', detail: 'Keep ridges moist without flooding over the ridge tops.' },
    ],
    10: [ // Nov
      { type: 'sowing', title: 'Earthing-Up & Weeding', detail: 'Earth up soil around plants at 25–30 days to cover developing tubers.' },
      { type: 'water', title: 'Regular Light Watering', detail: 'Irrigate every 7–10 days in furrows (half-ridge height).' },
      { type: 'fertilizer', title: 'Top-Dress Urea', detail: 'Apply second Nitrogen split at earthing-up.' },
      { type: 'pest', title: 'Early Blight & Aphid Watch', detail: 'Check leaves for concentric brown spots.' },
    ],
    11: [ // Dec
      { type: 'pest', title: 'Late Blight Vigilance', detail: 'Watch closely during foggy/cloudy days; apply preventive fungicide if needed.' },
      { type: 'water', title: 'Frost Protection Water', detail: 'Give light irrigation during frost nights to protect foliage.' },
      { type: 'sowing', title: 'Tuber Bulking Care', detail: 'Ensure exposed tubers are covered with soil to prevent greening.' },
    ],
    0: [ // Jan
      { type: 'pest', title: 'Late Blight & Virus Check', detail: 'Rogue out virus-affected plants if growing for seed.' },
      { type: 'water', title: 'Stop Water Before Digging', detail: 'Stop irrigation 10–12 days before harvest for firmer tuber skin.' },
      { type: 'harvest', title: 'Early Potato Digging', detail: 'Start harvesting short-duration varieties once haulms yellow.' },
    ],
    1: [ // Feb
      { type: 'harvest', title: 'Main Potato Harvest', detail: 'Cut haulms 10 days prior, then dig tubers in dry weather and cure in shade.' },
      { type: 'sowing', title: 'Grade & Store', detail: 'Sort damaged tubers separately before cold storage or mandi dispatch.' },
    ],
  },
  gram: {
    9: [ // Oct
      { type: 'sowing', title: 'Gram Sowing', detail: 'Treat seed with Rhizobium culture and sow in mid-to-late October.' },
      { type: 'fertilizer', title: 'Starter Phosphorus', detail: 'Apply basal DAP/SSP; avoid excess Nitrogen.' },
      { type: 'water', title: 'Conserved Moisture', detail: 'Sow on conserved moisture; avoid heavy pre-sowing flooding.' },
    ],
    10: [ // Nov
      { type: 'sowing', title: 'Nipping (Khuntai)', detail: 'Pinch top tender shoots at 30–35 DAS to encourage side branching.' },
      { type: 'pest', title: 'Wilt & Cutworm Watch', detail: 'Check seedlings for wilting or cut stems near soil line.' },
      { type: 'water', title: 'Hold Irrigation', detail: 'Avoid early irrigation unless soil is severely cracked and dry.' },
    ],
    11: [ // Dec
      { type: 'water', title: 'Pre-Flowering Water', detail: 'Give one protective light irrigation at pre-flowering if no rain.' },
      { type: 'pest', title: 'Pod Borer Traps', detail: 'Install 4–5 pheromone traps per acre for early Helicoverpa monitoring.' },
    ],
    0: [ // Jan
      { type: 'pest', title: 'Pod Borer & Ascochyta', detail: 'Monitor flowers and young pods for green caterpillars.' },
      { type: 'water', title: 'Pod Development', detail: 'Avoid irrigation during full bloom; light water only at pod filling if dry.' },
    ],
    1: [ // Feb
      { type: 'harvest', title: 'Maturity Check', detail: 'Watch for pods turning straw-colored; stop all irrigation.' },
      { type: 'pest', title: 'Final Pod Protection', detail: 'Protect ripening pods from late pod borer attack.' },
    ],
    2: [ // Mar
      { type: 'harvest', title: 'Gram Harvesting', detail: 'Harvest when leaves drop and pods rattle; thresh and dry safely.' },
    ],
  },
  cotton: {
    3: [ // Apr
      { type: 'sowing', title: 'Field Prep & Sowing', detail: 'Deep plough and sow Bt-cotton hybrids after pre-sowing irrigation.' },
      { type: 'water', title: 'Pre-Sowing Palewa', detail: 'Ensure deep soil moisture at sowing for strong taproot growth.' },
      { type: 'fertilizer', title: 'Basal Nutrients', detail: 'Apply recommended Phosphorus and Potash at sowing.' },
    ],
    4: [ // May
      { type: 'sowing', title: 'Complete Cotton Sowing', detail: 'Finish sowing by mid-May to escape late bollworm pressure.' },
      { type: 'water', title: 'First Irrigation (30–35 DAS)', detail: 'Delay first irrigation 4–5 weeks so roots grow deep.' },
      { type: 'pest', title: 'Thrips & Whitefly Watch', detail: 'Inspect young leaves for curling and early sucking pests.' },
    ],
    5: [ // Jun
      { type: 'fertilizer', title: 'First Urea Split', detail: 'Apply Nitrogen at thinning/square formation stage.' },
      { type: 'water', title: 'Square Formation Water', detail: 'Irrigate at 2–3 week intervals depending on summer heat.' },
      { type: 'pest', title: 'Whitefly & Jassid Check', detail: 'Use yellow sticky traps and avoid unnecessary early sprays.' },
    ],
    6: [ // Jul
      { type: 'water', title: 'Drain Excess Rainwater', detail: 'Ensure fields do not stagnate during monsoon showers.' },
      { type: 'fertilizer', title: 'Flowering Nutrition', detail: 'Apply second Urea split + foliar Potash if squares drop.' },
      { type: 'pest', title: 'Pink Bollworm Traps', detail: 'Monitor pheromone traps weekly for pink bollworm moths.' },
    ],
    7: [ // Aug
      { type: 'water', title: 'Boll Setting Moisture', detail: 'Prevent moisture stress during peak flowering and boll setting.' },
      { type: 'pest', title: 'Rosette Flower Check', detail: 'Inspect flowers for pink bollworm larvae and whitefly nymphs.' },
    ],
    8: [ // Sep
      { type: 'water', title: 'Final Irrigation', detail: 'Give final irrigation when ~30% bolls open; avoid late watering.' },
      { type: 'harvest', title: 'First Picking Prep', detail: 'Pick clean, dry open bolls separately from stained cotton.' },
    ],
    9: [ // Oct
      { type: 'harvest', title: 'Cotton Picking', detail: 'Pick dry bolls in morning/afternoon; store in clean dry sheets.' },
      { type: 'sowing', title: 'Rabi Prep', detail: 'Clear stalks after final picking to prepare for Rabi Wheat.' },
    ],
  },
};

const SEASON_DEFAULT_CROPS = {
  rabi: ['Wheat', 'Mustard', 'Potato', 'Gram'],
  kharif: ['Paddy', 'Cotton', 'Maize', 'Soybean'],
  zaid: ['Maize', 'Tomato', 'Onion', 'Paddy'],
};

/**
 * Returns structured action items for a given crop & monthIndex (0-11).
 * Falls back cleanly to CALENDAR_MONTHS general operations if a crop has no specific entry for that month.
 */
export function getCropMonthlyPlan(cropName, monthIndex) {
  const cleanName = (cropName || '').trim();
  const key = cleanName.toLowerCase();
  const monthMeta = CALENDAR_MONTHS[monthIndex] || CALENDAR_MONTHS[0];

  const cropSpecific = CROP_STAGE_MAP[key]?.[monthIndex];
  if (cropSpecific && cropSpecific.length > 0) {
    return {
      crop: cleanName,
      isPrimaryMonth: true,
      tasks: cropSpecific,
    };
  }

  // Fallback for crops active in this month's relevantCrops or general seasonal care
  const isRelevantInMonth = monthMeta.relevantCrops.some(
    (c) => c.toLowerCase() === key || key.includes(c.toLowerCase())
  );

  if (!isRelevantInMonth) {
    return {
      crop: cleanName,
      isPrimaryMonth: false,
      tasks: [],
    };
  }

  return {
    crop: cleanName,
    isPrimaryMonth: true,
    tasks: [
      { type: 'sowing', title: 'Field & Crop Care', detail: monthMeta.sowing },
      { type: 'water', title: 'Irrigation Guidance', detail: monthMeta.irrigation },
      { type: 'fertilizer', title: 'Nutrient Management', detail: monthMeta.nutrient },
      { type: 'pest', title: 'Pest & Disease Watch', detail: monthMeta.pestWatch },
    ],
  };
}

/**
 * Returns dot indicators ('sowing' | 'water' | 'harvest') for a given month across a list of crops.
 */
export function getMonthActivityDots(crops = [], monthIndex) {
  const dotTypes = new Set();
  for (const crop of crops) {
    const plan = getCropMonthlyPlan(crop, monthIndex);
    for (const task of plan.tasks) {
      if (task.type === 'sowing' || task.type === 'water' || task.type === 'harvest') {
        dotTypes.add(task.type);
      }
    }
  }
  return Array.from(dotTypes);
}

export function getSeasonalFallbackCrops(seasonId) {
  return SEASON_DEFAULT_CROPS[seasonId] || SEASON_DEFAULT_CROPS.rabi;
}

const CROP_LIFECYCLES = {
  wheat: [
    { short: 'Oct', label: 'Sowing', months: [9], color: 'bg-emerald-500' },
    { short: 'Nov–Jan', label: 'Growth & Water', months: [10, 11, 0], color: 'bg-sky-500' },
    { short: 'Feb–Mar', label: 'Grain Fill', months: [1, 2], color: 'bg-indigo-500' },
    { short: 'Apr', label: 'Harvest', months: [3], color: 'bg-amber-500' },
  ],
  mustard: [
    { short: 'Oct', label: 'Sowing', months: [9], color: 'bg-emerald-500' },
    { short: 'Nov–Dec', label: 'Growth & Water', months: [10, 11], color: 'bg-sky-500' },
    { short: 'Jan–Feb', label: 'Pod Fill', months: [0, 1], color: 'bg-indigo-500' },
    { short: 'Mar', label: 'Harvest', months: [2], color: 'bg-amber-500' },
  ],
  potato: [
    { short: 'Oct', label: 'Planting', months: [9], color: 'bg-emerald-500' },
    { short: 'Nov', label: 'Earthing & Water', months: [10], color: 'bg-sky-500' },
    { short: 'Dec–Jan', label: 'Tuber Bulking', months: [11, 0], color: 'bg-indigo-500' },
    { short: 'Feb', label: 'Harvest', months: [1], color: 'bg-amber-500' },
  ],
  gram: [
    { short: 'Oct', label: 'Sowing', months: [9], color: 'bg-emerald-500' },
    { short: 'Nov–Dec', label: 'Branching', months: [10, 11], color: 'bg-sky-500' },
    { short: 'Jan–Feb', label: 'Pod Fill', months: [0, 1], color: 'bg-indigo-500' },
    { short: 'Mar', label: 'Harvest', months: [2], color: 'bg-amber-500' },
  ],
  paddy: [
    { short: 'May–Jun', label: 'Nursery & Sow', months: [4, 5], color: 'bg-emerald-500' },
    { short: 'Jul–Aug', label: 'Tillering & Water', months: [6, 7], color: 'bg-sky-500' },
    { short: 'Sep', label: 'Panicle / Grain', months: [8], color: 'bg-indigo-500' },
    { short: 'Oct', label: 'Harvest', months: [9], color: 'bg-amber-500' },
  ],
  cotton: [
    { short: 'Apr–May', label: 'Sowing', months: [3, 4], color: 'bg-emerald-500' },
    { short: 'Jun–Jul', label: 'Vegetative', months: [5, 6], color: 'bg-sky-500' },
    { short: 'Aug–Sep', label: 'Boll Setting', months: [7, 8], color: 'bg-indigo-500' },
    { short: 'Oct', label: 'Picking', months: [9], color: 'bg-amber-500' },
  ],
};

/**
 * Returns a 4-stage horizontal lifecycle bar and active stage index for a crop in monthIndex (0-11).
 */
export function getCropLifecycleStages(cropName, monthIndex) {
  const key = (cropName || '').trim().toLowerCase();
  const stages = CROP_LIFECYCLES[key] || [
    { short: 'Start', label: 'Sowing', months: [5, 9, 2], color: 'bg-emerald-500' },
    { short: 'Mid', label: 'Growth & Water', months: [6, 7, 10, 11, 3], color: 'bg-sky-500' },
    { short: 'Late', label: 'Flowering / Fill', months: [8, 0, 1, 4], color: 'bg-indigo-500' },
    { short: 'End', label: 'Harvest', months: [9, 2, 3, 5], color: 'bg-amber-500' },
  ];

  const activeStageIndex = stages.findIndex((s) => s.months.includes(monthIndex));
  return {
    stages,
    activeStageIndex: activeStageIndex >= 0 ? activeStageIndex : 1,
  };
}


