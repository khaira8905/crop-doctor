/**
 * English advice for the vegetables and pulses grown across Uttar Pradesh, and for the crops in the
 * crop guide only (mustard, peas, spinach, lentil). Diseases shared by the gourds use one template each.
 */
import type { AdviceId } from '../data/catalog'
import type { DiseaseText } from './types'

const healthy = (name: string, check?: string): DiseaseText => ({
  name, cause: '', symptoms: [], actions: [], prevention: check ? [check] : [],
})

const downyGourd = (crop: string): DiseaseText => ({
  name: `Downy mildew of ${crop}`,
  cause: 'A water mould that spreads fast in warm, humid weather with dew or drizzle, above all in the rainy season.',
  symptoms: [
    'Yellow, angular patches on top of the leaf, held between the veins',
    'Grey to purple fuzzy growth under the patches in the morning',
    'The patches turn brown and the leaves dry; vines lose their leaves fast',
  ],
  actions: ['Spray today and cover the underside of the leaves', 'Repeat every 7–10 days while the weather stays humid', 'Remove and destroy the worst leaves'],
  prevention: ['Grow the vines on a bower (machaan) or trellis so the leaves dry fast', 'Water at the root, not over the leaves', 'Do not crowd the plants; clear old vines after harvest'],
})

const mosaicGourd = (crop: string): DiseaseText => ({
  name: `Mosaic virus of ${crop}`,
  cause: 'A virus spread by aphids and whiteflies, and by touch. There is no cure for infected plants.',
  symptoms: ['Patches of light and dark green, or yellow and green (mosaic), on young leaves', 'Leaves small, puckered or curled', 'Fruit small, bumpy or blotchy'],
  actions: [
    'Pull out infected plants early and destroy them away from the field',
    'Spray to control aphids and whiteflies, so the virus does not reach healthy plants',
    'Put up yellow sticky traps (10–15 per acre)',
  ],
  prevention: ['Remove weeds around the field, where the insects breed', 'Grow tolerant varieties', 'Wash hands and tools after handling sick plants'],
})

const angularSpot = (name: string): DiseaseText => ({
  name,
  cause: 'Bacteria carried in seed and spread by rain splash, hands and tools in warm, wet weather.',
  symptoms: [
    'Small, wet-looking spots that become angular, held between the veins',
    'The spots turn brown, dry and fall out, leaving holes',
    'Sticky drops under the spots on humid mornings',
  ],
  actions: ['Remove badly spotted leaves', 'Do not work among the plants when they are wet', 'Copper sprays slow the spread; they do not cure spotted leaves'],
  prevention: ['Use seed from a healthy crop', 'Water at the root', 'For 2 years, grow a crop that is not a gourd in this field'],
})

const anthracnoseGourd = (crop: string): DiseaseText => ({
  name: `Anthracnose of ${crop}`,
  cause: 'A fungus carried in seed and plant waste, spread by rain splash in warm, wet weather.',
  symptoms: ['Round, pale to brown spots on leaves, often with a yellow edge', 'The centre of old spots dries and tears', 'Sunken, dark, wet-looking spots on the fruit'],
  actions: ['Remove spotted leaves and fruit', 'Spray, and repeat after 10–15 days if wet weather continues'],
  prevention: ['Treat seed with carbendazim, 2 g per kg of seed', 'Grow the vines on a bower (machaan) so fruit does not touch the soil', 'Rotate crops for 2 years'],
})

const alternaria = (crop: string): DiseaseText => ({
  name: `Alternaria leaf spot of ${crop}`,
  cause: 'A fungus that lives in old plant waste and seed and spreads in warm, humid weather.',
  symptoms: ['Brown to black round spots with rings inside, like a target', 'A yellow ring around the spots', 'The spots join; older leaves dry first'],
  actions: ['Remove spotted lower leaves', 'Spray at the first spots and repeat every 10 days in humid weather'],
  prevention: ['Use clean seed', 'Clear and burn plant waste after harvest', 'Rotate crops and give balanced fertiliser'],
})

const downyLeafy = (crop: string): DiseaseText => ({
  name: `Downy mildew of ${crop}`,
  cause: 'A water mould that spreads in cool, humid weather, mostly on seedlings and young plants.',
  symptoms: ['Yellow patches on top of the leaf', 'White to grey downy growth under the patches', 'Spotted leaves dry and drop'],
  actions: ['Spray and cover the underside of the leaves', 'Remove the worst leaves'],
  prevention: ['Do not sow the nursery or the field too densely', 'Water in the morning, not the evening', 'Rotate crops'],
})

export const vegDiseasesEn = {
  // --- Black gram (urad) ---
  blackgram_healthy: healthy('Healthy urad (black gram)', 'Every week, look for yellow patches on the leaves (yellow mosaic)'),
  blackgram_leaf_crinkle: {
    name: 'Leaf crinkle of urad',
    cause: 'A virus carried in the seed and spread by insects. There is no cure for infected plants.',
    symptoms: ['Leaves become large, thick, crinkled and rough, like leather', 'Plants stay bushy and flower late; few pods form'],
    actions: ['Pull out infected plants early and destroy them', 'Spray to control aphids and whiteflies'],
    prevention: ['Use seed from a healthy crop; never keep seed from crinkled plants', 'Grow tolerant varieties', 'Remove weeds around the field'],
  },
  blackgram_leaf_spot: {
    name: 'Leaf spot of urad (Cercospora and anthracnose)',
    cause: 'Fungi carried in seed and crop waste that spread in warm, humid weather.',
    symptoms: ['Small round brown spots with a grey centre and a red-brown edge', 'Dark, sunken spots on stems and pods (anthracnose)', 'Leaves turn yellow and drop early'],
    actions: ['Spray when the spots appear, and again after 10–15 days if needed'],
    prevention: ['Treat seed with carbendazim, 2 g per kg of seed', 'Do not sow too densely', 'Rotate with a cereal crop'],
  },
  blackgram_powdery_mildew: {
    name: 'Powdery mildew of urad',
    cause: 'A fungus that spreads in dry days with cool nights, often late in the season.',
    symptoms: ['White powder on the leaves, first in small patches, then over the whole leaf', 'Leaves turn yellow-grey and drop'],
    actions: ['Spray when the first white patches appear', 'Repeat after 10–15 days if needed'],
    prevention: ['Sow on time', 'Grow resistant varieties'],
  },
  blackgram_yellow_mosaic: {
    name: 'Yellow mosaic of urad',
    cause: 'A virus spread by whiteflies: the most damaging disease of urad and moong in Uttar Pradesh. There is no cure for infected plants.',
    symptoms: ['Bright yellow patches mixed with green on young leaves', 'Later whole leaves turn yellow', 'Few flowers; small, yellow pods'],
    actions: ['Pull out yellow plants as soon as you see them and destroy them', 'Spray to control whiteflies', 'Put up yellow sticky traps (10–15 per acre)'],
    prevention: ['Grow yellow-mosaic-resistant varieties: your KVK can tell you which suit your district', 'Sow on time; late crops suffer more', 'Remove weeds that host whiteflies'],
  },

  // --- Bottle gourd (lauki) ---
  bottlegourd_alternaria: alternaria('bottle gourd'),
  bottlegourd_angular_leaf_spot: angularSpot('Angular leaf spot of bottle gourd'),
  bottlegourd_anthracnose: anthracnoseGourd('bottle gourd'),
  bottlegourd_downy_mildew: downyGourd('bottle gourd'),
  bottlegourd_healthy: healthy('Healthy bottle gourd (lauki) leaf', 'In the rainy season, look under the leaves every week for grey growth (downy mildew)'),
  bottlegourd_mosaic: mosaicGourd('bottle gourd'),

  // --- Brinjal (baingan) ---
  brinjal_healthy: healthy('Healthy brinjal leaf', 'Every week, look for wilted shoot tips (shoot and fruit borer): cut them off and destroy them'),
  brinjal_insect: {
    name: 'Insect damage on brinjal leaves',
    cause: 'Leaf-eating insects such as the hadda beetle (epilachna) and caterpillars, and sap-sucking jassids and whiteflies.',
    symptoms: ['Holes in the leaves, or leaves scraped down to a net of veins', 'Yellow, curled leaf edges where sap-suckers feed', 'Insects or their eggs under the leaves'],
    actions: [
      'Pick off beetles, caterpillars and egg clusters by hand and destroy them',
      'Spray neem first; use the stronger spray only if the attack is heavy',
      'Cut off and destroy wilted shoot tips and fruit with holes (shoot and fruit borer)',
    ],
    prevention: ['Put up pheromone traps for the shoot and fruit borer (5 per acre)', 'Keep the field free of weeds', 'Do not grow brinjal in the same field year after year'],
  },
  brinjal_leaf_spot: {
    name: 'Leaf spot of brinjal',
    cause: 'Fungi (Cercospora, Alternaria) that spread in warm, humid weather.',
    symptoms: ['Round or angular brown spots, sometimes with rings inside', 'Yellow around the spots; leaves drop early'],
    actions: ['Remove spotted lower leaves', 'Spray at the first spots and repeat after 10 days if it stays wet'],
    prevention: ['Space the plants well', 'Clear plant waste after harvest', 'Rotate crops'],
  },
  brinjal_mosaic: {
    name: 'Mosaic (virus) of brinjal',
    cause: 'A virus spread by aphids and by touch. There is no cure for infected plants.',
    symptoms: ['Light and dark green, mottled leaves', 'Leaves small, puckered or misshapen', 'Plants stay short and give few fruits'],
    actions: ['Pull out infected plants early', 'Spray to control aphids', 'Wash your hands after touching sick plants'],
    prevention: ['Raise seedlings under insect net', 'Remove weeds around the field', 'Grow tolerant varieties'],
  },
  brinjal_white_mold: {
    name: 'White mould (Sclerotinia rot) of brinjal',
    cause: 'A soil fungus that attacks in cool, humid weather, mostly in winter crops.',
    symptoms: ['Wet, soft rot on stems, branches or fruit', 'Cottony white growth on the rotting part', 'Hard black bodies, like mouse droppings, on or inside the stem'],
    actions: ['Cut out rotting branches and fruit, with the black bodies, before they fall on the soil, and destroy them', 'Spray the stems and the base of the plants'],
    prevention: ['Plough deep in summer to bury the black bodies', 'Rotate with paddy or maize', 'Do not over-water; space the plants well'],
  },
  brinjal_wilt: {
    name: 'Wilt of brinjal',
    cause: 'Usually bacteria in the soil (bacterial wilt) that block the water pipes of the stem; sometimes a soil fungus. It is worse in hot, wet weather.',
    symptoms: [
      'The whole plant wilts suddenly while the leaves are still green',
      'At first it recovers at night, then it dies',
      'Cut the stem and dip it in a glass of clear water: a milky white stream means bacterial wilt',
    ],
    actions: ['Pull out wilted plants with the soil around the roots and destroy them', 'Do not let water from this patch flow to healthy plants', 'No spray can cure a wilted plant'],
    prevention: [
      'Grow wilt-resistant varieties, or plants grafted onto a resistant rootstock',
      'For 3 years, do not follow brinjal with tomato, potato or chilli; grow cereals',
      'Mix Trichoderma into well-rotted compost and add it before planting',
      'Do not let water stand in the field',
    ],
  },

  // --- Cauliflower (phool gobhi) ---
  cauliflower_alternaria: alternaria('cauliflower'),
  cauliflower_black_rot: {
    name: 'Black rot of cauliflower',
    cause: 'Bacteria carried in seed and spread by rain splash and insects, worst in warm, wet weather.',
    symptoms: ['Yellow, V-shaped patches that start at the leaf edge and point to the midrib', 'The veins inside the patch turn black', 'Leaves wilt and drop; the curd stays small'],
    actions: ['Remove and destroy infected leaves and badly affected plants', 'Spray copper to slow the spread', 'Do not work among wet plants'],
    prevention: [
      'Treat seed in hot water (50°C for 30 minutes) before sowing',
      'For 2–3 years, do not grow cabbage, cauliflower, mustard or radish in this field',
      'Raise seedlings in clean soil',
    ],
  },
  cauliflower_downy_mildew: downyLeafy('cauliflower'),
  cauliflower_healthy: healthy('Healthy cauliflower leaf', 'Look under the leaves every week for small green caterpillars (diamondback moth)'),
  cauliflower_insect: {
    name: 'Caterpillars on cauliflower',
    cause: 'Caterpillars of the diamondback moth and the cabbage butterfly eat the leaves; aphids may also be present.',
    symptoms: ['Small holes, or leaves eaten down to a net of veins', 'Green caterpillars and their droppings under the leaves and in the curd', 'Groups of small grey-green aphids under the leaves'],
    actions: [
      'Spray Bt or neem first, while the caterpillars are small',
      'Use the stronger spray only if the attack is heavy, and do not use the same product twice in a row',
      'Pick off and destroy egg clusters and caterpillars',
    ],
    prevention: [
      'Sow 2 rows of mustard after every 25 rows of cauliflower: the moths lay their eggs on the mustard',
      'Put up pheromone traps for the diamondback moth',
      'Remove crop waste after harvest',
    ],
  },

  // --- Chilli (mirch) ---
  chilli_healthy: healthy('Healthy chilli leaf', 'In dry weather, look under the leaves every week for thrips and mites'),
  chilli_leaf_curl: {
    name: 'Leaf curl of chilli (thrips and mites)',
    cause: 'Tiny sap-sucking pests: thrips curl the leaves upward, mites curl them downward. Whiteflies can also bring the leaf curl virus.',
    symptoms: ['Leaves curl up or down and become small, thick and crinkled', 'Silvery or bronze streaks under the leaves', 'Flowers drop and plants stay short'],
    actions: [
      'Spray the underside of the leaves and the growing tips',
      'Leaves curled downward (mites): use sulphur. Curled upward (thrips): use the other spray',
      'Pull out plants that are badly curled and stunted: they may have the virus',
    ],
    prevention: ['Put up blue sticky traps for thrips and yellow ones for whiteflies', 'Do not grow chilli next to onion or an old chilli field', 'Raise seedlings under insect net'],
  },
  chilli_leaf_spot: {
    name: 'Leaf spot of chilli (Cercospora)',
    cause: 'A fungus that spreads in warm, humid weather.',
    symptoms: ["Round spots with a white or grey centre and a dark brown edge, like a frog's eye", 'Leaves turn yellow and drop'],
    actions: ['Remove spotted leaves', 'Spray at the first spots and repeat after 10 days'],
    prevention: ['Use clean seed', 'Rotate crops', 'Space the plants well'],
  },
  chilli_powdery_mildew: {
    name: 'Powdery mildew of chilli',
    cause: 'A fungus that grows inside the leaf in dry, warm weather.',
    symptoms: ['Yellow patches on top of the leaf', 'White or grey powder under the leaf', 'Leaves drop, leaving bare stems'],
    actions: ['Spray and cover the underside of the leaves', 'Do not spray sulphur when it is hotter than 32°C'],
    prevention: ['Do not give too much nitrogen', 'Remove crop waste after harvest'],
  },

  // --- Cucumber (kheera) ---
  cucumber_anthracnose: anthracnoseGourd('cucumber'),
  cucumber_bacterial_wilt: {
    name: 'Bacterial wilt of cucumber',
    cause: 'Bacteria carried by beetles (such as the red pumpkin beetle) that feed on the plants. There is no cure for a wilted plant.',
    symptoms: [
      'The leaves of one vine wilt, then the whole plant',
      'Wilted leaves stay green at first, then dry',
      'Cut a wilted stem and touch the cut ends together: they pull apart in sticky threads',
    ],
    actions: [
      'Pull out wilted plants and destroy them',
      'Control the beetles: spray neem, and pick and destroy beetles in the early morning',
      'If there are many beetles, ask your dealer for an insecticide registered for gourds',
    ],
    prevention: ['Cover young plants with net until they flower', 'Plough after harvest to kill beetle grubs in the soil', 'Remove weeds and wild gourds around the field'],
  },
  cucumber_downy_mildew: downyGourd('cucumber'),
  cucumber_gummy_stem_blight: {
    name: 'Gummy stem blight of cucumber',
    cause: 'A fungus carried in seed and crop waste, worst in warm, wet weather.',
    symptoms: ['Large brown or tan patches on the leaves, often from the edge', 'Cracks on the stem that ooze a red-brown gum', 'The vine wilts above the cracked stem'],
    actions: ['Remove infected leaves and vines', 'Spray the stems as well as the leaves'],
    prevention: ['Use clean, treated seed', 'For 2 years, grow a crop that is not a gourd in this field', 'Take care not to wound the stems'],
  },

  // --- Ridge / sponge gourd (torai) ---
  luffa_alternaria: alternaria('torai'),
  luffa_angular_leaf_spot: angularSpot('Angular leaf spot of torai'),
  luffa_healthy: healthy('Healthy torai (ridge / sponge gourd) leaf'),
  luffa_insect: {
    name: 'Insect damage on torai leaves',
    cause: 'Leaf-eating beetles (such as the red pumpkin beetle) and caterpillars.',
    symptoms: ['Round holes in the leaves', 'Young leaves and flowers eaten', 'Orange-red beetles on the plants in the morning'],
    actions: ['Pick off and destroy beetles and caterpillars in the early morning', 'Spray neem; use the stronger spray only if the attack is heavy'],
    prevention: ['Plough the field after harvest to expose the beetle grubs', 'Keep the field and bunds free of weeds'],
  },
  luffa_mosaic: mosaicGourd('torai'),

  // --- Okra (bhindi) ---
  okra_downy_mildew: {
    name: 'Downy mildew of okra',
    cause: 'A water mould that spreads in warm, humid weather.',
    symptoms: ['Yellow patches on top of the leaf', 'Grey to purple fuzzy growth under the leaf', 'Leaves dry and drop'],
    actions: ['Spray and cover the underside of the leaves', 'Remove the worst leaves'],
    prevention: ['Do not sow too densely', 'Water at the root', 'Rotate crops'],
  },
  okra_healthy: healthy('Healthy okra leaf', 'Every week, look for leaves with yellow veins, and pull out those plants early'),
  okra_leaf_curl: {
    name: 'Leaf curl and yellow vein mosaic of okra',
    cause: 'Viruses spread by whiteflies: the main diseases of okra in North India. There is no cure for infected plants.',
    symptoms: ['The veins turn yellow, making a yellow net on the leaf', 'Leaves curl, thicken and stay small', 'Fruit small, pale and hard'],
    actions: ['Pull out infected plants early and destroy them', 'Spray to control whiteflies', 'Put up yellow sticky traps (10–15 per acre)'],
    prevention: ['Grow virus-resistant varieties (ask your KVK)', 'Do not sow next to an old okra or cotton field', 'Remove weeds that host whiteflies'],
  },
  okra_leaf_spot: {
    name: 'Leaf spot of okra',
    cause: 'Fungi (Cercospora, Alternaria) that spread in warm, humid weather.',
    symptoms: ['Brown or sooty spots on the leaves', 'Leaves turn yellow and drop'],
    actions: ['Remove spotted leaves', 'Spray at the first spots and repeat after 10 days'],
    prevention: ['Rotate crops', 'Space the plants well', 'Clear crop waste'],
  },

  // --- Onion (pyaz) ---
  onion_healthy: healthy('Healthy onion leaves', 'In February and March, look for purple or straw-coloured patches on the leaves (blight)'),
  onion_iris_yellow_spot: {
    name: 'Iris yellow spot (virus) of onion',
    cause: 'A virus spread by thrips, tiny insects that hide between the leaves. There is no cure for infected plants.',
    symptoms: ['Straw-coloured, diamond- or eye-shaped spots on leaves and flower stalks', 'Silvery streaks where thrips feed', 'Leaves dry from the tip; bulbs stay small'],
    actions: ['Control thrips: spray into the centre of the plant, where they hide', 'Remove badly affected plants'],
    prevention: ['Put up blue sticky traps for thrips', 'Do not grow onion next to the old onion or garlic field', 'Remove weeds and stray onion plants'],
  },
  onion_leaf_blight: {
    name: 'Leaf blight of onion (Stemphylium and purple blotch)',
    cause: 'Fungi that spread in humid weather with dew or rain; common in February and March in North India.',
    symptoms: ['Small yellow-orange or straw-coloured spots that grow long along the leaf', 'Purple patches with a yellow edge (purple blotch)', 'Leaves dry from the tip down'],
    actions: [
      'Spray at the first spots; add a few drops of liquid soap or a sticker so the spray stays on the waxy leaves',
      'Repeat every 10–15 days in humid weather',
    ],
    prevention: ['Use clean seed and healthy seedlings', 'Do not over-water or give too much nitrogen', 'Rotate crops for 2–3 years'],
  },

  // --- Radish (mooli) ---
  radish_alternaria: alternaria('radish'),
  radish_downy_mildew: downyLeafy('radish'),
  radish_flea_beetle: {
    name: 'Flea beetle on radish',
    cause: 'Small shiny beetles that jump like fleas and chew holes in the leaves, worst on young plants in dry weather.',
    symptoms: ['Many small round holes in the leaves, as if shot', 'Tiny dark beetles that jump when touched', 'Young plants may die'],
    actions: ['Spray neem in the evening and repeat every 5–7 days', 'Water the crop: the beetles like dry soil', 'If the attack is heavy, ask your dealer for an insecticide registered for radish'],
    prevention: ['Sow a little extra seed to allow for losses', 'Remove mustard-family weeds around the field', 'Cover young plants with a fine net'],
  },
  radish_healthy: healthy('Healthy radish leaf'),
  radish_mosaic: {
    name: 'Mosaic (virus) of radish',
    cause: 'A virus spread by aphids. There is no cure for infected plants.',
    symptoms: ['Light and dark green, mottled leaves', 'Leaves crinkled; plants stay short'],
    actions: ['Pull out infected plants', 'Spray to control aphids'],
    prevention: ['Remove mustard-family weeds around the field', 'Use seed from a healthy crop'],
  },

  // --- Pumpkin (kaddu) ---
  squash_bacterial_leaf_spot: angularSpot('Bacterial leaf spot of pumpkin'),
  squash_downy_mildew: downyGourd('pumpkin'),
  squash_healthy: healthy('Healthy pumpkin leaf'),
  squash_mosaic: mosaicGourd('pumpkin'),

  // --- Crop guide only ---
  lentil_rust: {
    name: 'Rust of lentil (masoor)',
    cause: 'A fungus that spreads in cool, humid weather in February and March.',
    symptoms: ['Small yellow-white raised spots on leaves and pods', 'Later, brown to black powdery spots on the stems', 'Plants dry early and look scorched from a distance'],
    actions: ['Spray at the first spots and repeat after 10–15 days if needed'],
    prevention: ['Grow rust-resistant varieties', 'Sow on time: in Uttar Pradesh, from the end of October to mid-November', 'Do not sow too densely'],
  },
  lentil_wilt: {
    name: 'Wilt of lentil (masoor)',
    cause: 'A soil fungus (Fusarium) that blocks the water pipes of the plant; worse in warm, dry soil.',
    symptoms: ['Plants droop and turn yellow, in patches', 'Leaves dry while still on the plant', 'The root looks fine outside but is brown inside when split'],
    actions: ['Pull out and destroy wilted plants', 'No spray can cure a wilted plant'],
    prevention: [
      'Treat seed with Trichoderma (4 g per kg) or carbendazim (2 g per kg)',
      'Grow wilt-resistant varieties',
      'For 3–4 years, grow wheat or another cereal in this field',
      'Do not sow too early, while the soil is still warm',
    ],
  },
  mustard_alternaria_blight: {
    name: 'Alternaria blight of mustard',
    cause: 'A fungus that spreads in humid weather with rain or fog, mostly from January.',
    symptoms: ['Round brown to black spots with rings on the leaves', 'Spots on stems and pods; pods shrivel', 'Seeds small and shrivelled'],
    actions: ['Spray when the first spots appear, and again after 15 days'],
    prevention: ['Sow on time: in Uttar Pradesh, in October', 'Use clean, treated seed', 'Remove crop waste after harvest'],
  },
  mustard_aphid: {
    name: 'Aphid (mahu, chepa) on mustard',
    cause: 'Small green-grey insects that suck sap, mostly from late December to February in cloudy, cool weather. The most damaging pest of mustard in Uttar Pradesh.',
    symptoms: ['Groups of small insects on the flower heads, stems and pods', 'Leaves curl, flowers drop and pods do not fill', 'Sticky honeydew and black mould on the plants'],
    actions: [
      'Spray when you see the insects on more than 1 plant in 10',
      'Spray in the late afternoon or evening, when bees are not on the flowers',
      'First break off and destroy the worst infested branches',
    ],
    prevention: ['Sow on time (by mid-October): late crops get more aphids', 'Do not give too much nitrogen', 'From late December, check the field twice a week'],
  },
  mustard_stem_rot: {
    name: 'Stem rot (Sclerotinia) of mustard',
    cause: 'A soil fungus that infects at flowering in cool, humid weather.',
    symptoms: ['Long, pale or white, wet-looking patches on the stem', 'Cottony white growth on the stem', 'Stems break and plants dry early; black bodies inside the stem'],
    actions: ['Spray at flowering and again after 20 days if it stays humid', 'Pull out and burn infected plants with the black bodies'],
    prevention: ['Plough deep in summer', 'Rotate with wheat or another cereal', 'Do not over-irrigate or sow too densely'],
  },
  mustard_white_rust: {
    name: 'White rust of mustard',
    cause: 'A water mould that spreads in cool, humid weather.',
    symptoms: ['White, raised blisters under the leaves, with yellow spots on top', 'Swollen, twisted flower heads'],
    actions: ['Spray when the blisters appear, and repeat after 15 days if needed', 'Break off and destroy twisted flower heads'],
    prevention: ['Treat seed with a metalaxyl seed-dressing, as the packet says', 'Sow on time', 'Rotate crops'],
  },
  peas_powdery_mildew: {
    name: 'Powdery mildew of peas',
    cause: 'A fungus that spreads in dry days with cool nights, from January.',
    symptoms: ['White powder on the leaves, stems and pods', 'Leaves turn yellow and dry; pods stay small'],
    actions: ['Spray at the first white patches and repeat after 10–15 days'],
    prevention: ['Sow early: in Uttar Pradesh, from October to early November', 'Grow resistant varieties'],
  },
  peas_rust: {
    name: 'Rust of peas',
    cause: 'A fungus that spreads in cool, humid weather.',
    symptoms: ['Yellow to orange powdery spots under the leaves and on the stems', 'Later, dark brown spots; plants dry early'],
    actions: ['Spray at the first spots and repeat after 10–15 days'],
    prevention: ['Grow resistant varieties', 'Remove crop waste after harvest', 'Rotate crops'],
  },
  peas_wilt: {
    name: 'Wilt of peas',
    cause: 'Soil fungi (Fusarium) that block the water pipes of the plant; worse in warm soil.',
    symptoms: ['Lower leaves turn yellow; plants droop and dry, in patches', 'The inside of the stem and root is brown when split'],
    actions: ['Pull out and destroy wilted plants', 'No spray can cure a wilted plant'],
    prevention: ['Treat seed with Trichoderma (4 g per kg) or carbendazim (2 g per kg)', 'For 3–4 years, grow other crops in this field', 'Do not sow too early, while the soil is still warm'],
  },
  spinach_downy_mildew: {
    name: 'Downy mildew of spinach (palak)',
    cause: 'A water mould that spreads in cool, humid weather.',
    symptoms: ['Yellow patches on top of the leaves', 'Grey-purple fuzz under the patches'],
    actions: ['Cut and remove spotted leaves', 'If you spray, wait as many days as the label says before cutting leaves to eat or sell'],
    prevention: ['Do not sow too densely', 'Water in the morning'],
  },
  spinach_leaf_spot: {
    name: 'Leaf spot of spinach (palak)',
    cause: 'A fungus (Cercospora) that spreads in warm, humid weather.',
    symptoms: ['Small round spots with a light centre and a red-brown edge', 'Spotted leaves cannot be sold'],
    actions: ['Cut and remove spotted leaves', 'Spray only if it keeps spreading, and wait as many days as the label says before cutting leaves'],
    prevention: ['Use clean seed', 'Rotate crops', 'Water at the root, not over the leaves'],
  },
} satisfies Partial<Record<AdviceId, DiseaseText>>
