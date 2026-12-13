import type { GuidePlant } from '../src/types.ts';

export const PLANT_KNOWLEDGE_BASE: GuidePlant[] = [
  // INDOOR PLANTS
  {
    id: 'monstera-deliciosa',
    commonName: 'Monstera Deliciosa',
    teluguName: 'మాన్‌స్టెరా మొక్క (స్విస్ చీజ్ ప్లాంట్)',
    scientificName: 'Monstera deliciosa',
    category: 'Indoor',
    description: 'Iconic tropical climbing foliage plant prized for its naturally split glossy green leaves and adaptability to bright indoor spaces.',
    descriptionTe: 'అందమైన చీలికలు ఉన్న పెద్ద ఆకులతో ఇంటి లోపల సులభంగా పెరిగే ఉష్ణమండల అలంకార మొక్క.',
    watering: 'Water thoroughly when the top 2–3 inches of soil feel dry (typically every 7–10 days indoors). Ensure pot drains freely.',
    wateringFrequencyDays: 8,
    sunlight: 'Bright, indirect indoor light. Avoid harsh direct afternoon sun that scorches foliage.',
    soilType: 'Chunky, airy aroid mix (potting soil, coco peat, perlite, and orchid bark) with pH 5.5–7.0.',
    fertilizer: 'Balanced diluted organic liquid seaweed or vermicompost tea once a month during active spring–monsoon growth.',
    fertilizerStages: {
      seedling: 'Avoid strong fertilizer; use light coco-peat + 15% vermicompost base.',
      vegetative: 'Monthly diluted organic seaweed extract or light vermicompost top-dressing.',
      floweringFruiting: 'Indoor specimens rarely fruit; maintain gentle balanced feeding in warm months only.'
    },
    temperature: '18°C – 30°C with moderate to high humidity (50–70%).',
    commonDiseases: ['Root rot from waterlogged soil', 'Yellowing lower leaves from overwatering', 'Brown crispy tips from low humidity or underwatering', 'Spider mites and mealybugs'],
    maintenanceTips: ['Wipe leaves gently with a damp soft cloth every 2 weeks to clear dust.', 'Provide a moss pole or coir totem for aerial root support.', 'Rotate pot quarterly for balanced growth.'],
    organicRemedies: ['Wipe pests off with diluted mild neem oil spray (2–3 ml cold-pressed neem oil + a few drops mild soap per liter water) in the evening.', 'Repot into fresh airy soil if roots smell sour or look mushy.']
  },
  {
    id: 'snake-plant',
    commonName: 'Snake Plant',
    teluguName: 'స్నేక్ ప్లాంట్ (పాము మొక్క)',
    scientificName: 'Dracaena trifasciata',
    category: 'Indoor',
    description: 'Resilient architectural succulent with upright variegated sword-like leaves that thrives on minimal maintenance and tolerates low light.',
    descriptionTe: 'తక్కువ నీరు మరియు తక్కువ వెలుతురులో కూడా బలంగా పెరిగే ఇండోర్ మొక్క.',
    watering: 'Allow soil to dry out completely between waterings—usually every 14–21 days. Never pour water into the leaf rosette.',
    wateringFrequencyDays: 16,
    sunlight: 'Tolerates low light to bright indirect light; fastest growth in bright filtered daylight.',
    soilType: 'Fast-draining cactus or succulent mix with coarse sand or perlite.',
    fertilizer: 'Light application of compost tea or diluted organic liquid feed once every 6–8 weeks during spring and summer.',
    fertilizerStages: {
      seedling: 'No added fertilizer needed for newly rooted offsets.',
      vegetative: 'Minimal feeding; excess nitrogen causes floppy, weak leaves.',
      floweringFruiting: 'Rarely flowers indoors; maintain lean feeding.'
    },
    temperature: '15°C – 32°C. Protect from cold drafts below 10°C.',
    commonDiseases: ['Basal crown rot from overwatering', 'Soft yellowing leaves', 'Fungal brown leaf spots in humid stagnant air'],
    maintenanceTips: ['Use terracotta pots to speed up soil drying.', 'Wipe dust off upright blades gently.', 'Divide overcrowded clumps in spring.'],
    organicRemedies: ['If rot starts, unpot, trim mushy roots with sanitized shears, dust cuts with cinnamon powder, and repot in dry porous mix.']
  },
  {
    id: 'peace-lily',
    commonName: 'Peace Lily',
    teluguName: 'పీస్ లిల్లీ (శాంతి లిల్లీ)',
    scientificName: 'Spathiphyllum wallisii',
    category: 'Indoor',
    description: 'Graceful indoor foliage plant featuring dark emerald leaves and elegant white hooded spathes that bloom reliably in medium light.',
    descriptionTe: 'ముదురు ఆకుపచ్చ ఆకులు మరియు తెల్లని పువ్వులతో ఇంటి వాతావరణాన్ని అందంగా ఉంచే ఇండోర్ మొక్క.',
    watering: 'Keep soil evenly lightly moist but never soggy—typically every 5–7 days. Leaves droop noticeably as an early thirst cue.',
    wateringFrequencyDays: 6,
    sunlight: 'Medium to bright indirect light. Direct sunlight bleaches and burns leaves.',
    soilType: 'Rich, moisture-retentive yet well-draining organic potting mix with coco peat and compost.',
    fertilizer: 'Gentle organic vermicompost top-dressing every 6 weeks during warm months.',
    fertilizerStages: {
      seedling: 'Rich compost-amended potting soil; no extra liquid feed.',
      vegetative: 'Light balanced organic liquid feed monthly.',
      floweringFruiting: 'Small dose of potassium-rich banana peel tea or bone meal supports spathe blooming.'
    },
    temperature: '18°C – 28°C. Enjoys elevated indoor humidity.',
    commonDiseases: ['Brown leaf tips from tap-water salts or dry air', 'Yellow leaves from overwatering or age', 'Root rot in poorly drained pots'],
    maintenanceTips: ['Use filtered or rested water overnight to minimize fluoride tip burn.', 'Trim spent green or brown flower stalks at the base.'],
    organicRemedies: ['Flush pot occasionally with clean water to remove salt buildup.', 'Mist ambient air or place pot on a pebble humidity tray.']
  },

  // OUTDOOR PLANTS
  {
    id: 'hibiscus',
    commonName: 'Hibiscus (Shoe Flower)',
    teluguName: 'మందారం (Mandaram)',
    scientificName: 'Hibiscus rosa-sinensis',
    category: 'Outdoor',
    description: 'Vibrant tropical evergreen shrub producing large trumpet-shaped blooms almost year-round in sunny gardens and balconies.',
    descriptionTe: 'ఏడాది పొడవునా అందమైన పెద్ద పువ్వులు పూసే ప్రముఖ తోట మొక్క.',
    watering: 'Water deeply every 1–2 days in hot summer and every 3 days in cooler weather; soil should stay lightly moist.',
    wateringFrequencyDays: 2,
    sunlight: 'Full sun (5–6+ hours daily) for abundant flowering.',
    soilType: 'Fertile, well-draining loamy soil rich in aged cow dung manure or vermicompost (pH 6.0–6.8).',
    fertilizer: 'Feed every 2–3 weeks with potassium-rich organic inputs such as compost, banana peel compost, or seaweed extract.',
    fertilizerStages: {
      seedling: 'Mix 30% compost into garden soil; encourage strong root establishment.',
      vegetative: 'Monthly vermicompost + neem cake powder in topsoil.',
      floweringFruiting: 'Potassium- and micronutrient-rich compost tea every 15–20 days; avoid excess phosphorus.'
    },
    temperature: '18°C – 36°C.',
    commonDiseases: ['Mealybugs and aphids clustering on buds', 'Bud drop from heat stress or irregular watering', 'Chlorosis (yellow leaves with green veins) from iron/magnesium deficiency'],
    maintenanceTips: ['Prune lightly after monsoon or winter to encourage bushy new flowering stems.', 'Mulch root zone to keep roots cool during peak summer.'],
    organicRemedies: ['Dislodge mealybugs with a steady water spray followed by diluted neem oil + mild soap spray at dusk.', 'Add neem cake to soil to deter soil pests naturally.']
  },
  {
    id: 'bougainvillea',
    commonName: 'Bougainvillea',
    teluguName: 'కాగితపు పూల మొక్క (బోగన్‌విల్లియా)',
    scientificName: 'Bougainvillea glabra',
    category: 'Outdoor',
    description: 'Drought-tolerant woody ornamental vine celebrated for cascades of papery magenta, orange, or white bracts in full sun.',
    descriptionTe: 'ఎండలో విరబూసే రంగురంగుల కాగితపు పూల తీగ మొక్క.',
    watering: 'Water moderately every 4–5 days; slight drying between waterings encourages heavy blooming rather than excess leaves.',
    wateringFrequencyDays: 4,
    sunlight: 'Full direct sunlight (6+ hours minimum). Shade reduces flowering drastically.',
    soilType: 'Well-drained sandy loam; dislikes waterlogged clay.',
    fertilizer: 'Sparing organic compost every 2 months; avoid high-nitrogen fertilizers that produce foliage without blooms.',
    fertilizerStages: {
      seedling: 'Moderate compost at planting; avoid disturbing delicate roots.',
      vegetative: 'Light compost once per season.',
      floweringFruiting: 'Wood ash (very light pinch) or bone meal + vermicompost before bloom flush.'
    },
    temperature: '20°C – 42°C.',
    commonDiseases: ['Leaf spot fungus during prolonged wet weather', 'Lack of blooms from overwatering or shade', 'Aphids on tender shoots'],
    maintenanceTips: ['Prune right after a flowering flush ends to trigger fresh flowering spurs.', 'Wear gloves when pruning due to sharp thorns.'],
    organicRemedies: ['Reduce watering frequency if stems grow long and green with no flowers.']
  },

  // FLOWERING PLANTS
  {
    id: 'rose',
    commonName: 'Garden Rose',
    teluguName: 'గులాబీ (Gulabi)',
    scientificName: 'Rosa indica',
    category: 'Flowering',
    description: 'Classic fragrant flowering shrub requiring full sun, rich aerated soil, and attentive airflow to stay disease-free.',
    descriptionTe: 'సువాసనగల పువ్వులతో అందరికీ ఇష్టమైన గులాబీ మొక్క.',
    watering: 'Water deeply at the root zone every 2–3 days. Avoid wetting foliage in the evening to prevent fungal spots.',
    wateringFrequencyDays: 2,
    sunlight: 'Full morning and midday sunlight (5–6 hours daily).',
    soilType: 'Rich, slightly acidic loamy soil (pH 6.0–6.5) with good drainage and organic compost.',
    fertilizer: 'Regular monthly organic feeding with aged compost, vermicompost, and occasional banana peel or bone meal.',
    fertilizerStages: {
      seedling: 'Gentle compost blend; let roots settle before feeding.',
      vegetative: 'Well-rotted compost + neem cake monthly.',
      floweringFruiting: 'Potassium- and phosphorus-supporting organic inputs like compost + rock phosphate/bone meal.'
    },
    temperature: '15°C – 32°C.',
    commonDiseases: ['Black spot fungal lesions on leaves', 'Powdery mildew white coating', 'Thrips causing curled distorted buds', 'Aphids on young shoots'],
    maintenanceTips: ['Deadhead faded blooms above a 5-leaflet node.', 'Remove fallen diseased leaves from soil surface immediately.', 'Prune lightly in cool autumn/winter.'],
    organicRemedies: ['Ensure good spacing and sunlight; water soil directly, never overhead.', 'Apply diluted neem oil spray preventively every 10–14 days in the evening.']
  },
  {
    id: 'jasmine',
    commonName: 'Arabian Jasmine',
    teluguName: 'మల్లెపూలు (Mallepuvu / Mogra)',
    scientificName: 'Jasminum sambac',
    category: 'Flowering',
    description: 'Beloved South Indian fragrant flowering shrub blooming abundantly in warm spring and summer evenings.',
    descriptionTe: 'మధురమైన సువాసనగల తెల్లని మల్లెపూలు పూసే ప్రసిద్ధ మొక్క.',
    watering: 'Keep evenly moist during active blooming (every 2 days in summer), tapering slightly during winter rest.',
    wateringFrequencyDays: 2,
    sunlight: 'Full sun to bright morning sun (5–6 hours daily).',
    soilType: 'Fertile, well-draining sandy loam enriched with organic matter.',
    fertilizer: 'Feed every 3–4 weeks from late winter through summer with vermicompost, cow dung manure, and liquid compost tea.',
    fertilizerStages: {
      seedling: 'Light organic potting mix with river sand and compost.',
      vegetative: 'Monthly vermicompost + handful of neem cake.',
      floweringFruiting: 'Organic potash sources (banana peel fertilizer, wood ash sparingly) during bud formation.'
    },
    temperature: '20°C – 38°C.',
    commonDiseases: ['Budworm borers making holes in buds', 'Leaf webber caterpillars', 'Iron deficiency yellowing in alkaline soils'],
    maintenanceTips: ['Hard-prune in late winter to stimulate vigorous spring flowering shoots.', 'Pinch spent flower clusters regularly.'],
    organicRemedies: ['Handpick webbed leaves and apply evening neem oil spray to deter budworms.', 'Mulch with composted leaf mold to gently lower soil pH.']
  },

  // MEDICINAL PLANTS
  {
    id: 'holy-basil-tulsi',
    commonName: 'Holy Basil (Tulsi)',
    teluguName: 'తులసి (Tulasi)',
    scientificName: 'Ocimum tenuiflorum',
    category: 'Medicinal',
    description: 'Revered aromatic medicinal herb grown across Indian homes for its fragrant foliage, herbal value, and pollinator-friendly blooms.',
    descriptionTe: 'ఔషధ గుణాలు మరియు పవిత్రత కలిగిన సువాసనభరిత తులసి మొక్క.',
    watering: 'Water every 1–2 days in warm weather when the top inch of soil feels dry. Never let roots sit in stagnant water.',
    wateringFrequencyDays: 2,
    sunlight: '4–6 hours of bright morning sunlight; light afternoon shade helps in extreme 40°C+ summer heat.',
    soilType: 'Well-draining fertile loamy soil with coco peat/sand and aged compost (pH 6.0–7.5).',
    fertilizer: 'Gentle organic feeding only—vermicompost or aged cow dung manure every 4–6 weeks. Avoid synthetic chemicals on culinary/medicinal leaves.',
    fertilizerStages: {
      seedling: 'Fine compost-rich seed starter; keep moist gently.',
      vegetative: 'Monthly handful of vermicompost worked lightly into top soil.',
      floweringFruiting: 'Pinch flower spikes (manjari) early to keep the plant bushy and extend its lifespan.'
    },
    temperature: '18°C – 38°C. Sensitive to cold frost.',
    commonDiseases: ['Black aphids on tender tips', 'Powdery mildew in damp shade', 'Root rot from daily overwatering in clay soil', 'Leaf drying in harsh cold winds'],
    maintenanceTips: ['Pinch off flower heads (manjari) regularly so energy stays in lush leaves.', 'Ensure pot has unobstructed drainage holes.', 'Wash leaves gently with plain water if dusty.'],
    organicRemedies: ['Spray mild soapy water or diluted neem oil for aphids, then rinse leaves well before any household use.', 'Move to bright breezy sun if white powder appears on leaves.']
  },
  {
    id: 'aloe-vera',
    commonName: 'Aloe Vera',
    teluguName: 'కలబంద (Kalabanda)',
    scientificName: 'Aloe barbadensis miller',
    category: 'Medicinal',
    description: 'Hardy rosette succulent filled with soothing translucent leaf gel, ideal for sunny balconies and low-water gardens.',
    descriptionTe: 'చర్మ సంరక్షణ మరియు ఔషధ అవసరాలకు ఉపయోగపడే తక్కువ నీటితో పెరిగే మొక్క.',
    watering: 'Water deeply only after soil dries completely—about once every 10–14 days. Excess water causes mushy rot.',
    wateringFrequencyDays: 12,
    sunlight: 'Bright indirect sunlight to 3–4 hours of gentle morning sun. Harsh midday glare can turn leaves reddish-brown.',
    soilType: 'Gritty cactus/succulent mix (50% garden soil, 35% coarse sand/perlite, 15% compost).',
    fertilizer: 'Very light vermicompost once every 3–4 months during warm seasons.',
    fertilizerStages: {
      seedling: 'Separate pups once they have their own roots; let cut callous 24h before potting.',
      vegetative: 'Minimal feeding; focus on porous soil and good light.',
      floweringFruiting: 'Mature sun-grown plants occasionally send up tall yellow/orange flower stalks.'
    },
    temperature: '15°C – 38°C.',
    commonDiseases: ['Root and stem rot from overwatering', 'Brown sunken spots (fungal anthracnose)', 'Flat curled leaves from underwatering'],
    maintenanceTips: ['Use wide, shallow terracotta pots with generous drainage.', 'Harvest outermost mature leaves cleanly at the base.'],
    organicRemedies: ['Stop watering immediately if base softens; repot healthy offsets in dry sandy soil.']
  },
  {
    id: 'neem',
    commonName: 'Neem Tree (Sapling)',
    teluguName: 'వేప (Vepa)',
    scientificName: 'Azadirachta indica',
    category: 'Medicinal',
    description: 'Drought-hardy evergreen medicinal tree valued across India for natural pest control, shade, and air purification.',
    descriptionTe: 'సహజ క్రిమిసంహారక మరియు ఔషధ గుణాలు గల వేప మొక్క.',
    watering: 'Water young saplings every 3–4 days until established; mature trees are highly drought-tolerant.',
    wateringFrequencyDays: 4,
    sunlight: 'Full direct sunlight.',
    soilType: 'Tolerates most well-drained soils including sandy and rocky loam; dislikes standing water.',
    fertilizer: 'Organic compost or farmyard manure twice a year around the drip line.',
    fertilizerStages: {
      seedling: 'Light compost mixed into planting pit.',
      vegetative: 'Seasonal organic mulch and compost.',
      floweringFruiting: 'Minimal intervention required once established.'
    },
    temperature: '18°C – 45°C.',
    commonDiseases: ['Scale insects on young saplings', 'Root rot only in waterlogged clay'],
    maintenanceTips: ['Stake young saplings against strong monsoon winds.', 'Avoid overwatering potted neem seedlings.'],
    organicRemedies: ['Prune heavily infested twigs and encourage beneficial garden predators.']
  },

  // VEGETABLE PLANTS
  {
    id: 'tomato',
    commonName: 'Tomato',
    teluguName: 'టమాటా (Tamata)',
    scientificName: 'Solanum lycopersicum',
    category: 'Vegetable',
    description: 'Popular fruiting kitchen-garden vegetable that rewards consistent watering, full sun, and nutrient-rich soil with abundant harvests.',
    descriptionTe: 'ఇంటి పెరట్లో మరియు కుండీలలో సులభంగా పెంచదగిన పోషకమైన కూరగాయ మొక్క.',
    watering: 'Water deeply and consistently at the soil base every 1–2 days (keep soil evenly moist, never swinging from bone-dry to flooded).',
    wateringFrequencyDays: 2,
    sunlight: 'Full sunlight (6–8 hours daily).',
    soilType: 'Deep, fertile, well-draining loamy soil rich in compost and calcium (pH 6.0–6.8).',
    fertilizer: 'Balanced compost at planting, shifting to potassium- and calcium-rich organic feeding once flowers appear.',
    fertilizerStages: {
      seedling: 'Fine compost-rich starter mix; gentle moisture.',
      vegetative: 'Vermicompost + neem cake every 2 weeks for sturdy stems.',
      floweringFruiting: 'Add compost + crushed eggshell/calcium-rich organic amendment + potassium-rich liquid kelp/banana peel tea to support fruit set and prevent blossom-end rot.'
    },
    temperature: '18°C – 32°C. Extreme heat above 36°C can cause flower drop.',
    commonDiseases: ['Early blight (dark concentric rings on lower leaves)', 'Blossom-end rot (dark sunken fruit bottoms from irregular watering/calcium uptake)', 'Leaf curl virus spread by whiteflies', 'Aphids and fruit borers'],
    maintenanceTips: ['Stake or cage plants early to keep foliage off wet soil.', 'Prune lowest leaves touching soil for airflow.', 'Mulch soil surface to stabilize moisture.'],
    organicRemedies: ['Remove badly spotted lower leaves immediately and dispose away from compost.', 'Control whiteflies early using yellow sticky traps and evening diluted neem oil spray.']
  },
  {
    id: 'green-chili',
    commonName: 'Chili Pepper (Mirchi)',
    teluguName: 'మిరప (Mirapa)',
    scientificName: 'Capsicum annuum',
    category: 'Vegetable',
    description: 'Heat-loving culinary crop central to Telugu cuisine, thriving in sunny pots or raised beds with steady warmth.',
    descriptionTe: 'తెలుగు వంటలలో ప్రధానమైన, ఎండలో బాగా పెరిగే మిరప మొక్క.',
    watering: 'Water every 2 days when top inch of soil dries; avoid waterlogging which triggers root wilt and flower drop.',
    wateringFrequencyDays: 2,
    sunlight: 'Full direct sunlight (6+ hours daily).',
    soilType: 'Well-draining, light loamy soil amended with compost and sand (pH 6.0–7.0).',
    fertilizer: 'Vermicompost every 2–3 weeks; sour buttermilk diluted 1:10 is a traditional mild organic foliar tonic during fruiting.',
    fertilizerStages: {
      seedling: 'Light sterile coco-peat + vermicompost mix.',
      vegetative: 'Balanced vermicompost + neem cake.',
      floweringFruiting: 'Potassium- and micronutrient-rich organic compost tea; avoid heavy nitrogen during flowering.'
    },
    temperature: '20°C – 35°C.',
    commonDiseases: ['Chili leaf curl (thrips/mites or viral transmission)', 'Anthracnose fruit spots in humid weather', 'Aphids and whiteflies'],
    maintenanceTips: ['Pinch first few early flower buds on tiny saplings to build a larger canopy.', 'Harvest pods regularly to stimulate continuous fruiting.'],
    organicRemedies: ['Inspect leaf undersides weekly for tiny mites or thrips; spray diluted neem oil in the evening.', 'Keep plants spaced for dry airflow.']
  },
  {
    id: 'curry-leaf',
    commonName: 'Curry Leaf Plant',
    teluguName: 'కరివేపాకు (Karivepaku)',
    scientificName: 'Murraya koenigii',
    category: 'Vegetable',
    description: 'Essential aromatic South Indian culinary shrub valued for fragrant compound leaves used fresh in daily cooking.',
    descriptionTe: 'ప్రతి తెలుగు ఇంట్లో ఉండే సువాసనభరిత కరివేపాకు మొక్క.',
    watering: 'Water every 2–3 days in summer and every 5–6 days in winter; prefers slightly dry intervals over soggy roots.',
    wateringFrequencyDays: 3,
    sunlight: 'Full sun (5–6 hours) for thick aromatic foliage.',
    soilType: 'Well-draining sandy loam enriched with organic compost (pH 6.0–7.0).',
    fertilizer: 'Monthly vermicompost + occasional diluted sour buttermilk (1:10 with water) poured at the soil base to support iron uptake and leafy growth.',
    fertilizerStages: {
      seedling: 'Protect young seedlings from harsh noon sun; light compost.',
      vegetative: 'Nitrogen-friendly organic compost + diluted buttermilk monthly.',
      floweringFruiting: 'Pinch flower buds if you want lush foliage instead of seeds.'
    },
    temperature: '20°C – 38°C. Dormant in cold winters.',
    commonDiseases: ['Citrus psyllids and scale insects', 'Iron chlorosis yellowing on new leaves', 'Sooty mold following sap-sucking pests'],
    maintenanceTips: ['Harvest entire leaf stems rather than stripping single leaflets.', 'Prune growing tips in spring to promote multi-branching.'],
    organicRemedies: ['Wash away scale or psyllids with mild soap + neem spray; rinse leaves thoroughly before culinary use.']
  },

  // FRUIT PLANTS
  {
    id: 'mango',
    commonName: 'Mango',
    teluguName: 'మామిడి (Mamidi)',
    scientificName: 'Mangifera indica',
    category: 'Fruit',
    description: 'Beloved tropical fruit tree adaptable to homestead yards and dwarf grafted patio containers in warm climates.',
    descriptionTe: 'రుచికరమైన పండ్లను ఇచ్చే ప్రసిద్ధ ఉష్ణమండల మామిడి చెట్టు.',
    watering: 'Water young saplings every 3–4 days; mature trees need deep watering during fruit development and drier conditions just before flowering.',
    wateringFrequencyDays: 4,
    sunlight: 'Full unobstructed sunlight (6–8+ hours).',
    soilType: 'Deep, well-drained alluvial or loamy soil (pH 5.5–7.5).',
    fertilizer: 'Well-decomposed farmyard manure/compost twice yearly (post-harvest and pre-monsoon) around the canopy drip line.',
    fertilizerStages: {
      seedling: 'Compost-enriched planting pit with good drainage.',
      vegetative: 'Balanced organic manure before monsoon flush.',
      floweringFruiting: 'Potassium-rich organic compost during fruit set; avoid heavy nitrogen right before flowering.'
    },
    temperature: '22°C – 42°C.',
    commonDiseases: ['Powdery mildew on flower panicles', 'Anthracnose dark spots on leaves and fruit', 'Mango hoppers during flowering'],
    maintenanceTips: ['Keep canopy open via light post-harvest pruning for sunlight penetration.', 'Avoid overhead watering during flowering.'],
    organicRemedies: ['Collect and destroy fallen diseased fruit/leaves.', 'Consult local horticulture extension officers if flower panicle blight spreads rapidly.']
  },
  {
    id: 'guava',
    commonName: 'Guava',
    teluguName: 'జామ (Jama)',
    scientificName: 'Psidium guajava',
    category: 'Fruit',
    description: 'Hardy, fast-fruiting tropical tree that grows reliably in home gardens and large drums with crisp vitamin-rich fruits.',
    descriptionTe: 'ఇంటి తోటల్లో సులభంగా పెరిగి మంచి ఫలసాయం ఇచ్చే జామ చెట్టు.',
    watering: 'Water young trees every 3–4 days; maintain steady moisture during fruit swelling to prevent cracking.',
    wateringFrequencyDays: 3,
    sunlight: 'Full direct sunlight (6+ hours).',
    soilType: 'Wide range of well-drained soils; thrives in sandy loam enriched with organic manure.',
    fertilizer: 'Apply aged farmyard manure and vermicompost twice a year (June and September) plus neem cake for soil health.',
    fertilizerStages: {
      seedling: 'Organic compost mix at root establishment.',
      vegetative: 'Compost + mulching to build strong lateral branches.',
      floweringFruiting: 'Potash-supporting organic compost and steady moisture during fruiting.'
    },
    temperature: '20°C – 40°C.',
    commonDiseases: ['Fruit fly infestation inside ripening fruit', 'Guava wilt in poorly drained soils', 'Mealybugs on tender shoots'],
    maintenanceTips: ['Bag developing fruits with breathable paper/mesh bags to prevent fruit flies naturally without chemicals.', 'Prune dead inner twigs annually.'],
    organicRemedies: ['Use pheromone traps and fruit bagging for clean, pesticide-free harvests.']
  },
  {
    id: 'lemon',
    commonName: 'Lemon (Citrus)',
    teluguName: 'నిమ్మ (Nimma)',
    scientificName: 'Citrus limon',
    category: 'Fruit',
    description: 'Evergreen aromatic citrus tree producing tangy year-round fruit in sunny ground plots or large terracotta containers.',
    descriptionTe: 'ఏడాది పొడవునా కాయలు కాసే సువాసనగల నిమ్మ మొక్క.',
    watering: 'Water deeply every 3–4 days when the top 2 inches of soil dry. Consistent moisture during fruiting prevents fruit split.',
    wateringFrequencyDays: 3,
    sunlight: 'Full direct sun (6–8 hours daily).',
    soilType: 'Slightly acidic, well-draining loamy soil (pH 6.0–6.5).',
    fertilizer: 'Citrus appreciate organic compost, vermicompost, neem cake, and micronutrient-rich seaweed extract every 4–6 weeks.',
    fertilizerStages: {
      seedling: 'Light compost + coarse sand for excellent drainage.',
      vegetative: 'Monthly organic compost + seaweed micronutrients.',
      floweringFruiting: 'Reduce watering slightly for 10 days before flowering flush, then resume steady watering with compost top-dressing.'
    },
    temperature: '16°C – 38°C.',
    commonDiseases: ['Citrus leaf miner (silvery winding trails on new leaves)', 'Citrus canker (raised corky brown lesions with yellow halos)', 'Zinc/iron yellowing between leaf veins'],
    maintenanceTips: ['Never pile mulch directly against the trunk bark.', 'Prune water shoots and crossing inner branches.'],
    organicRemedies: ['Spray diluted neem oil on emerging tender leaf flushes to deter citrus leaf miners.', 'Sanitize pruning shears between cuts if canker lesions appear.']
  },

  // AGRICULTURAL CROPS
  {
    id: 'paddy-rice',
    commonName: 'Paddy (Rice)',
    teluguName: 'వరి (Vari)',
    scientificName: 'Oryza sativa',
    category: 'Agricultural Crop',
    description: 'Staple cereal grain crop widely cultivated across Andhra Pradesh and Telangana under irrigated and rainfed agro-ecosystems.',
    descriptionTe: 'ఆంధ్రప్రదేశ్ మరియు తెలంగాణలో విస్తృతంగా సాగు చేసే ప్రధాన ఆహార పంట వరి.',
    watering: 'Maintain thin shallow water (2–5 cm) or alternate wetting and drying (AWD) during vegetative and panicle stages; drain 10–14 days before harvest.',
    wateringFrequencyDays: 2,
    sunlight: 'Full direct sunlight throughout the crop cycle.',
    soilType: 'Clay loam to silty clay soils capable of holding moisture (pH 5.5–6.8).',
    fertilizer: 'Soil-test-based integrated nutrient management combining green manure (dhaincha/sunhemp), farmyard manure, and split nutrient scheduling recommended by local KVK/agricultural extension.',
    fertilizerStages: {
      seedling: 'Nursery bed enriched with well-rotted FYM and vermicompost.',
      vegetative: 'Split organic/basal nutrition during active tillering based on leaf color chart.',
      floweringFruiting: 'Balanced panicle initiation support; avoid late excess nitrogen which increases blast & lodging risk.'
    },
    temperature: '22°C – 36°C.',
    commonDiseases: ['Rice blast (diamond-shaped gray lesions on leaves)', 'Bacterial leaf blight (yellowing margins drying inward)', 'Sheath blight', 'Brown planthopper (BPH) hopperburn'],
    maintenanceTips: ['Use certified disease-tolerant varieties suited to your district.', 'Maintain clean field bunds and proper plant spacing for airflow.', 'Consult local Rythu Bharosa Kendra / KVK for soil-test dosage.'],
    organicRemedies: ['Practice Alternate Wetting and Drying (AWD) and avoid excessive nitrogen to reduce blast and BPH pressure.', 'Install bird perches and light traps as part of Integrated Pest Management (IPM).']
  },
  {
    id: 'cotton',
    commonName: 'Cotton',
    teluguName: 'పత్తి (Patti)',
    scientificName: 'Gossypium hirsutum',
    category: 'Agricultural Crop',
    description: 'Major commercial fiber crop grown in black cotton soils (vertisols) and red loams across Telangana and Andhra Pradesh.',
    descriptionTe: 'నల్లరేగడి మరియు ఎర్ర నేలల్లో సాగు చేసే ప్రధాన వాణిజ్య పంట పత్తి.',
    watering: 'Critical irrigation at squaring, flowering, and boll development stages; avoid waterlogging which causes square shedding and root wilt.',
    wateringFrequencyDays: 5,
    sunlight: 'Full bright sunshine (7–8+ hours daily).',
    soilType: 'Deep well-drained black cotton soil (vertisol) or fertile red loam (pH 6.5–8.0).',
    fertilizer: 'Basal organic farmyard manure / compost with soil-test-guided split nutrition and micronutrient monitoring (magnesium/boron) via local agricultural university advisories.',
    fertilizerStages: {
      seedling: 'FYM + biofertilizers (Azotobacter/PSB) at sowing.',
      vegetative: 'Inter-cultivation and balanced basal nutrition.',
      floweringFruiting: 'Monitor for leaf reddening (magnesium/water stress) and support steady boll retention.'
    },
    temperature: '21°C – 38°C.',
    commonDiseases: ['Pink bollworm', 'Sucking pests (jassids, aphids, whiteflies)', 'Alternaria leaf spot', 'Parawilt / leaf reddening under moisture stress'],
    maintenanceTips: ['Install pheromone traps early to monitor bollworm moth counts.', 'Avoid prolonged field stagnation after heavy rain.', 'Practice crop rotation with legumes.'],
    organicRemedies: ['Use neem seed kernel extract (NSKE) and yellow sticky traps early in IPM programs.', 'Always consult local agricultural officers before any chemical intervention.']
  }
];

export function retrieveRelevantKnowledge(query: string, limit = 3): GuidePlant[] {
  const normalized = query.toLowerCase().trim();
  if (!normalized) return PLANT_KNOWLEDGE_BASE.slice(0, limit);

  const tokens = normalized.split(/[\s,?.!]+/).filter((t) => t.length > 1);
  const scored = PLANT_KNOWLEDGE_BASE.map((plant) => {
    const haystack = [
      plant.commonName,
      plant.teluguName,
      plant.scientificName,
      plant.category,
      plant.description,
      plant.commonDiseases.join(' '),
      plant.watering,
      plant.fertilizer,
      plant.organicRemedies.join(' ')
    ]
      .join(' ')
      .toLowerCase();

    let score = 0;
    if (haystack.includes(normalized)) score += 10;
    if (plant.commonName.toLowerCase().includes(normalized) || plant.teluguName.toLowerCase().includes(normalized)) {
      score += 15;
    }
    for (const token of tokens) {
      if (plant.commonName.toLowerCase().includes(token) || plant.teluguName.toLowerCase().includes(token)) {
        score += 6;
      } else if (haystack.includes(token)) {
        score += 2;
      }
    }
    return { plant, score };
  });

  const matches = scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.plant);

  return matches.length > 0 ? matches : PLANT_KNOWLEDGE_BASE.slice(0, limit);
}

export function formatKnowledgeForRAG(plants: GuidePlant[]): string {
  return plants
    .map(
      (p) =>
        `- ${p.commonName} (${p.teluguName} | ${p.scientificName}, ${p.category}): Watering: ${p.watering} Sunlight: ${p.sunlight} Soil: ${p.soilType} Fertilizer: ${p.fertilizer} Common issues: ${p.commonDiseases.join('; ')}. Safe care: ${p.organicRemedies.join('; ')}.`
    )
    .join('\n');
}
