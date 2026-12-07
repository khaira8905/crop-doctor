import { describe, expect, it } from 'vitest'
import { CLASSES, DISEASES, NUTRIENT_SPRAYS, PATTERNS, PATTERN_TO_NUTRIENT, PHOTO_CROPS, classesForCrop, type ClassId } from '../data/catalog'
import { LOCALES, fill } from '../locales'
import { en } from '../locales/en'
import { hi } from '../locales/hi'
import meta from '../../public/model/meta.json'
import { diagnose, type ModelMeta } from './diagnose'
import { sprayLines } from './format'
import { averageViews, brightnessSpread } from './model'

const M = meta as unknown as ModelMeta

/** A probability vector with most weight on the given classes. */
function probsFor(weights: Partial<Record<ClassId, number>>): Float32Array {
  const p = new Float32Array(CLASSES.length).fill(0.001)
  for (const [id, w] of Object.entries(weights)) p[CLASSES.indexOf(id as ClassId)] = w as number
  const sum = p.reduce((a, b) => a + b, 0)
  return p.map((x) => x / sum)
}

describe('model metadata', () => {
  it('lists the same classes, in the same order, as the app', () => {
    expect(M.classes).toEqual([...CLASSES])
  })
  it('has sane thresholds', () => {
    expect(M.bands.high).toBeGreaterThan(M.bands.medium)
    expect(M.similarityFloor).toBeGreaterThan(0)
    expect(M.cropMassFloor).toBeGreaterThanOrEqual(0)
  })
})

describe('diagnose', () => {
  const sim = M.similarityFloor + 0.2

  it('reports a confident disease for the chosen crop', () => {
    const d = diagnose(probsFor({ tomato_late_blight: 0.9 }), sim, 'tomato', M)
    expect(d.status).toBe('disease')
    expect(d.top?.id).toBe('tomato_late_blight')
    expect(d.confidence).toBe('high')
  })

  it('only considers the chosen crop', () => {
    // Model leans to potato late blight, but the farmer said tomato.
    const d = diagnose(probsFor({ potato_late_blight: 0.6, tomato_late_blight: 0.3 }), sim, 'tomato', M)
    expect(d.top?.id).toBe('tomato_late_blight')
  })

  it('reports healthy leaves as healthy', () => {
    expect(diagnose(probsFor({ potato_healthy: 0.95 }), sim, 'potato', M).status).toBe('healthy')
  })

  it('is unsure when scores are split', () => {
    const d = diagnose(probsFor({ tomato_early_blight: 0.3, tomato_target_spot: 0.3, tomato_septoria_leaf_spot: 0.3 }), sim, 'tomato', M)
    expect(d.status).toBe('unsure')
    expect(d.alternatives.length).toBeGreaterThan(0)
  })

  it('is unsure when the photo does not look like a known leaf', () => {
    expect(diagnose(probsFor({ tomato_late_blight: 0.99 }), M.similarityFloor - 0.05, 'tomato', M).status).toBe('unsure')
  })

  it('says it may be another crop when almost no weight is on the chosen crop', () => {
    const d = diagnose(probsFor({ grape_black_rot: 0.999 }), sim, 'tomato', { ...M, otherCropMin: undefined })
    expect(d.status).toBe('not_this_crop')
  })

  // The photo check, with fixed thresholds so the tests do not depend on the trained model.
  const P: ModelMeta = {
    ...M, photoCheckFloor: 0, otherCropMin: 0.6,
    objectGroups: ['insect', 'scene', 'plant', 'produce', 'animal', 'person', 'vehicle', 'food', 'machine', 'building', 'furniture', 'object'],
    plantGroups: ['plant', 'produce', 'insect'],
  }
  const objects = (group: string, share: number) => P.objectGroups!.map((g) => (g === group ? share : (1 - share) / 11))

  it('answers for another crop when the photo clearly shows it', () => {
    const d = diagnose(probsFor({ brinjal_mosaic: 0.9 }), sim, 'tomato', P, 1, { leaf: 2 })
    expect(d.status).toBe('disease')
    expect(d.crop).toBe('brinjal')
    expect(d.pickedCrop).toBe('tomato')
    expect(d.top?.id).toBe('brinjal_mosaic')
    expect(d.confidence).not.toBe('high') // a guess about the crop too
  })

  it('says "not this crop" when no other crop is clear either', () => {
    const d = diagnose(probsFor({ brinjal_mosaic: 0.3, okra_leaf_curl: 0.3, grape_esca: 0.3 }), sim, 'tomato', P, 1, { leaf: 2 })
    expect(d.status).toBe('not_this_crop')
    expect(d.pickedCrop).toBeUndefined()
  })

  it('says a photo of a car is not a crop photo, and what it looks like', () => {
    const d = diagnose(probsFor({ tomato_late_blight: 0.9 }), sim, 'tomato', P, 1, { leaf: -3, objects: objects('vehicle', 0.8) })
    expect(d.status).toBe('not_a_crop')
    expect(d.looksLike).toBe('vehicle')
    expect(d.top).toBeNull()
  })

  it('does not name the thing when it is unclear', () => {
    const d = diagnose(probsFor({}), sim, 'tomato', P, 1, { leaf: -3, objects: objects('vehicle', 0.1) })
    expect(d.status).toBe('not_a_crop')
    expect(d.looksLike).toBeUndefined()
  })

  it('works as before with older models that have no photo check', () => {
    const d = diagnose(probsFor({ tomato_late_blight: 0.9 }), sim, 'tomato', { ...M, photoCheckFloor: undefined }, 1, { leaf: -3 })
    expect(d.status).toBe('disease')
  })

  it('handles single-disease crops (orange) without inventing a disease', () => {
    expect(diagnose(probsFor({ orange_citrus_greening: 0.9 }), sim, 'orange', M).status).toBe('disease')
    expect(diagnose(probsFor({ tomato_healthy: 0.9 }), sim, 'orange', M).status).toBe('not_detected')
  })
})

describe('test-time augmentation', () => {
  it('averages the views', () => {
    const probs = new Float32Array([0.8, 0.2, 0.4, 0.6])
    const { probs: p, similarity } = averageViews(probs, new Float32Array([0.5, 0.3]), 2)
    expect(p[0]).toBeCloseTo(0.6)
    expect(p[1]).toBeCloseTo(0.4)
    expect(similarity).toBeCloseTo(0.4)
  })
})

describe('dose text', () => {
  it('shows per-litre and per-tank amounts in both languages', () => {
    const spray = DISEASES.potato_late_blight.sprays[0]
    expect(sprayLines(spray, en).perLitre).toBe('3 g per litre of water')
    expect(sprayLines(spray, en).perTank).toBe('45 g in a 15-litre tank')
    expect(sprayLines(spray, hi).perLitre).toBe('3 ग्राम प्रति लीटर पानी')
    expect(sprayLines(spray, hi).perTank).toBe('15 लीटर की टंकी में 45 ग्राम')
  })
  it('handles small decimal doses', () => {
    const spray = DISEASES.tomato_yellow_leaf_curl_virus.sprays[0]
    expect(sprayLines(spray, en).perLitre).toBe('0.3 ml per litre of water')
    expect(sprayLines(spray, en).perTank).toBe('4.5 ml in a 15-litre tank')
  })
  it('works out doses for paddy blast (tricyclazole)', () => {
    const spray = DISEASES.rice_blast.sprays[0]
    expect(spray.product).toBe('tricyclazole')
    expect(sprayLines(spray, en).perLitre).toBe('0.6 g per litre of water')
    expect(sprayLines(spray, en).perTank).toBe('9 g in a 15-litre tank')
    expect(sprayLines(spray, hi).perTank).toBe('15 लीटर की टंकी में 9 ग्राम')
  })
})

describe('wheat, paddy and sugarcane', () => {
  const sim = M.similarityFloor + 0.2
  it('are offered in the photo check, with healthy and disease classes', () => {
    for (const crop of ['wheat', 'rice', 'sugarcane'] as const) {
      expect(PHOTO_CROPS).toContain(crop)
      const ids = classesForCrop(crop)
      expect(ids.some((c) => DISEASES[c].kind === 'healthy'), crop).toBe(true)
      expect(ids.filter((c) => DISEASES[c].kind !== 'healthy').length, crop).toBeGreaterThanOrEqual(3)
    }
  })
  it('reports wheat rust for a wheat photo', () => {
    const d = diagnose(probsFor({ wheat_rust: 0.9 }), sim, 'wheat', M)
    expect(d.status).toBe('disease')
    expect(d.top?.id).toBe('wheat_rust')
  })
  it('answers for sugarcane, not wheat, when wheat was picked but the photo is clearly sugarcane', () => {
    const d = diagnose(probsFor({ sugarcane_rust: 0.999 }), sim, 'wheat', M)
    expect(d.crop).toBe('sugarcane')
    expect(d.pickedCrop).toBe('wheat')
    expect(d.top?.id).toBe('sugarcane_rust')
  })
  it('ships a model with the photo check', () => {
    expect(M.photoCheckFloor).toBeTypeOf('number')
    expect(M.otherCropMin).toBeGreaterThan(0.5)
    expect(M.objectGroups).toContain('vehicle')
  })
  it('uses a crop\'s own "another crop?" floor when it has one', () => {
    const p = probsFor({ wheat_rust: 0.15, tomato_late_blight: 0.8 })
    const meta = { ...M, cropMassFloor: 0.01, cropMassFloors: {} }
    expect(diagnose(p, sim, 'wheat', meta).status).toBe('disease')
    expect(diagnose(p, sim, 'wheat', { ...meta, cropMassFloors: { wheat: 0.3 } }).status).toBe('not_this_crop')
  })
  it('uses a crop\'s own confidence bands when it has them', () => {
    const p = probsFor({ wheat_rust: 0.6, wheat_healthy: 0.4 })
    const meta = { ...M, bands: { high: 0.9, medium: 0.5 }, cropBands: {} }
    expect(diagnose(p, sim, 'wheat', meta).confidence).toBe('medium')
    expect(diagnose(p, sim, 'wheat', { ...meta, cropBands: { wheat: { high: 0.95, medium: 0.7 } } }).status).toBe('unsure')
    expect(diagnose(p, sim, 'wheat', { ...meta, cropBands: { rice: { high: 0.95, medium: 0.7 } } }).confidence).toBe('medium')
  })
})

describe('trial crops', () => {
  it('never says "Very likely" for paddy or sugarcane', () => {
    const d = diagnose(probsFor({ rice_brown_spot: 0.97 }), M.similarityFloor + 0.2, 'rice', M)
    expect(d.status).toBe('disease')
    expect(d.confidence).toBe('medium')
    const s = diagnose(probsFor({ sugarcane_red_rot: 0.97 }), M.similarityFloor + 0.2, 'sugarcane', M)
    expect(s.status).toBe('disease')
    expect(s.confidence).toBe('medium')
  })
  it('still says "Very likely" for wheat', () => {
    expect(diagnose(probsFor({ wheat_rust: 0.97 }), M.similarityFloor + 0.2, 'wheat', M).confidence).toBe('high')
  })
})

describe('plain photos', () => {
  it('measures the spread of brightness', () => {
    expect(brightnessSpread(new Uint8ClampedArray([90, 90, 90, 255, 90, 90, 90, 255]))).toBeCloseTo(0)
    expect(brightnessSpread(new Uint8ClampedArray([0, 0, 0, 255, 255, 255, 255, 255]))).toBeCloseTo(0.5)
  })
  it('does not judge a plain or black photo', () => {
    const d = diagnose(probsFor({ wheat_healthy: 0.95 }), M.similarityFloor + 0.2, 'wheat', { ...M, minContrast: 0.02 }, 0.001)
    expect(d.status).toBe('unsure')
    expect(d.top).toBeNull()
  })
})

describe('content', () => {
  for (const locale of LOCALES) {
    it(`${locale.code}: every disease has a name, and every problem has a cause, signs and actions`, () => {
      for (const id of CLASSES) {
        const text = locale.diseases[id]
        expect(text.name, id).not.toBe('')
        if (DISEASES[id].kind !== 'healthy') {
          expect(text.cause, id).not.toBe('')
          expect(text.symptoms.length, id).toBeGreaterThan(0)
          expect(text.actions.length, id).toBeGreaterThan(0)
        }
      }
    })
    it(`${locale.code}: no unfilled placeholders in fixed text`, () => {
      const all = JSON.stringify({ ...locale, ui: undefined })
      expect(all).not.toMatch(/\{\w+\}/)
    })
  }
  it('every photo crop has at least one disease class', () => {
    for (const crop of PHOTO_CROPS) {
      expect(classesForCrop(crop).some((c) => DISEASES[c].kind !== 'healthy'), crop).toBe(true)
    }
  })
  it('every nutrient pattern leads to advice', () => {
    for (const list of Object.values(PATTERNS)) {
      for (const p of list) {
        const n = PATTERN_TO_NUTRIENT[p]
        expect(en.nutrients[n].soil.length + NUTRIENT_SPRAYS[n].length).toBeGreaterThan(0)
      }
    }
  })
  it('fill replaces placeholders', () => {
    expect(fill('{a} and {b}', { a: 1, b: 'x' })).toBe('1 and x')
  })
})
