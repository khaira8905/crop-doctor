import type { CropId } from './catalog'

/**
 * Real photos for the crop picker, in public/crops/. Field crops are photos taken in the field
 * (paddy: Kaggle rice-disease-dataset, CC BY 4.0; wheat: Global Wheat Head Dataset, CC BY 4.0;
 * sugarcane: Daphal & Koli, CC BY 4.0; maize: PlantVillage close-up). The others are single
 * leaves cut out of PlantVillage photos (CC BY-SA 3.0). The vegetables and black gram are from the
 * photo sets the model learnt them from (CC BY 4.0; see README, "Data and licences"): bottle gourd
 * (Billah et al.), brinjal (Howlader et al.) and radish (Rashid et al.) cut out of their plain
 * backgrounds; chilli and onion (Aishwarya & Reddy), ridge gourd (Sheikh et al.), black gram
 * (Talasila et al.), cauliflower and okra as taken.
 */
export const CROP_PHOTO: Partial<Record<CropId, { src: string; kind: 'field' | 'leaf'; tint: string }>> = {
  rice: { src: '/crops/rice.webp', kind: 'field', tint: '#dcefd6' },
  wheat: { src: '/crops/wheat.webp', kind: 'field', tint: '#f5e7c4' },
  sugarcane: { src: '/crops/sugarcane.webp', kind: 'field', tint: '#dcefd6' },
  corn: { src: '/crops/corn.webp', kind: 'field', tint: '#e5f1d8' },
  tomato: { src: '/crops/tomato.webp', kind: 'leaf', tint: '#fbe1d8' },
  potato: { src: '/crops/potato.webp', kind: 'leaf', tint: '#efe3d3' },
  pepper: { src: '/crops/pepper.webp', kind: 'leaf', tint: '#dff0d8' },
  squash: { src: '/crops/squash.webp', kind: 'leaf', tint: '#fbe9c8' },
  apple: { src: '/crops/apple.webp', kind: 'leaf', tint: '#f9dcdc' },
  grape: { src: '/crops/grape.webp', kind: 'leaf', tint: '#e7def3' },
  orange: { src: '/crops/orange.webp', kind: 'leaf', tint: '#fde3c4' },
  peach: { src: '/crops/peach.webp', kind: 'leaf', tint: '#fde0d3' },
  cherry: { src: '/crops/cherry.webp', kind: 'leaf', tint: '#f6d7de' },
  strawberry: { src: '/crops/strawberry.webp', kind: 'leaf', tint: '#fadadd' },
  blackgram: { src: '/crops/blackgram.webp', kind: 'field', tint: '#dcefd6' },
  bottlegourd: { src: '/crops/bottlegourd.webp', kind: 'leaf', tint: '#e3f0d3' },
  brinjal: { src: '/crops/brinjal.webp', kind: 'leaf', tint: '#ebdff2' },
  radish: { src: '/crops/radish.webp', kind: 'leaf', tint: '#f6e3e6' },
  chilli: { src: '/crops/chilli.webp', kind: 'field', tint: '#fbe1d8' },
  onion: { src: '/crops/onion.webp', kind: 'field', tint: '#efe3d3' },
  luffa: { src: '/crops/luffa.webp', kind: 'field', tint: '#e3f0d3' },
}

export const FIELD_CROPS: CropId[] = ['rice', 'wheat', 'sugarcane', 'blackgram', 'corn']

export const FRUIT_CROPS: CropId[] = ['apple', 'grape', 'orange', 'peach', 'cherry', 'strawberry']
