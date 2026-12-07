/**
 * Language-neutral facts: crops, the model's classes, and spray doses.
 * Text for each language lives in src/locales. Doses live only here, so every
 * language shows the same numbers.
 */

export type CropId =
  | 'apple' | 'blueberry' | 'cherry' | 'corn' | 'grape' | 'orange' | 'peach'
  | 'pepper' | 'potato' | 'raspberry' | 'rice' | 'soybean' | 'squash' | 'strawberry'
  | 'sugarcane' | 'tomato' | 'wheat'
  // Vegetables and pulses grown across Uttar Pradesh
  | 'bottlegourd' | 'okra' | 'brinjal' | 'cauliflower' | 'chilli' | 'onion' | 'luffa' | 'radish'
  | 'blackgram'
  // In the crop guide only: no usable open photo sets to train on yet
  | 'cucumber' | 'peas' | 'mustard' | 'spinach' | 'lentil'

/** Model output order: alphabetical, the same as CLASSES in ml/labels.py and public/model/meta.json. */
export const CLASSES = [
  'apple_black_rot', 'apple_cedar_rust', 'apple_healthy', 'apple_scab',
  'blackgram_healthy', 'blackgram_leaf_crinkle', 'blackgram_leaf_spot', 'blackgram_powdery_mildew', 'blackgram_yellow_mosaic',
  'blueberry_healthy',
  'bottlegourd_alternaria', 'bottlegourd_anthracnose', 'bottlegourd_downy_mildew', 'bottlegourd_healthy', 'bottlegourd_mosaic',
  'brinjal_healthy', 'brinjal_insect', 'brinjal_leaf_spot', 'brinjal_mosaic', 'brinjal_white_mold', 'brinjal_wilt',
  'cauliflower_alternaria', 'cauliflower_black_rot', 'cauliflower_downy_mildew', 'cauliflower_healthy', 'cauliflower_insect',
  'cherry_healthy', 'cherry_powdery_mildew',
  'chilli_healthy', 'chilli_leaf_curl', 'chilli_leaf_spot', 'chilli_powdery_mildew',
  'corn_common_rust', 'corn_gray_leaf_spot', 'corn_healthy', 'corn_northern_leaf_blight',
  'grape_black_rot', 'grape_esca', 'grape_healthy', 'grape_leaf_blight',
  'luffa_alternaria', 'luffa_angular_leaf_spot', 'luffa_healthy', 'luffa_insect', 'luffa_mosaic',
  'okra_downy_mildew', 'okra_healthy', 'okra_leaf_curl', 'okra_leaf_spot',
  'onion_healthy', 'onion_iris_yellow_spot', 'onion_leaf_blight',
  'orange_citrus_greening',
  'peach_bacterial_spot', 'peach_healthy',
  'pepper_bacterial_spot', 'pepper_healthy',
  'potato_early_blight', 'potato_healthy', 'potato_late_blight',
  'radish_alternaria', 'radish_downy_mildew', 'radish_flea_beetle', 'radish_healthy', 'radish_mosaic',
  'raspberry_healthy',
  'rice_bacterial_leaf_blight', 'rice_blast', 'rice_brown_spot', 'rice_healthy', 'rice_leaf_scald', 'rice_sheath_blight',
  'soybean_healthy',
  'squash_bacterial_leaf_spot', 'squash_downy_mildew', 'squash_healthy', 'squash_mosaic', 'squash_powdery_mildew',
  'strawberry_healthy', 'strawberry_leaf_scorch',
  'sugarcane_healthy', 'sugarcane_mosaic', 'sugarcane_red_rot', 'sugarcane_rust', 'sugarcane_yellow_leaf',
  'tomato_bacterial_spot', 'tomato_early_blight', 'tomato_healthy', 'tomato_late_blight', 'tomato_leaf_mold', 'tomato_mosaic_virus', 'tomato_septoria_leaf_spot', 'tomato_spider_mites', 'tomato_target_spot', 'tomato_yellow_leaf_curl_virus',
  'wheat_head_scab', 'wheat_healthy', 'wheat_powdery_mildew', 'wheat_rust',
] as const

export type ClassId = (typeof CLASSES)[number]

/** Advice to read, not answers the photo check can give: the crop-guide-only crops, and diseases with too few photos to learn. */
export const GUIDE_ONLY = [
  'bottlegourd_angular_leaf_spot',
  'cucumber_anthracnose', 'cucumber_bacterial_wilt', 'cucumber_downy_mildew', 'cucumber_gummy_stem_blight',
  'lentil_rust', 'lentil_wilt',
  'mustard_alternaria_blight', 'mustard_aphid', 'mustard_stem_rot', 'mustard_white_rust',
  'peas_powdery_mildew', 'peas_rust', 'peas_wilt',
  'spinach_downy_mildew', 'spinach_leaf_spot',
] as const

export type GuideId = (typeof GUIDE_ONLY)[number]
/** Anything with advice: the model's classes and the guide-only diseases. */
export type AdviceId = ClassId | GuideId

export type Kind = 'fungus' | 'bacteria' | 'virus' | 'pest' | 'trunk' | 'healthy'
export type Urgency = 'high' | 'medium' | 'low' | 'none'

export type ProductId =
  | 'mancozeb' | 'captan' | 'copper_oxychloride' | 'copper_hydroxide' | 'chlorothalonil'
  | 'propiconazole' | 'hexaconazole' | 'difenoconazole' | 'azoxystrobin' | 'azoxy_difeno'
  | 'metalaxyl_mancozeb' | 'cymoxanil_mancozeb' | 'wettable_sulphur'
  | 'tebuconazole' | 'tricyclazole' | 'isoprothiolane' | 'carbendazim' | 'validamycin'
  | 'imidacloprid' | 'thiamethoxam' | 'neem_oil' | 'potassium_bicarbonate'
  | 'emamectin' | 'fipronil' | 'bacillus_thuringiensis' | 'dimethoate'
  | 'urea' | 'map_12_61_0' | 'potassium_nitrate' | 'magnesium_sulphate'
  | 'ferrous_sulphate' | 'zinc_sulphate' | 'calcium_nitrate' | 'borax'

export interface Spray {
  product: ProductId
  /** Amount per litre of water. */
  dose: number
  unit: 'g' | 'ml'
  /** Repeat interval in days, if a repeat is advised. */
  every?: [number, number]
  /** Allowed in organic farming. */
  organic?: boolean
}

export interface DiseaseFacts {
  crop: CropId
  kind: Kind
  urgency: Urgency
  sprays: Spray[]
}

/** A standard knapsack sprayer. Doses are also shown per tank. */
export const TANK_LITRES = 15

const s = (product: ProductId, dose: number, unit: 'g' | 'ml', every?: [number, number], organic?: boolean): Spray => ({
  product, dose, unit, every, organic,
})

const healthy = (crop: CropId): DiseaseFacts => ({ crop, kind: 'healthy', urgency: 'none', sprays: [] })

export const DISEASES: Record<ClassId, DiseaseFacts> = {
  apple_scab: { crop: 'apple', kind: 'fungus', urgency: 'medium', sprays: [s('mancozeb', 3, 'g', [10, 14]), s('difenoconazole', 0.3, 'ml', [14, 14])] },
  apple_black_rot: { crop: 'apple', kind: 'fungus', urgency: 'medium', sprays: [s('captan', 2.5, 'g', [10, 14]), s('mancozeb', 3, 'g', [10, 14])] },
  apple_cedar_rust: { crop: 'apple', kind: 'fungus', urgency: 'medium', sprays: [s('mancozeb', 3, 'g', [10, 14]), s('propiconazole', 1, 'ml', [14, 14])] },
  apple_healthy: healthy('apple'),
  blueberry_healthy: healthy('blueberry'),
  cherry_powdery_mildew: { crop: 'cherry', kind: 'fungus', urgency: 'medium', sprays: [s('wettable_sulphur', 2, 'g', [10, 14], true), s('hexaconazole', 1, 'ml', [14, 14]), s('potassium_bicarbonate', 5, 'g', [7, 7], true)] },
  cherry_healthy: healthy('cherry'),
  corn_gray_leaf_spot: { crop: 'corn', kind: 'fungus', urgency: 'medium', sprays: [s('azoxy_difeno', 1, 'ml', [14, 14]), s('propiconazole', 1, 'ml', [14, 14])] },
  corn_common_rust: { crop: 'corn', kind: 'fungus', urgency: 'medium', sprays: [s('mancozeb', 2.5, 'g', [10, 10]), s('propiconazole', 1, 'ml', [14, 14])] },
  corn_northern_leaf_blight: { crop: 'corn', kind: 'fungus', urgency: 'medium', sprays: [s('mancozeb', 2.5, 'g', [10, 10]), s('propiconazole', 1, 'ml', [14, 14])] },
  corn_healthy: healthy('corn'),
  grape_black_rot: { crop: 'grape', kind: 'fungus', urgency: 'high', sprays: [s('mancozeb', 2, 'g', [10, 14]), s('captan', 2, 'g', [10, 14])] },
  grape_esca: { crop: 'grape', kind: 'trunk', urgency: 'medium', sprays: [] },
  grape_leaf_blight: { crop: 'grape', kind: 'fungus', urgency: 'medium', sprays: [s('mancozeb', 2, 'g', [10, 14]), s('copper_oxychloride', 3, 'g', [10, 14], true)] },
  grape_healthy: healthy('grape'),
  orange_citrus_greening: { crop: 'orange', kind: 'bacteria', urgency: 'high', sprays: [s('imidacloprid', 0.3, 'ml', [15, 20]), s('neem_oil', 5, 'ml', [7, 10], true)] },
  peach_bacterial_spot: { crop: 'peach', kind: 'bacteria', urgency: 'medium', sprays: [s('copper_oxychloride', 3, 'g', [10, 14], true)] },
  peach_healthy: healthy('peach'),
  pepper_bacterial_spot: { crop: 'pepper', kind: 'bacteria', urgency: 'medium', sprays: [s('copper_oxychloride', 3, 'g', [7, 10], true), s('copper_hydroxide', 2, 'g', [7, 10], true)] },
  pepper_healthy: healthy('pepper'),
  potato_early_blight: { crop: 'potato', kind: 'fungus', urgency: 'medium', sprays: [s('mancozeb', 2.5, 'g', [10, 15]), s('chlorothalonil', 2, 'g', [10, 15])] },
  potato_late_blight: { crop: 'potato', kind: 'fungus', urgency: 'high', sprays: [s('cymoxanil_mancozeb', 3, 'g', [7, 10]), s('metalaxyl_mancozeb', 2.5, 'g', [7, 10]), s('copper_oxychloride', 3, 'g', [7, 7], true)] },
  potato_healthy: healthy('potato'),
  raspberry_healthy: healthy('raspberry'),
  rice_bacterial_leaf_blight: { crop: 'rice', kind: 'bacteria', urgency: 'high', sprays: [s('copper_oxychloride', 2.5, 'g', [10, 15], true)] },
  rice_blast: { crop: 'rice', kind: 'fungus', urgency: 'high', sprays: [s('tricyclazole', 0.6, 'g', [10, 15]), s('isoprothiolane', 1.5, 'ml', [10, 15])] },
  rice_brown_spot: { crop: 'rice', kind: 'fungus', urgency: 'medium', sprays: [s('mancozeb', 2.5, 'g', [10, 15]), s('propiconazole', 1, 'ml', [10, 15])] },
  rice_healthy: healthy('rice'),
  rice_leaf_scald: { crop: 'rice', kind: 'fungus', urgency: 'medium', sprays: [s('carbendazim', 1, 'g', [10, 15]), s('propiconazole', 1, 'ml', [10, 15])] },
  rice_sheath_blight: { crop: 'rice', kind: 'fungus', urgency: 'high', sprays: [s('hexaconazole', 2, 'ml', [15, 15]), s('validamycin', 2.5, 'ml', [15, 15])] },
  soybean_healthy: healthy('soybean'),
  squash_powdery_mildew: { crop: 'squash', kind: 'fungus', urgency: 'medium', sprays: [s('hexaconazole', 1, 'ml', [10, 14]), s('wettable_sulphur', 2, 'g', [10, 14], true), s('potassium_bicarbonate', 5, 'g', [7, 7], true)] },
  strawberry_leaf_scorch: { crop: 'strawberry', kind: 'fungus', urgency: 'low', sprays: [s('captan', 2, 'g', [10, 14]), s('copper_oxychloride', 3, 'g', [10, 14], true)] },
  strawberry_healthy: healthy('strawberry'),
  sugarcane_healthy: healthy('sugarcane'),
  sugarcane_mosaic: { crop: 'sugarcane', kind: 'virus', urgency: 'medium', sprays: [] },
  sugarcane_red_rot: { crop: 'sugarcane', kind: 'fungus', urgency: 'high', sprays: [] },
  sugarcane_rust: { crop: 'sugarcane', kind: 'fungus', urgency: 'medium', sprays: [s('mancozeb', 2.5, 'g', [15, 15]), s('propiconazole', 1, 'ml', [15, 15])] },
  sugarcane_yellow_leaf: { crop: 'sugarcane', kind: 'virus', urgency: 'medium', sprays: [] },
  tomato_bacterial_spot: { crop: 'tomato', kind: 'bacteria', urgency: 'medium', sprays: [s('copper_oxychloride', 3, 'g', [7, 10], true), s('copper_hydroxide', 2, 'g', [7, 10], true)] },
  tomato_early_blight: { crop: 'tomato', kind: 'fungus', urgency: 'medium', sprays: [s('mancozeb', 2.5, 'g', [10, 10]), s('chlorothalonil', 2, 'g', [10, 10]), s('azoxystrobin', 1, 'ml', [14, 14])] },
  tomato_late_blight: { crop: 'tomato', kind: 'fungus', urgency: 'high', sprays: [s('cymoxanil_mancozeb', 3, 'g', [7, 10]), s('metalaxyl_mancozeb', 2.5, 'g', [7, 10]), s('copper_oxychloride', 3, 'g', [7, 7], true)] },
  tomato_leaf_mold: { crop: 'tomato', kind: 'fungus', urgency: 'low', sprays: [s('chlorothalonil', 2, 'g', [7, 10]), s('copper_oxychloride', 3, 'g', [7, 10], true)] },
  tomato_septoria_leaf_spot: { crop: 'tomato', kind: 'fungus', urgency: 'medium', sprays: [s('mancozeb', 2.5, 'g', [7, 10]), s('chlorothalonil', 2, 'g', [7, 10])] },
  tomato_spider_mites: { crop: 'tomato', kind: 'pest', urgency: 'medium', sprays: [s('wettable_sulphur', 3, 'g', [7, 10], true), s('neem_oil', 5, 'ml', [5, 7], true)] },
  tomato_target_spot: { crop: 'tomato', kind: 'fungus', urgency: 'medium', sprays: [s('chlorothalonil', 2, 'g', [7, 10]), s('azoxystrobin', 1, 'ml', [14, 14])] },
  tomato_yellow_leaf_curl_virus: { crop: 'tomato', kind: 'virus', urgency: 'high', sprays: [s('imidacloprid', 0.3, 'ml', [10, 15]), s('thiamethoxam', 0.3, 'g', [10, 15]), s('neem_oil', 5, 'ml', [7, 7], true)] },
  tomato_mosaic_virus: { crop: 'tomato', kind: 'virus', urgency: 'high', sprays: [] },
  tomato_healthy: healthy('tomato'),
  wheat_head_scab: { crop: 'wheat', kind: 'fungus', urgency: 'medium', sprays: [s('tebuconazole', 1, 'ml'), s('propiconazole', 1, 'ml')] },
  wheat_healthy: healthy('wheat'),
  wheat_powdery_mildew: { crop: 'wheat', kind: 'fungus', urgency: 'medium', sprays: [s('propiconazole', 1, 'ml', [15, 15]), s('wettable_sulphur', 2, 'g', [10, 14], true)] },
  wheat_rust: { crop: 'wheat', kind: 'fungus', urgency: 'high', sprays: [s('propiconazole', 1, 'ml', [15, 20]), s('tebuconazole', 1, 'ml', [15, 20])] },
  // --- Vegetables and pulses ---
  blackgram_healthy: healthy('blackgram'),
  blackgram_leaf_crinkle: { crop: 'blackgram', kind: 'virus', urgency: 'high', sprays: [s('imidacloprid', 0.3, 'ml', [10, 15])] },
  blackgram_leaf_spot: { crop: 'blackgram', kind: 'fungus', urgency: 'medium', sprays: [s('carbendazim', 1, 'g', [10, 15]), s('mancozeb', 2.5, 'g', [10, 15])] },
  blackgram_powdery_mildew: { crop: 'blackgram', kind: 'fungus', urgency: 'medium', sprays: [s('wettable_sulphur', 3, 'g', [10, 15], true), s('hexaconazole', 1, 'ml', [15, 15])] },
  blackgram_yellow_mosaic: { crop: 'blackgram', kind: 'virus', urgency: 'high', sprays: [s('imidacloprid', 0.3, 'ml', [10, 15]), s('neem_oil', 5, 'ml', [7, 7], true)] },
  bottlegourd_alternaria: { crop: 'bottlegourd', kind: 'fungus', urgency: 'medium', sprays: [s('mancozeb', 2.5, 'g', [10, 10]), s('difenoconazole', 0.5, 'ml', [14, 14])] },
  bottlegourd_anthracnose: { crop: 'bottlegourd', kind: 'fungus', urgency: 'medium', sprays: [s('carbendazim', 1, 'g', [10, 15]), s('mancozeb', 2.5, 'g', [10, 10])] },
  bottlegourd_downy_mildew: { crop: 'bottlegourd', kind: 'fungus', urgency: 'high', sprays: [s('metalaxyl_mancozeb', 2.5, 'g', [7, 10]), s('cymoxanil_mancozeb', 3, 'g', [7, 10]), s('mancozeb', 2.5, 'g', [7, 10])] },
  bottlegourd_healthy: healthy('bottlegourd'),
  bottlegourd_mosaic: { crop: 'bottlegourd', kind: 'virus', urgency: 'high', sprays: [s('imidacloprid', 0.3, 'ml', [10, 15]), s('neem_oil', 5, 'ml', [7, 7], true)] },
  brinjal_healthy: healthy('brinjal'),
  brinjal_insect: { crop: 'brinjal', kind: 'pest', urgency: 'medium', sprays: [s('neem_oil', 5, 'ml', [7, 10], true), s('emamectin', 0.4, 'g', [10, 15])] },
  brinjal_leaf_spot: { crop: 'brinjal', kind: 'fungus', urgency: 'medium', sprays: [s('mancozeb', 2.5, 'g', [10, 10]), s('carbendazim', 1, 'g', [10, 15])] },
  brinjal_mosaic: { crop: 'brinjal', kind: 'virus', urgency: 'medium', sprays: [s('imidacloprid', 0.3, 'ml', [10, 15]), s('neem_oil', 5, 'ml', [7, 7], true)] },
  brinjal_white_mold: { crop: 'brinjal', kind: 'fungus', urgency: 'medium', sprays: [s('carbendazim', 1, 'g', [10, 15])] },
  brinjal_wilt: { crop: 'brinjal', kind: 'bacteria', urgency: 'high', sprays: [] },
  cauliflower_alternaria: { crop: 'cauliflower', kind: 'fungus', urgency: 'medium', sprays: [s('mancozeb', 2.5, 'g', [10, 10]), s('difenoconazole', 0.5, 'ml', [14, 14])] },
  cauliflower_black_rot: { crop: 'cauliflower', kind: 'bacteria', urgency: 'high', sprays: [s('copper_oxychloride', 3, 'g', [10, 10], true)] },
  cauliflower_downy_mildew: { crop: 'cauliflower', kind: 'fungus', urgency: 'medium', sprays: [s('metalaxyl_mancozeb', 2.5, 'g', [10, 10]), s('mancozeb', 2.5, 'g', [7, 10])] },
  cauliflower_healthy: healthy('cauliflower'),
  cauliflower_insect: { crop: 'cauliflower', kind: 'pest', urgency: 'medium', sprays: [s('bacillus_thuringiensis', 2, 'g', [7, 10], true), s('neem_oil', 5, 'ml', [7, 7], true), s('emamectin', 0.4, 'g', [10, 15])] },
  chilli_healthy: healthy('chilli'),
  chilli_leaf_curl: { crop: 'chilli', kind: 'pest', urgency: 'high', sprays: [s('wettable_sulphur', 3, 'g', [10, 10], true), s('fipronil', 1.5, 'ml', [10, 15]), s('neem_oil', 5, 'ml', [7, 7], true)] },
  chilli_leaf_spot: { crop: 'chilli', kind: 'fungus', urgency: 'medium', sprays: [s('mancozeb', 2.5, 'g', [10, 10]), s('carbendazim', 1, 'g', [10, 15])] },
  chilli_powdery_mildew: { crop: 'chilli', kind: 'fungus', urgency: 'medium', sprays: [s('wettable_sulphur', 3, 'g', [10, 15], true), s('hexaconazole', 1, 'ml', [15, 15])] },
  luffa_alternaria: { crop: 'luffa', kind: 'fungus', urgency: 'medium', sprays: [s('mancozeb', 2.5, 'g', [10, 10]), s('difenoconazole', 0.5, 'ml', [14, 14])] },
  luffa_angular_leaf_spot: { crop: 'luffa', kind: 'bacteria', urgency: 'medium', sprays: [s('copper_oxychloride', 3, 'g', [7, 10], true), s('copper_hydroxide', 2, 'g', [7, 10], true)] },
  luffa_healthy: healthy('luffa'),
  luffa_insect: { crop: 'luffa', kind: 'pest', urgency: 'medium', sprays: [s('neem_oil', 5, 'ml', [7, 10], true), s('emamectin', 0.4, 'g', [10, 15])] },
  luffa_mosaic: { crop: 'luffa', kind: 'virus', urgency: 'high', sprays: [s('imidacloprid', 0.3, 'ml', [10, 15]), s('neem_oil', 5, 'ml', [7, 7], true)] },
  okra_downy_mildew: { crop: 'okra', kind: 'fungus', urgency: 'medium', sprays: [s('metalaxyl_mancozeb', 2.5, 'g', [10, 10]), s('mancozeb', 2.5, 'g', [7, 10])] },
  okra_healthy: healthy('okra'),
  okra_leaf_curl: { crop: 'okra', kind: 'virus', urgency: 'high', sprays: [s('imidacloprid', 0.3, 'ml', [10, 15]), s('neem_oil', 5, 'ml', [7, 7], true)] },
  okra_leaf_spot: { crop: 'okra', kind: 'fungus', urgency: 'medium', sprays: [s('mancozeb', 2.5, 'g', [10, 10]), s('carbendazim', 1, 'g', [10, 15])] },
  onion_healthy: healthy('onion'),
  onion_iris_yellow_spot: { crop: 'onion', kind: 'virus', urgency: 'medium', sprays: [s('fipronil', 1.5, 'ml', [10, 15]), s('neem_oil', 5, 'ml', [7, 7], true)] },
  onion_leaf_blight: { crop: 'onion', kind: 'fungus', urgency: 'high', sprays: [s('mancozeb', 2.5, 'g', [10, 15]), s('tebuconazole', 1, 'ml', [10, 15]), s('difenoconazole', 0.5, 'ml', [14, 14])] },
  radish_alternaria: { crop: 'radish', kind: 'fungus', urgency: 'medium', sprays: [s('mancozeb', 2.5, 'g', [10, 10]), s('difenoconazole', 0.5, 'ml', [14, 14])] },
  radish_downy_mildew: { crop: 'radish', kind: 'fungus', urgency: 'medium', sprays: [s('metalaxyl_mancozeb', 2.5, 'g', [10, 10]), s('mancozeb', 2.5, 'g', [7, 10])] },
  radish_flea_beetle: { crop: 'radish', kind: 'pest', urgency: 'medium', sprays: [s('neem_oil', 5, 'ml', [5, 7], true)] },
  radish_healthy: healthy('radish'),
  radish_mosaic: { crop: 'radish', kind: 'virus', urgency: 'medium', sprays: [s('imidacloprid', 0.3, 'ml', [10, 15]), s('neem_oil', 5, 'ml', [7, 7], true)] },
  squash_bacterial_leaf_spot: { crop: 'squash', kind: 'bacteria', urgency: 'medium', sprays: [s('copper_oxychloride', 3, 'g', [7, 10], true), s('copper_hydroxide', 2, 'g', [7, 10], true)] },
  squash_downy_mildew: { crop: 'squash', kind: 'fungus', urgency: 'high', sprays: [s('metalaxyl_mancozeb', 2.5, 'g', [7, 10]), s('cymoxanil_mancozeb', 3, 'g', [7, 10]), s('mancozeb', 2.5, 'g', [7, 10])] },
  squash_healthy: healthy('squash'),
  squash_mosaic: { crop: 'squash', kind: 'virus', urgency: 'high', sprays: [s('imidacloprid', 0.3, 'ml', [10, 15]), s('neem_oil', 5, 'ml', [7, 7], true)] },
}

export const GUIDE_DISEASES: Record<GuideId, DiseaseFacts> = {
  bottlegourd_angular_leaf_spot: { crop: 'bottlegourd', kind: 'bacteria', urgency: 'medium', sprays: [s('copper_oxychloride', 3, 'g', [7, 10], true), s('copper_hydroxide', 2, 'g', [7, 10], true)] },
  cucumber_anthracnose: { crop: 'cucumber', kind: 'fungus', urgency: 'medium', sprays: [s('carbendazim', 1, 'g', [10, 15]), s('mancozeb', 2.5, 'g', [10, 10])] },
  cucumber_bacterial_wilt: { crop: 'cucumber', kind: 'bacteria', urgency: 'high', sprays: [s('neem_oil', 5, 'ml', [7, 7], true)] },
  cucumber_downy_mildew: { crop: 'cucumber', kind: 'fungus', urgency: 'high', sprays: [s('metalaxyl_mancozeb', 2.5, 'g', [7, 10]), s('cymoxanil_mancozeb', 3, 'g', [7, 10]), s('mancozeb', 2.5, 'g', [7, 10])] },
  cucumber_gummy_stem_blight: { crop: 'cucumber', kind: 'fungus', urgency: 'medium', sprays: [s('mancozeb', 2.5, 'g', [7, 10]), s('chlorothalonil', 2, 'g', [7, 10]), s('difenoconazole', 0.5, 'ml', [14, 14])] },
  lentil_rust: { crop: 'lentil', kind: 'fungus', urgency: 'high', sprays: [s('mancozeb', 2.5, 'g', [10, 15]), s('propiconazole', 1, 'ml', [15, 15])] },
  lentil_wilt: { crop: 'lentil', kind: 'fungus', urgency: 'medium', sprays: [] },
  mustard_alternaria_blight: { crop: 'mustard', kind: 'fungus', urgency: 'medium', sprays: [s('mancozeb', 2.5, 'g', [15, 15])] },
  mustard_aphid: { crop: 'mustard', kind: 'pest', urgency: 'high', sprays: [s('dimethoate', 1, 'ml', [15, 15]), s('neem_oil', 5, 'ml', [7, 10], true)] },
  mustard_stem_rot: { crop: 'mustard', kind: 'fungus', urgency: 'high', sprays: [s('carbendazim', 1, 'g', [20, 20])] },
  mustard_white_rust: { crop: 'mustard', kind: 'fungus', urgency: 'medium', sprays: [s('metalaxyl_mancozeb', 2.5, 'g', [15, 15]), s('mancozeb', 2.5, 'g', [15, 15])] },
  peas_powdery_mildew: { crop: 'peas', kind: 'fungus', urgency: 'medium', sprays: [s('wettable_sulphur', 3, 'g', [10, 15], true), s('hexaconazole', 1, 'ml', [15, 15])] },
  peas_rust: { crop: 'peas', kind: 'fungus', urgency: 'medium', sprays: [s('mancozeb', 2.5, 'g', [10, 15]), s('hexaconazole', 1, 'ml', [15, 15])] },
  peas_wilt: { crop: 'peas', kind: 'fungus', urgency: 'medium', sprays: [] },
  spinach_downy_mildew: { crop: 'spinach', kind: 'fungus', urgency: 'medium', sprays: [s('metalaxyl_mancozeb', 2.5, 'g', [10, 10])] },
  spinach_leaf_spot: { crop: 'spinach', kind: 'fungus', urgency: 'low', sprays: [s('mancozeb', 2.5, 'g', [10, 10])] },
}

/** Facts for every disease with advice (photo check and crop guide). */
export const ADVICE: Record<AdviceId, DiseaseFacts> = { ...DISEASES, ...GUIDE_DISEASES }

/** Crops offered for the photo check, in the order the picker shows them: the crops most grown in
 * Uttar Pradesh first. Others go straight to the nutrient check. */
export const PHOTO_CROPS: CropId[] = [
  'wheat', 'rice', 'sugarcane', 'potato', 'blackgram', 'corn',
  'tomato', 'bottlegourd', 'brinjal', 'okra', 'cauliflower', 'chilli', 'onion', 'squash', 'luffa', 'radish',
  'pepper',
  'apple', 'grape', 'orange', 'peach', 'cherry', 'strawberry',
]

/** Crops with advice in the crop guide but no photo check yet (no open photo sets to learn from). */
export const GUIDE_CROPS: CropId[] = ['mustard', 'peas', 'spinach', 'lentil', 'cucumber']

/** Crops whose photo check was right much less often on farms it had not seen, or was right less than 8 times
 * in 10 on its own test photos, or whose photos all came from one collection (so it could not be tested on
 * photos from elsewhere): results never say "Very likely" and carry a note to confirm before spraying.
 * Cauliflower and black gram, with two or three collections each and 85 % or more right, are not. */
export const TRIAL_CROPS: CropId[] = [
  'rice', 'sugarcane', 'bottlegourd', 'okra', 'brinjal', 'chilli', 'onion', 'squash', 'luffa', 'radish',
]

/** Crops picked every few days, where the waiting time on the label before picking matters most. */
export const PICKED_OFTEN: CropId[] = [
  'tomato', 'pepper', 'bottlegourd', 'okra', 'brinjal', 'cauliflower', 'chilli', 'onion', 'squash', 'luffa', 'cucumber',
  'radish', 'peas', 'mustard', 'spinach', 'strawberry',
]

/** Crops whose classes have no healthy example: the photo check covers one disease only. */
export const SINGLE_DISEASE_CROPS: CropId[] = ['orange']

export function classesForCrop(crop: CropId): ClassId[] {
  return CLASSES.filter((c) => DISEASES[c].crop === crop)
}

/** Everything the crop guide has for a crop: the photo check's classes, or the guide-only diseases. */
export function adviceForCrop(crop: CropId): AdviceId[] {
  return [...classesForCrop(crop), ...GUIDE_ONLY.filter((id) => GUIDE_DISEASES[id].crop === crop)]
}

export const CROP_EMOJI: Record<CropId, string> = {
  apple: '🍎', blueberry: '🫐', cherry: '🍒', corn: '🌽', grape: '🍇', orange: '🍊', peach: '🍑',
  pepper: '🫑', potato: '🥔', raspberry: '🍓', rice: '🍚', soybean: '🫘', squash: '🎃', strawberry: '🍓',
  sugarcane: '🎋', tomato: '🍅', wheat: '🌾',
  bottlegourd: '🥒', okra: '🌿', brinjal: '🍆', cauliflower: '🥦', chilli: '🌶️', onion: '🧅', luffa: '🥒',
  cucumber: '🥒', radish: '🌱', blackgram: '🫘', peas: '🫛', mustard: '🌼', spinach: '🥬', lentil: '🫘',
}

/* ---------------- Nutrient deficiency check ---------------- */

export type NutrientId =
  | 'nitrogen' | 'phosphorus' | 'potassium' | 'magnesium' | 'iron' | 'zinc' | 'sulphur' | 'calcium' | 'boron'

export type Where = 'old' | 'new' | 'tip'

export type Pattern =
  | 'old_whole_yellow' | 'old_edges_burnt' | 'old_between_veins' | 'old_purple'
  | 'new_between_veins' | 'new_small_bunched' | 'new_whole_pale'
  | 'tip_fruit_rot' | 'tip_brittle'

export const PATTERNS: Record<Where, Pattern[]> = {
  old: ['old_whole_yellow', 'old_edges_burnt', 'old_between_veins', 'old_purple'],
  new: ['new_between_veins', 'new_small_bunched', 'new_whole_pale'],
  tip: ['tip_fruit_rot', 'tip_brittle'],
}

export const PATTERN_TO_NUTRIENT: Record<Pattern, NutrientId> = {
  old_whole_yellow: 'nitrogen',
  old_edges_burnt: 'potassium',
  old_between_veins: 'magnesium',
  old_purple: 'phosphorus',
  new_between_veins: 'iron',
  new_small_bunched: 'zinc',
  new_whole_pale: 'sulphur',
  tip_fruit_rot: 'calcium',
  tip_brittle: 'boron',
}

/** Leaf (foliar) sprays for a quick fix. Soil advice is in the locale text. */
export const NUTRIENT_SPRAYS: Record<NutrientId, Spray[]> = {
  nitrogen: [s('urea', 10, 'g')],
  phosphorus: [s('map_12_61_0', 5, 'g')],
  potassium: [s('potassium_nitrate', 10, 'g')],
  magnesium: [s('magnesium_sulphate', 10, 'g', [10, 10])],
  iron: [s('ferrous_sulphate', 5, 'g', [10, 10])],
  zinc: [s('zinc_sulphate', 5, 'g', [10, 15])],
  sulphur: [],
  calcium: [s('calcium_nitrate', 5, 'g', [7, 10])],
  boron: [s('borax', 1, 'g')],
}

/** Kisan Call Centre, Government of India: free advice in local languages. */
export const KISAN_CALL_CENTRE = '1800-180-1551'
