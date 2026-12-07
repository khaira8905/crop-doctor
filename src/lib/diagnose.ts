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
  /** objects and leaf: the photo check (newer models only). */
  outputs: { probs: string; similarity: string; objects?: string; leaf?: string }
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
  /** Below this leaf score, the photo is not of a crop leaf at all (a car, a room, a face). */
  photoCheckFloor?: number
  /** Names of the groups in the objects output (vehicle, animal, person ...), in output order. */
  objectGroups?: string[]
  /** Groups that are plants or live on them, so "a plant, but not a close photo of a crop leaf". */
  plantGroups?: string[]
  /** With the photo not of the picked crop: the share of probability on another crop needed to answer for that crop. */
  otherCropMin?: number
}

/** The photo check's extra scores, from newer models. */
export interface PhotoCheck {
  /** How much the photo looks like a crop leaf (higher is more), compared with photoCheckFloor. */
  leaf: number
  /** Share of each object group (meta.objectGroups), summing to 1. */
  objects?: ArrayLike<number>
}

export interface Scored {
  id: ClassId
  p: number
}

export type Status = 'disease' | 'healthy' | 'unsure' | 'not_this_crop' | 'not_detected' | 'not_a_crop'

export interface Diagnosis {
  status: Status
  crop: CropId
  top: Scored | null
  /** Other likely classes for the same crop, most likely first. */
  alternatives: Scored[]
  confidence: 'high' | 'medium' | 'low'
  similarity: number
  cropMass: number
  /** Set when the photo looked like another crop: the crop the farmer picked. `crop` is then the crop seen. */
  pickedCrop?: CropId
  /** For not_a_crop: what the photo seems to show (an object group, e.g. "vehicle"), if clear enough. */
  looksLike?: string
}

/** Below this share, the object group is too unclear to name ("this looks like a vehicle"). */
export const LOOKS_LIKE_MIN = 0.25

/** Every crop the model has classes for. */
const MODEL_CROPS: CropId[] = [...new Set(CLASSES.map((c) => DISEASES[c].crop))]

function looksLike(check: PhotoCheck, meta: ModelMeta): string | undefined {
  const groups = meta.objectGroups
  if (!check.objects || !groups || groups.length !== check.objects.length) return undefined
  let best = 0
  for (let i = 1; i < groups.length; i++) if (check.objects[i] > check.objects[best]) best = i
  return check.objects[best] >= LOOKS_LIKE_MIN ? groups[best] : undefined
}

function band(p: number, crop: CropId, meta: ModelMeta): Diagnosis['confidence'] {
  const b = meta.cropBands?.[crop] ?? meta.bands
  if (p >= b.high) return 'high'
  if (p >= b.medium) return 'medium'
  return 'low'
}

/**
 * Turn raw model output into an answer for the farmer. The farmer has told us the crop,
 * so scores are restricted to that crop's classes. Before that the photo is checked:
 * a photo that is not of a crop leaf at all gets "not a crop photo" (with what it seems to show),
 * and a clear photo of another crop gets the answer for that crop, with a note.
 */
export function diagnose(
  probs: ArrayLike<number>, similarity: number, crop: CropId, meta: ModelMeta, contrast = 1, check?: PhotoCheck,
): Diagnosis {
  if (probs.length !== CLASSES.length) throw new Error(`model returned ${probs.length} scores, expected ${CLASSES.length}`)
  const massOf = (c: CropId) => classesForCrop(c).reduce((sum, id) => sum + probs[CLASSES.indexOf(id)], 0)
  const base = { crop, similarity, cropMass: massOf(crop) }

  if (contrast < (meta.minContrast ?? 0)) {
    return { ...base, status: 'unsure', top: null, alternatives: [], confidence: 'low' }
  }
  if (check && meta.photoCheckFloor !== undefined && check.leaf < meta.photoCheckFloor) {
    return { ...base, status: 'not_a_crop', top: null, alternatives: [], confidence: 'low', looksLike: looksLike(check, meta) }
  }
  if (similarity < meta.similarityFloor) {
    return { ...base, status: 'unsure', top: null, alternatives: [], confidence: 'low' }
  }
  if (SINGLE_DISEASE_CROPS.includes(crop)) return forCrop(probs, base, meta, false)

  if (base.cropMass < (meta.cropMassFloors?.[crop] ?? meta.cropMassFloor)) {
    // Another crop the model knows, clearly enough to answer for it?
    if (meta.otherCropMin !== undefined) {
      const other = MODEL_CROPS.filter((c) => c !== crop).map((c) => ({ c, m: massOf(c) })).sort((a, b) => b.m - a.m)[0]
      if (other && other.m >= meta.otherCropMin) {
        return { ...forCrop(probs, { crop: other.c, similarity, cropMass: other.m }, meta, true), pickedCrop: crop }
      }
    }
    return { ...base, status: 'not_this_crop', top: null, alternatives: [], confidence: 'low' }
  }
  return forCrop(probs, base, meta, false)
}

/** The answer among one crop's classes. */
function forCrop(
  probs: ArrayLike<number>, base: { crop: CropId; similarity: number; cropMass: number }, meta: ModelMeta, other: boolean,
): Diagnosis {
  const { crop, cropMass } = base
  const ids = classesForCrop(crop)
  const idx = ids.map((id) => CLASSES.indexOf(id))

  if (SINGLE_DISEASE_CROPS.includes(crop)) {
    const p = probs[idx[0]]
    const top = { id: ids[0], p }
    if (p >= meta.singleDiseaseMin) return { ...base, status: 'disease', top, alternatives: [], confidence: band(p, crop, meta) }
    return { ...base, status: 'not_detected', top, alternatives: [], confidence: 'low' }
  }

  const scored: Scored[] = ids
    .map((id, k) => ({ id, p: probs[idx[k]] / cropMass }))
    .sort((a, b) => b.p - a.p)
  const top = scored[0]
  // Trial crops did much worse on farms the model had not seen, and a crop the farmer did not pick is a
  // guess about the crop as well: neither is trusted enough for "Very likely".
  const raw = band(top.p, crop, meta)
  const confidence = raw === 'high' && (other || TRIAL_CROPS.includes(crop)) ? 'medium' : raw
  const alternatives = scored.slice(1).filter((s) => s.p >= 0.1).slice(0, 2)

  if (confidence === 'low') return { ...base, status: 'unsure', top, alternatives: scored.slice(0, 3).filter((s) => s.p >= 0.1), confidence }
  const status: Status = DISEASES[top.id].kind === 'healthy' ? 'healthy' : 'disease'
  return { ...base, status, top, alternatives, confidence }
}
