/**
 * Language-neutral facts: crops, the model's classes, and spray doses.
 * Text for each language lives in src/locales. Doses live only here, so every
 * language shows the same numbers.
 */

export type CropId =
  | 'apple' | 'blueberry' | 'cherry' | 'corn' | 'grape' | 'orange' | 'peach'
  | 'pepper' | 'potato' | 'raspberry' | 'rice' | 'soybean' | 'squash' | 'strawberry'
  | 'sugarcane' | 'tomato' | 'wheat'

/** Model output order: alphabetical, the same as CLASSES in ml/labels.py and public/model/meta.json. */
export const CLASSES = [
  'apple_black_rot', 'apple_cedar_rust', 'apple_healthy', 'apple_scab',
  'blueberry_healthy',
  'cherry_healthy', 'cherry_powdery_mildew',
  'corn_common_rust', 'corn_gray_leaf_spot', 'corn_healthy', 'corn_northern_leaf_blight',
  'grape_black_rot', 'grape_esca', 'grape_healthy', 'grape_leaf_blight',
  'orange_citrus_greening',
  'peach_bacterial_spot', 'peach_healthy',
  'pepper_bacterial_spot', 'pepper_healthy',
  'potato_early_blight', 'potato_healthy', 'potato_late_blight',
  'raspberry_healthy',
  'rice_bacterial_leaf_blight', 'rice_blast', 'rice_brown_spot', 'rice_healthy', 'rice_leaf_scald', 'rice_sheath_blight',
  'soybean_healthy',
  'squash_powdery_mildew',
  'strawberry_healthy', 'strawberry_leaf_scorch',
  'sugarcane_healthy', 'sugarcane_mosaic', 'sugarcane_red_rot', 'sugarcane_rust', 'sugarcane_yellow_leaf',
  'tomato_bacterial_spot', 'tomato_early_blight', 'tomato_healthy', 'tomato_late_blight', 'tomato_leaf_mold', 'tomato_mosaic_virus', 'tomato_septoria_leaf_spot', 'tomato_spider_mites', 'tomato_target_spot', 'tomato_yellow_leaf_curl_virus',
  'wheat_head_scab', 'wheat_healthy', 'wheat_powdery_mildew', 'wheat_rust',
] as const

export type ClassId = (typeof CLASSES)[number]

export type Kind = 'fungus' | 'bacteria' | 'virus' | 'pest' | 'trunk' | 'healthy'
export type Urgency = 'high' | 'medium' | 'low' | 'none'

export type ProductId =
  | 'mancozeb' | 'captan' | 'copper_oxychloride' | 'copper_hydroxide' | 'chlorothalonil'
  | 'propiconazole' | 'hexaconazole' | 'difenoconazole' | 'azoxystrobin' | 'azoxy_difeno'
  | 'metalaxyl_mancozeb' | 'cymoxanil_mancozeb' | 'wettable_sulphur'
  | 'tebuconazole' | 'tricyclazole' | 'isoprothiolane' | 'carbendazim' | 'validamycin'
  | 'imidacloprid' | 'thiamethoxam' | 'neem_oil' | 'potassium_bicarbonate'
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
}

/** Crops offered for the photo check. Others go straight to the nutrient check. */
export const PHOTO_CROPS: CropId[] = [
  'rice', 'wheat', 'sugarcane', 'tomato', 'potato', 'corn', 'pepper', 'apple', 'grape', 'orange', 'peach', 'cherry',
  'strawberry', 'squash',
]

/** Crops whose photo check was right much less often on farms it had not seen: results never say "Very likely"
 * and carry a note to confirm before spraying. */
export const TRIAL_CROPS: CropId[] = ['rice', 'sugarcane']

/** Crops whose classes have no healthy example: the photo check covers one disease only. */
export const SINGLE_DISEASE_CROPS: CropId[] = ['orange']

export function classesForCrop(crop: CropId): ClassId[] {
  return CLASSES.filter((c) => DISEASES[c].crop === crop)
}

export const CROP_EMOJI: Record<CropId, string> = {
  apple: '🍎', blueberry: '🫐', cherry: '🍒', corn: '🌽', grape: '🍇', orange: '🍊', peach: '🍑',
  pepper: '🫑', potato: '🥔', raspberry: '🍓', rice: '🍚', soybean: '🫘', squash: '🎃', strawberry: '🍓',
  sugarcane: '🎋', tomato: '🍅', wheat: '🌾',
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
