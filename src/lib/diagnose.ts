import {
  CLASSES, DISEASES, SINGLE_DISEASE_CROPS, TRIAL_CROPS, classesForCrop, type ClassId, type CropId,
} from '../data/catalog'

/** Thresholds that come with the trained model (public/model/meta.json). */
export interface ModelMeta {
  /** Which trained model this is, saved with field-test samples. */
  version?: string
  config?: string
  classes: string[]
  input: { name: string; size: number; resize: number; mean: number[]; std: number[]; layout: 'NCHW' }
  outputs: { probs: string; similarity: string }
  /** Below this similarity to any known leaf class, the photo is out of scope. */
  similarityFloor: number
  /** With the crop known: below this share of probability on that crop, it is probably another plant. */
  cropMassFloor: number
  /** The same, for crops with enough validation photos to set their own floor. */
  cropMassFloors?: Partial<Record<string, number>>
  /** Photos with less contrast than this (plain or black) are not judged. */
  minContrast?: number
  /** Confidence bands (with crop known). */
  bands: { high: number; medium: number }
  /** The same, for crops with their own validation photos (a hard crop says "not sure" more often). */
  cropBands?: Partial<Record<string, { high: number; medium: number }>>
  /** For single-disease crops: minimum probability to report the disease. */
  singleDiseaseMin: number
}

export interface Scored {
  id: ClassId
  p: number
}

export type Status = 'disease' | 'healthy' | 'unsure' | 'not_this_crop' | 'not_detected'

export interface Diagnosis {
  status: Status
  crop: CropId
  top: Scored | null
  /** Other likely classes for the same crop, most likely first. */
  alternatives: Scored[]
  confidence: 'high' | 'medium' | 'low'
  similarity: number
  cropMass: number
}

function band(p: number, crop: CropId, meta: ModelMeta): Diagnosis['confidence'] {
  const b = meta.cropBands?.[crop] ?? meta.bands
  if (p >= b.high) return 'high'
  if (p >= b.medium) return 'medium'
  return 'low'
}

/**
 * Turn raw model output into an answer for the farmer. The farmer has told us the crop,
 * so scores are restricted to that crop's classes; we still check that the photo looks
 * like a leaf the model knows, and like this crop.
 */
export function diagnose(probs: ArrayLike<number>, similarity: number, crop: CropId, meta: ModelMeta, contrast = 1): Diagnosis {
  if (probs.length !== CLASSES.length) throw new Error(`model returned ${probs.length} scores, expected ${CLASSES.length}`)
  const ids = classesForCrop(crop)
  const idx = ids.map((id) => CLASSES.indexOf(id))
  const cropMass = idx.reduce((sum, i) => sum + probs[i], 0)
  const base = { crop, similarity, cropMass }

  if (similarity < meta.similarityFloor || contrast < (meta.minContrast ?? 0)) {
    return { ...base, status: 'unsure', top: null, alternatives: [], confidence: 'low' }
  }

  if (SINGLE_DISEASE_CROPS.includes(crop)) {
    const p = probs[idx[0]]
    const top = { id: ids[0], p }
    if (p >= meta.singleDiseaseMin) return { ...base, status: 'disease', top, alternatives: [], confidence: band(p, crop, meta) }
    return { ...base, status: 'not_detected', top, alternatives: [], confidence: 'low' }
  }

  if (cropMass < (meta.cropMassFloors?.[crop] ?? meta.cropMassFloor)) {
    return { ...base, status: 'not_this_crop', top: null, alternatives: [], confidence: 'low' }
  }

  const scored: Scored[] = ids
    .map((id, k) => ({ id, p: probs[idx[k]] / cropMass }))
    .sort((a, b) => b.p - a.p)
  const top = scored[0]
  // Trial crops did much worse on farms the model had not seen: their scores are not trusted enough for "Very likely".
  const raw = band(top.p, crop, meta)
  const confidence = raw === 'high' && TRIAL_CROPS.includes(crop) ? 'medium' : raw
  const alternatives = scored.slice(1).filter((s) => s.p >= 0.1).slice(0, 2)

  if (confidence === 'low') return { ...base, status: 'unsure', top, alternatives: scored.slice(0, 3).filter((s) => s.p >= 0.1), confidence }
  const status: Status = DISEASES[top.id].kind === 'healthy' ? 'healthy' : 'disease'
  return { ...base, status, top, alternatives, confidence }
}
