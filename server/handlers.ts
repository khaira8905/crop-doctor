/**
 * The field-test API. Every request must carry the tester code (header x-field-code), which is
 * compared with FIELD_TEST_CODE on the server. The secret Supabase key and the Claude API key stay
 * on the server.
 *
 *   GET   /api/health                  is the server set up? (details only with the code)
 *   GET   /api/samples                 the latest 500 samples, with photo links valid for an hour
 *   POST  /api/samples                 {sample, photo (base64 JPEG)}  -> 201 {id}
 *   PATCH /api/samples?id=...          {opinions?, confirmed_class?, confirmed_by?, notes?, place?}
 *   POST  /api/second-opinion          {id}  -> {opinion}  (asks Claude; needs ANTHROPIC_API_KEY)
 */
import { createHash, timingSafeEqual } from 'node:crypto'
import type { CropId } from '../src/data/catalog.js'
import type { Opinion } from '../src/lib/fieldTest.js'
import { HttpError } from './claude.js'
import type { SampleStore } from './store.js'
import { parsePatch, parsePhoto, parseSample } from './validate.js'

export interface Deps {
  fieldCode(): string | undefined
  storeConfigured(): boolean
  store(): SampleStore
  /** null when Claude is not set up. */
  claude(): ((photo: Uint8Array, crop: CropId) => Promise<Opinion>) | null
}

const json = (status: number, body: unknown) =>
  Response.json(body, { status, headers: { 'cache-control': 'no-store' } })

async function body(req: Request): Promise<unknown> {
  try {
    return await req.json()
  } catch {
    return undefined
  }
}

function sameCode(given: string, expected: string): boolean {
  const a = createHash('sha256').update(given).digest()
  const b = createHash('sha256').update(expected).digest()
  return timingSafeEqual(a, b)
}

export function makeHandlers(deps: Deps) {
  /** null when the request may go on, else the answer to send. */
  function authorise(req: Request): Response | null {
    const expected = deps.fieldCode()
    if (!expected) return json(503, { error: 'Field test is not set up on the server (FIELD_TEST_CODE is missing).' })
    if (!sameCode(req.headers.get('x-field-code') ?? '', expected)) return json(401, { error: 'Wrong tester code.' })
    return null
  }

  async function guarded(run: () => Promise<Response>): Promise<Response> {
    try {
      return await run()
    } catch (err) {
      if (err instanceof HttpError) return json(err.status, { error: err.message })
      console.error(err)
      return json(500, { error: err instanceof Error ? err.message : 'Server error' })
    }
  }

  const store = () => {
    if (!deps.storeConfigured()) throw new HttpError(503, 'Storage is not set up on the server (SUPABASE_URL and SUPABASE_SECRET_KEY).')
    return deps.store()
  }

  async function health(req: Request): Promise<Response> {
    const ready = Boolean(deps.fieldCode()) && deps.storeConfigured()
    if (!req.headers.get('x-field-code')) return json(200, { ok: true, fieldTestReady: ready })
    const denied = authorise(req)
    if (denied) return denied
    return json(200, { ok: true, fieldTestReady: ready, storage: deps.storeConfigured(), claude: deps.claude() !== null })
  }

  async function listSamples(req: Request) {
    return authorise(req) ?? guarded(async () => json(200, { samples: await store().list(500) }))
  }

  async function addSample(req: Request) {
    return authorise(req) ?? guarded(async () => {
      const b = (await body(req)) as { sample?: unknown; photo?: unknown } | undefined
      const sample = parseSample(b?.sample)
      if (!sample.ok) return json(400, { error: sample.error })
      const photo = parsePhoto(b?.photo)
      if (!photo.ok) return json(400, { error: photo.error })
      await store().add(sample.value, photo.value)
      return json(201, { id: sample.value.id })
    })
  }

  async function updateSample(req: Request) {
    return authorise(req) ?? guarded(async () => {
      const id = new URL(req.url).searchParams.get('id') ?? ''
      const patch = parsePatch(await body(req))
      if (!patch.ok) return json(400, { error: patch.error })
      const current = await store().get(id)
      if (!current) return json(404, { error: 'No such sample.' })
      const change = { ...patch.value }
      // Merge opinions so an edit never drops the automatic Claude answer or another source.
      if (change.opinions) change.opinions = { ...current.opinions, ...change.opinions }
      const sample = await store().update(id, change)
      return json(200, { sample })
    })
  }

  async function secondOpinion(req: Request) {
    return authorise(req) ?? guarded(async () => {
      const ask = deps.claude()
      if (!ask) return json(501, { error: 'Claude is not set up on the server (ANTHROPIC_API_KEY is missing).' })
      const id = ((await body(req)) as { id?: unknown } | undefined)?.id
      if (typeof id !== 'string') return json(400, { error: 'id is required' })
      const sample = await store().get(id)
      if (!sample) return json(404, { error: 'No such sample.' })
      const photo = sample.photo_path ? await store().photo(sample.photo_path) : null
      if (!photo) return json(409, { error: 'This sample has no photo on the server yet.' })
      const opinion = await ask(photo, sample.crop)
      await store().update(id, { opinions: { ...sample.opinions, claude_auto: opinion } })
      return json(200, { opinion })
    })
  }

  const notAllowed = () => json(405, { error: 'Method not allowed' })
  return { health, listSamples, addSample, updateSample, secondOpinion, notAllowed }
}
