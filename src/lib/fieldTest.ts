/**
 * Field test mode: save a checked photo with the app's answer, collect what the farmer, an expert
 * and other AI models said about the same photo, and compare them.
 *
 * Samples are first kept on the phone (IndexedDB "outbox"), so a field visit without signal loses
 * nothing; they are sent to the server (/api/samples, stored in Supabase) when there is a
 * connection. The server only accepts requests that carry the tester code.
 */
import type { ClassId, CropId } from '../data/catalog'
import type { Diagnosis, Scored, Status } from './diagnose'
import type { Answer } from './fieldPrompt'

export const OPINION_SOURCES = ['farmer', 'expert', 'chatgpt', 'astra', 'claude'] as const
export type OpinionSource = (typeof OPINION_SOURCES)[number]

export interface Opinion {
  class: Answer | ''
  text: string
  /** Only for the automatic Claude answer. */
  confidence?: string
  model?: string
  at?: string
}

export type Opinions = Partial<Record<OpinionSource | 'claude_auto', Opinion>>

/** One field sample, as stored in the Supabase table field_samples. */
export interface FieldSample {
  id: string
  checked_at: string
  tester: string
  place: string
  latitude: number | null
  longitude: number | null
  crop: CropId
  app_status: Status
  app_class: ClassId | null
  app_confidence: number | null
  app_alternatives: Scored[]
  model_version: string
  language: string
  opinions: Opinions
  confirmed_class: Answer | null
  confirmed_by: string
  notes: string
  /** Set by the server when listing: a link to the photo that works for one hour. */
  photo_url?: string | null
  created_at?: string
}

export interface FieldSettings {
  code: string
  tester: string
}

const SETTINGS_KEY = 'crop-doctor:field-test'

export function loadFieldSettings(): FieldSettings | null {
  try {
    const s = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? 'null') as FieldSettings | null
    return s && typeof s.code === 'string' && s.code ? s : null
  } catch {
    return null
  }
}

export function saveFieldSettings(s: FieldSettings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s))
}

export function clearFieldSettings() {
  localStorage.removeItem(SETTINGS_KEY)
}

export function sampleFromCheck(d: Diagnosis, extra: {
  id: string
  tester: string
  place: string
  latitude?: number | null
  longitude?: number | null
  language: string
  modelVersion: string
  at?: Date
}): FieldSample {
  // An answer for another crop than the one picked counts as "not this crop" for the picked crop:
  // the field test measures the check for the crop the tester says it is.
  if (d.pickedCrop) d = { ...d, crop: d.pickedCrop, status: 'not_this_crop', top: null, alternatives: [], pickedCrop: undefined }
  return {
    id: extra.id,
    checked_at: (extra.at ?? new Date()).toISOString(),
    tester: extra.tester.slice(0, 80),
    place: extra.place.slice(0, 200),
    latitude: extra.latitude ?? null,
    longitude: extra.longitude ?? null,
    crop: d.crop,
    app_status: d.status,
    app_class: d.top?.id ?? null,
    app_confidence: d.top ? Math.round(d.top.p * 1000) / 1000 : null,
    app_alternatives: d.alternatives.map((a) => ({ id: a.id, p: Math.round(a.p * 1000) / 1000 })),
    model_version: extra.modelVersion,
    language: extra.language,
    opinions: {},
    confirmed_class: null,
    confirmed_by: '',
    notes: '',
  }
}

/**
 * The app's answer, as comparable to an opinion: null when it gave none ("not sure", "other crop").
 * "No sign of <disease>" (crops checked for one disease only) counts as "other".
 */
export function appAnswer(s: Pick<FieldSample, 'app_status' | 'app_class'>): Answer | null {
  if (s.app_status === 'not_detected') return 'other'
  return s.app_status === 'disease' || s.app_status === 'healthy' ? s.app_class : null
}

export interface SourceScore {
  source: 'app' | OpinionSource | 'claude_auto'
  /** Samples with a confirmed answer where this source gave an answer. */
  answered: number
  agreed: number
  /** Samples with a confirmed answer where this source gave none. */
  noAnswer: number
}

/** How often each source agreed with the confirmed answer. */
export function summarise(samples: FieldSample[]): { confirmed: number; total: number; scores: SourceScore[] } {
  const done = samples.filter((s) => s.confirmed_class)
  const sources: SourceScore['source'][] = ['app', ...OPINION_SOURCES, 'claude_auto']
  const scores = sources.map((source) => {
    let answered = 0
    let agreed = 0
    let noAnswer = 0
    for (const s of done) {
      const a = source === 'app' ? appAnswer(s) : s.opinions[source]?.class || null
      if (!a || a === 'not_sure') {
        noAnswer += 1
        continue
      }
      answered += 1
      if (a === s.confirmed_class) agreed += 1
    }
    return { source, answered, agreed, noAnswer }
  })
  return { confirmed: done.length, total: samples.length, scores }
}

const CSV_COLUMNS = [
  'id', 'checked_at', 'tester', 'place', 'latitude', 'longitude', 'crop', 'app_status', 'app_class',
  'app_confidence', ...OPINION_SOURCES, 'claude_auto', 'confirmed_class', 'confirmed_by', 'notes', 'model_version',
] as const

function cell(v: unknown): string {
  const s = v == null ? '' : String(v)
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/** A spreadsheet of all samples (opinions as "class: text"). */
export function toCsv(samples: FieldSample[]): string {
  const lines = [CSV_COLUMNS.join(',')]
  for (const s of samples) {
    lines.push(CSV_COLUMNS.map((c) => {
      if ((OPINION_SOURCES as readonly string[]).includes(c) || c === 'claude_auto') {
        const o = s.opinions[c as OpinionSource]
        return cell(o ? [o.class, o.text].filter(Boolean).join(': ') : '')
      }
      return cell(s[c as keyof FieldSample])
    }).join(','))
  }
  return lines.join('\r\n') + '\r\n'
}

// ---------------------------------------------------------------------------------------------
// Talking to the server

export class FieldApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

async function call<T>(code: string, path: string, init: RequestInit = {}, fetchImpl: typeof fetch = fetch): Promise<T> {
  const res = await fetchImpl(path, {
    ...init,
    headers: { 'content-type': 'application/json', 'x-field-code': code, ...(init.headers ?? {}) },
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new FieldApiError(res.status, (body as { error?: string }).error ?? `HTTP ${res.status}`)
  return body as T
}

export function fetchSamples(code: string, fetchImpl?: typeof fetch) {
  return call<{ samples: FieldSample[] }>(code, '/api/samples', {}, fetchImpl).then((r) => r.samples)
}

export function saveSample(code: string, id: string, patch: Partial<Pick<FieldSample, 'opinions' | 'confirmed_class' | 'confirmed_by' | 'notes' | 'place'>>, fetchImpl?: typeof fetch) {
  return call<{ sample: FieldSample }>(code, `/api/samples?id=${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(patch) }, fetchImpl)
    .then((r) => r.sample)
}

export function askClaude(code: string, id: string, fetchImpl?: typeof fetch) {
  return call<{ opinion: Opinion }>(code, '/api/second-opinion', { method: 'POST', body: JSON.stringify({ id }) }, fetchImpl)
    .then((r) => r.opinion)
}

export function serverStatus(code: string, fetchImpl?: typeof fetch) {
  return call<{ ok: boolean; storage: boolean; claude: boolean }>(code, '/api/health', {}, fetchImpl)
}

export async function blobToBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(s)
}

/** A JPEG of the photo for upload, at most `max` pixels on the longer side (camera EXIF is dropped). */
export async function photoForUpload(photo: Blob, max = 1280): Promise<Blob> {
  const bitmap = await createImageBitmap(photo, { imageOrientation: 'from-image' }).catch(() => createImageBitmap(photo))
  try {
    const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height))
    const canvas = new OffscreenCanvas(Math.round(bitmap.width * scale), Math.round(bitmap.height * scale))
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    return await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.85 })
  } finally {
    bitmap.close()
  }
}

// ---------------------------------------------------------------------------------------------
// Outbox: samples waiting to be sent, kept in IndexedDB (photos are too big for localStorage)

export interface OutboxItem {
  sample: FieldSample
  photo: Blob
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('crop-doctor-field', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('outbox', { keyPath: 'sample.id' })
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function withStore<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb()
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction('outbox', mode)
      const req = run(tx.objectStore('outbox'))
      tx.oncomplete = () => resolve(req.result)
      tx.onerror = () => reject(tx.error)
      tx.onabort = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}

export function queueSample(sample: FieldSample, photo: Blob) {
  return withStore('readwrite', (s) => s.put({ sample, photo } satisfies OutboxItem))
}

export function pendingSamples(): Promise<OutboxItem[]> {
  return withStore('readonly', (s) => s.getAll() as IDBRequest<OutboxItem[]>)
}

function removeQueued(id: string) {
  return withStore('readwrite', (s) => s.delete(id))
}

let uploading: Promise<{ sent: number; left: number; error?: string }> | null = null

/** Send every waiting sample. Safe to call often: only one upload runs at a time. */
export function uploadPending(code: string, fetchImpl?: typeof fetch) {
  uploading ??= (async () => {
    let sent = 0
    let error: string | undefined
    const items = await pendingSamples()
    for (const item of items) {
      try {
        await call(code, '/api/samples', {
          method: 'POST',
          body: JSON.stringify({ sample: item.sample, photo: await blobToBase64(item.photo) }),
        }, fetchImpl)
        await removeQueued(item.sample.id)
        sent += 1
      } catch (err) {
        error = err instanceof Error ? err.message : String(err)
        if (err instanceof FieldApiError && err.status === 400) continue // a bad sample must not block the rest
        break // offline or server problem: try again later
      }
    }
    return { sent, left: (await pendingSamples()).length, error }
  })().finally(() => {
    uploading = null
  })
  return uploading
}
