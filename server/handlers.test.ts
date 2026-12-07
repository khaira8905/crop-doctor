import { describe, expect, it } from 'vitest'
import { comparisonPrompt } from '../src/lib/fieldPrompt'
import { appAnswer, sampleFromCheck, summarise, toCsv, type FieldSample } from '../src/lib/fieldTest'
import { makeHandlers, type Deps } from './handlers'
import { memoryStore } from './store'

const CODE = 'test-code-123'
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200, 7)]).toString('base64')

function sample(over: Partial<FieldSample> = {}): FieldSample {
  return {
    ...sampleFromCheck({
      status: 'disease', crop: 'rice', top: { id: 'rice_blast', p: 0.61234 }, alternatives: [{ id: 'rice_brown_spot', p: 0.2 }],
      confidence: 'medium', similarity: 0.5, cropMass: 0.9,
    }, { id: crypto.randomUUID(), tester: 'Asha', place: 'Ludhiana, field 3', language: 'en', modelVersion: 'test' }),
    ...over,
  }
}

function setup(over: Partial<Deps> = {}) {
  const store = memoryStore()
  const deps: Deps = {
    fieldCode: () => CODE,
    storeConfigured: () => true,
    store: () => store,
    claude: () => async () => ({ class: 'rice_brown_spot', text: 'Oval brown spots.', confidence: 'medium', model: 'fake', at: 'now' }),
    ...over,
  }
  const h = makeHandlers(deps)
  const req = (method: string, path: string, body?: unknown, code: string | null = CODE) =>
    new Request(`http://test${path}`, {
      method,
      headers: { 'content-type': 'application/json', ...(code === null ? {} : { 'x-field-code': code }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  return { h, req, store }
}

describe('field-test API', () => {
  it('refuses requests without the right tester code', async () => {
    const { h, req } = setup()
    expect((await h.listSamples(req('GET', '/api/samples', undefined, 'wrong'))).status).toBe(401)
    expect((await h.listSamples(req('GET', '/api/samples', undefined, null))).status).toBe(401)
    expect((await h.addSample(req('POST', '/api/samples', { sample: sample(), photo: JPEG }, 'wrong'))).status).toBe(401)
  })

  it('says when the server is not set up', async () => {
    const { h, req } = setup({ fieldCode: () => undefined })
    expect((await h.listSamples(req('GET', '/api/samples'))).status).toBe(503)
    const health = await (await h.health(req('GET', '/api/health', undefined, null))).json()
    expect(health).toEqual({ ok: true, fieldTestReady: false })
  })

  it('stores a sample with its photo, once', async () => {
    const { h, req } = setup()
    const s = sample()
    expect((await h.addSample(req('POST', '/api/samples', { sample: s, photo: JPEG }))).status).toBe(201)
    expect((await h.addSample(req('POST', '/api/samples', { sample: s, photo: JPEG }))).status).toBe(201)
    const { samples } = await (await h.listSamples(req('GET', '/api/samples'))).json()
    expect(samples).toHaveLength(1)
    expect(samples[0]).toMatchObject({ id: s.id, crop: 'rice', app_class: 'rice_blast', app_confidence: 0.612, place: 'Ludhiana, field 3' })
    expect(samples[0].photo_url).toMatch(/^data:image\/jpeg;base64,/)
  })

  it('rejects bad samples and photos', async () => {
    const { h, req } = setup()
    const bad = async (body: unknown) => (await h.addSample(req('POST', '/api/samples', body))).status
    expect(await bad({ sample: sample({ crop: 'banana' as never }), photo: JPEG })).toBe(400)
    expect(await bad({ sample: sample({ app_class: 'wheat_rust' }), photo: JPEG })).toBe(400) // not a paddy class
    expect(await bad({ sample: sample({ id: 'x' }), photo: JPEG })).toBe(400)
    expect(await bad({ sample: sample(), photo: Buffer.from('not a jpeg at all, just text').toString('base64') })).toBe(400)
    expect(await bad({ sample: sample({ opinions: { neighbour: { class: '', text: '' } } as never }), photo: JPEG })).toBe(400)
  })

  it('records opinions without losing earlier ones, and asks Claude', async () => {
    const { h, req } = setup()
    const s = sample()
    await h.addSample(req('POST', '/api/samples', { sample: s, photo: JPEG }))
    const claude = await (await h.secondOpinion(req('POST', '/api/second-opinion', { id: s.id }))).json()
    expect(claude.opinion.class).toBe('rice_brown_spot')
    await h.updateSample(req('PATCH', `/api/samples?id=${s.id}`, { opinions: { farmer: { class: 'rice_blast', text: 'Neck is black' } } }))
    const res = await h.updateSample(req('PATCH', `/api/samples?id=${s.id}`, {
      opinions: { expert: { class: 'rice_brown_spot', text: 'Dealer, 20 years' } }, confirmed_class: 'rice_brown_spot', confirmed_by: 'KVK',
    }))
    const { sample: saved } = await res.json()
    expect(Object.keys(saved.opinions).sort()).toEqual(['claude_auto', 'expert', 'farmer'])
    expect(saved.confirmed_class).toBe('rice_brown_spot')
    expect((await h.updateSample(req('PATCH', `/api/samples?id=${s.id}`, { app_class: 'rice_blast' }))).status).toBe(400)
    expect((await h.updateSample(req('PATCH', `/api/samples?id=${crypto.randomUUID()}`, { notes: 'x' }))).status).toBe(404)
  })

  it('explains when Claude is not set up', async () => {
    const { h, req } = setup({ claude: () => null })
    expect((await h.secondOpinion(req('POST', '/api/second-opinion', { id: crypto.randomUUID() }))).status).toBe(501)
  })
})

describe('comparing answers', () => {
  it('counts agreement with the confirmed answer per source', () => {
    const a = sample({ confirmed_class: 'rice_blast', opinions: { farmer: { class: 'rice_blast', text: '' }, chatgpt: { class: 'rice_brown_spot', text: '' } } })
    const b = sample({ app_status: 'unsure', confirmed_class: 'rice_brown_spot', opinions: { chatgpt: { class: 'rice_brown_spot', text: '' } } })
    const c = sample() // not confirmed yet: not counted
    const { confirmed, total, scores } = summarise([a, b, c])
    expect([confirmed, total]).toEqual([2, 3])
    const by = Object.fromEntries(scores.map((s) => [s.source, s]))
    expect(by.app).toMatchObject({ answered: 1, agreed: 1, noAnswer: 1 })
    expect(by.chatgpt).toMatchObject({ answered: 2, agreed: 1 })
    expect(by.farmer).toMatchObject({ answered: 1, agreed: 1, noAnswer: 1 })
    expect(appAnswer({ app_status: 'not_this_crop', app_class: null })).toBeNull()
    expect(appAnswer({ app_status: 'not_detected', app_class: 'orange_citrus_greening' })).toBe('other') // "no sign of greening"
  })

  it('exports a spreadsheet with quoted text', () => {
    const csv = toCsv([sample({ notes: 'said "spray", then left', opinions: { expert: { class: 'rice_blast', text: 'yes, blast' } } })])
    const [header, row] = csv.trim().split('\r\n')
    expect(header.split(',')).toContain('expert')
    expect(row).toContain('"said ""spray"", then left"')
    expect(row).toContain('"rice_blast: yes, blast"')
  })

  it('asks other AI models the same question, with only this crop\'s answers', () => {
    const p = comparisonPrompt('wheat')
    expect(p).toContain('wheat_rust')
    expect(p).toContain('not_sure')
    expect(p).not.toContain('rice_blast')
    expect(comparisonPrompt('orange')).toContain('including a healthy leaf') // no healthy option for orange
  })
})
