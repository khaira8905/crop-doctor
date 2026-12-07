import type { AdviceId, CropId, Kind, NutrientId, Pattern, ProductId, Where } from '../data/catalog'
import type { ui } from './en'

export type UiKey = keyof typeof ui

export interface DiseaseText {
  name: string
  cause: string
  symptoms: string[]
  /** Steps to take now, besides spraying. */
  actions: string[]
  prevention: string[]
}

export interface NutrientText {
  name: string
  signs: string
  /** Long-term fixes through the soil. */
  soil: string[]
  /** Extra warning, if any. */
  note?: string
}

export interface Locale {
  code: string
  /** Name of the language in its own script, for the picker. */
  label: string
  /** BCP-47 tag for read-aloud. */
  speechLang: string
  ui: Record<UiKey, string>
  crops: Record<CropId, string>
  kinds: Record<Kind, string>
  products: Record<ProductId, string>
  diseases: Record<AdviceId, DiseaseText>
  where: Record<Where, string>
  patterns: Record<Pattern, string>
  nutrients: Record<NutrientId, NutrientText>
  safety: string[]
  photoTips: string[]
  /** Short general farming tips shown one at a time on the home screen. */
  farmTips: string[]
}
