/** Checks on what the browser sends to /api/samples. Nothing here touches the network. */
import { CLASSES, CROP_EMOJI, DISEASES, type ClassId, type CropId } from '../src/data/catalog.js'
import { isAnswer } from '../src/lib/fieldPrompt.js'
import { OPINION_SOURCES, type FieldSample, type Opinions } from '../src/lib/fieldTest.js'

export type Result<T> = { ok: true; value: T } | { ok: false; error: string }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const STATUSES = ['disease', 'healthy', 'unsure', 'not_this_crop', 'not_detected', 'not_a_crop']
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isClass = (v: unknown): v is ClassId => typeof v === 'string' && (CLASSES as readonly string[]).includes(v)
const text = (v: unknown, max: number) => (v === undefined || v === null ? '' : typeof v === 'string' && v.length <= max ? v : null)

/** A row for the table, without the server's own columns (created_at, updated_at, photo_path). */
export type SampleRow = Omit<FieldSample, 'photo_url' | 'created_at'>

export function parseOpinions(v: unknown): Result<Opinions> {
  if (!isObj(v)) return { ok: false, error: 'opinions must be an object' }
  const out: Opinions = {}
  for (const [key, o] of Object.entries(v)) {
    if (!(OPINION_SOURCES as readonly string[]).includes(key)) return { ok: false, error: `unknown opinion source: ${key}` }
    if (!isObj(o)) return { ok: false, error: `opinion ${key} must be an object` }
    const t = text(o.text, 2000)
    if (t === null) return { ok: false, error: `opinion ${key}: text too long` }
    if (o.class !== '' && o.class !== undefined && !isAnswer(o.class)) return { ok: false, error: `opinion ${key}: unknown class` }
    out[key as keyof Opinions] = { class: (o.class ?? '') as '', text: t }
  }
  return { ok: true, value: out }
}

export function parseSample(v: unknown): Result<SampleRow> {
  if (!isObj(v)) return { ok: false, error: 'sample must be an object' }
  const fail = (error: string): Result<SampleRow> => ({ ok: false, error })
  if (typeof v.id !== 'string' || !UUID.test(v.id)) return fail('id must be a UUID')
  if (typeof v.checked_at !== 'string' || Number.isNaN(Date.parse(v.checked_at))) return fail('checked_at must be a date')
  if (typeof v.crop !== 'string' || !(v.crop in CROP_EMOJI)) return fail('unknown crop')
  const crop = v.crop as CropId
  if (typeof v.app_status !== 'string' || !STATUSES.includes(v.app_status)) return fail('unknown app_status')
  if (v.app_class !== null && !(isClass(v.app_class) && DISEASES[v.app_class].crop === crop)) return fail('app_class is not a class of this crop')
  if (v.app_confidence !== null && !(typeof v.app_confidence === 'number' && v.app_confidence >= 0 && v.app_confidence <= 1)) return fail('app_confidence must be 0-1')
  const alts = v.app_alternatives
  if (!Array.isArray(alts) || alts.length > 10 || !alts.every((a) => isObj(a) && isClass(a.id) && typeof a.p === 'number' && a.p >= 0 && a.p <= 1)) {
    return fail('app_alternatives must be a short list of {id, p}')
  }
  const coord = (c: unknown, lim: number) => (c === null || c === undefined ? null : typeof c === 'number' && Math.abs(c) <= lim ? c : undefined)
  const latitude = coord(v.latitude, 90)
  const longitude = coord(v.longitude, 180)
  if (latitude === undefined || longitude === undefined) return fail('bad latitude or longitude')
  const tester = text(v.tester, 80)
  const place = text(v.place, 200)
  const model = text(v.model_version, 80)
  const language = text(v.language, 10)
  const confirmedBy = text(v.confirmed_by, 200)
  const notes = text(v.notes, 4000)
  if ([tester, place, model, language, confirmedBy, notes].includes(null)) return fail('a text field is too long')
  if (v.confirmed_class !== null && v.confirmed_class !== undefined && !isAnswer(v.confirmed_class)) return fail('unknown confirmed_class')
  const opinions = parseOpinions(v.opinions ?? {})
  if (!opinions.ok) return opinions
  return {
    ok: true,
    value: {
      id: v.id.toLowerCase(),
      checked_at: new Date(v.checked_at).toISOString(),
      tester: tester!, place: place!, latitude, longitude, crop,
      app_status: v.app_status as SampleRow['app_status'],
      app_class: v.app_class as ClassId | null,
      app_confidence: v.app_confidence as number | null,
      app_alternatives: alts as SampleRow['app_alternatives'],
      model_version: model!, language: language!,
      opinions: opinions.value,
      confirmed_class: (v.confirmed_class ?? null) as SampleRow['confirmed_class'],
      confirmed_by: confirmedBy!, notes: notes!,
    },
  }
}

/** Decode the photo: base64 JPEG, at most 5 MB. */
export function parsePhoto(v: unknown): Result<Uint8Array> {
  if (typeof v !== 'string' || v.length > Math.ceil(MAX_PHOTO_BYTES / 3) * 4 + 4) return { ok: false, error: 'photo must be a base64 JPEG of at most 5 MB' }
  const bytes = new Uint8Array(Buffer.from(v, 'base64'))
  if (bytes.length < 100 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) return { ok: false, error: 'photo is not a JPEG' }
  return { ok: true, value: bytes }
}

export type SamplePatch = Partial<Pick<SampleRow, 'opinions' | 'confirmed_class' | 'confirmed_by' | 'notes' | 'place'>>

export function parsePatch(v: unknown): Result<SamplePatch> {
  if (!isObj(v)) return { ok: false, error: 'body must be an object' }
  const out: SamplePatch = {}
  for (const key of Object.keys(v)) {
    if (!['opinions', 'confirmed_class', 'confirmed_by', 'notes', 'place'].includes(key)) return { ok: false, error: `cannot change ${key}` }
  }
  if (v.opinions !== undefined) {
    const o = parseOpinions(v.opinions)
    if (!o.ok) return o
    out.opinions = o.value
  }
  if (v.confirmed_class !== undefined) {
    if (v.confirmed_class !== null && !isAnswer(v.confirmed_class)) return { ok: false, error: 'unknown confirmed_class' }
    out.confirmed_class = v.confirmed_class
  }
  for (const [key, max] of [['confirmed_by', 200], ['notes', 4000], ['place', 200]] as const) {
    if (v[key] === undefined) continue
    const t = text(v[key], max)
    if (t === null) return { ok: false, error: `${key} is too long` }
    out[key] = t
  }
  return { ok: true, value: out }
}
