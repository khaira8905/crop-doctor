/**
 * The question asked about a field-test photo. The same words go to every AI model (pasted into
 * ChatGPT, Astra or the Claude app by the tester, or sent to Claude by /api/second-opinion), so
 * their answers can be compared fairly with the app's and with the experts'.
 * Used by the browser and by the server, so it must not touch the DOM.
 */
import { CLASSES, classesForCrop, type ClassId, type CropId } from '../data/catalog.js'
import { en } from '../locales/en.js'

/** Answers a tester can record besides the crop's own classes. */
export const EXTRA_ANSWERS = ['other', 'not_sure'] as const
export type Answer = ClassId | (typeof EXTRA_ANSWERS)[number]

export function answersForCrop(crop: CropId): Answer[] {
  return [...classesForCrop(crop), ...EXTRA_ANSWERS]
}

export function isAnswer(value: unknown): value is Answer {
  return typeof value === 'string' && ((CLASSES as readonly string[]).includes(value) || (EXTRA_ANSWERS as readonly string[]).includes(value))
}

export function comparisonPrompt(crop: CropId): string {
  const ids = classesForCrop(crop)
  const options = ids.map((id) => `- ${id}: ${en.diseases[id].name}`)
  const hasHealthy = ids.some((id) => id.endsWith('_healthy'))
  return [
    `This photo was taken in a farmer's field in India. The farmer says the crop is ${en.crops[crop]}.`,
    'Which one of these problems does the photo show? Choose exactly one id from the list.',
    ...options,
    hasHealthy
      ? '- other: a problem that is not in this list (for example insect damage or a nutrient shortage)'
      : '- other: anything not in this list, including a healthy leaf, insect damage or a nutrient shortage',
    '- not_sure: the photo is not clear enough to tell, or it does not show this crop',
    '',
    'Answer with the id on the first line. Then, in one or two sentences, say what you see in the photo that led to your answer.',
  ].join('\n')
}
