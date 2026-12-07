/** Where field samples live: Supabase (table field_samples, private bucket field-photos). */
import { createClient } from '@supabase/supabase-js'
import type { SampleRow } from './validate.js'

export interface StoredSample extends SampleRow {
  photo_path: string | null
  created_at: string
  updated_at: string
}

export interface ListedSample extends StoredSample {
  /** A link to the photo that works for one hour. */
  photo_url: string | null
}

export interface SampleStore {
  /** Save a new sample and its photo. Sending the same sample again changes nothing. */
  add(row: SampleRow, photo: Uint8Array): Promise<void>
  list(limit: number): Promise<ListedSample[]>
  get(id: string): Promise<StoredSample | null>
  update(id: string, patch: Partial<SampleRow>): Promise<StoredSample | null>
  photo(path: string): Promise<Uint8Array | null>
}

const TABLE = 'field_samples'
const BUCKET = 'field-photos'

export function photoPath(row: Pick<SampleRow, 'id' | 'checked_at'>): string {
  return `${row.checked_at.slice(0, 7)}/${row.id}.jpg`
}

/** Uses the project's secret (service role) key, so it must only ever run on the server. */
export function supabaseStore(url: string, secretKey: string): SampleStore {
  const db = createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } })
  const fail = (what: string, error: { message: string }) => new Error(`${what}: ${error.message}`)
  return {
    async add(row, photo) {
      const path = photoPath(row)
      const up = await db.storage.from(BUCKET).upload(path, photo, { contentType: 'image/jpeg', upsert: true })
      if (up.error) throw fail('photo upload', up.error)
      // ignoreDuplicates: a sample sent twice keeps the opinions added since the first time.
      const { error } = await db.from(TABLE).upsert({ ...row, photo_path: path }, { onConflict: 'id', ignoreDuplicates: true })
      if (error) throw fail('save sample', error)
    },
    async list(limit) {
      const { data, error } = await db.from(TABLE).select('*').order('created_at', { ascending: false }).limit(limit)
      if (error) throw fail('list samples', error)
      const rows = (data ?? []) as StoredSample[]
      const paths = rows.map((r) => r.photo_path).filter((p): p is string => Boolean(p))
      const urls = new Map<string, string>()
      if (paths.length) {
        const signed = await db.storage.from(BUCKET).createSignedUrls(paths, 3600)
        if (signed.error) throw fail('photo links', signed.error)
        for (const s of signed.data ?? []) if (s.path && s.signedUrl) urls.set(s.path, s.signedUrl)
      }
      return rows.map((r) => ({ ...r, photo_url: (r.photo_path && urls.get(r.photo_path)) || null }))
    },
    async get(id) {
      const { data, error } = await db.from(TABLE).select('*').eq('id', id).maybeSingle()
      if (error) throw fail('read sample', error)
      return (data as StoredSample | null) ?? null
    },
    async update(id, patch) {
      const { data, error } = await db.from(TABLE).update(patch).eq('id', id).select('*').maybeSingle()
      if (error) throw fail('update sample', error)
      return (data as StoredSample | null) ?? null
    },
    async photo(path) {
      const { data, error } = await db.storage.from(BUCKET).download(path)
      if (error) return null
      return new Uint8Array(await data.arrayBuffer())
    },
  }
}

/** Keeps samples in memory: for local testing only (FIELD_STORE=memory). */
export function memoryStore(): SampleStore {
  const rows = new Map<string, StoredSample>()
  const photos = new Map<string, Uint8Array>()
  return {
    async add(row, photo) {
      if (rows.has(row.id)) return
      const now = new Date().toISOString()
      const path = photoPath(row)
      photos.set(path, photo)
      rows.set(row.id, { ...structuredClone(row), photo_path: path, created_at: now, updated_at: now })
    },
    async list(limit) {
      return [...rows.values()].reverse().slice(0, limit).map((r) => ({
        ...structuredClone(r),
        photo_url: r.photo_path ? `data:image/jpeg;base64,${Buffer.from(photos.get(r.photo_path)!).toString('base64')}` : null,
      }))
    },
    async get(id) {
      const r = rows.get(id)
      return r ? structuredClone(r) : null
    },
    async update(id, patch) {
      const r = rows.get(id)
      if (!r) return null
      const next = { ...r, ...structuredClone(patch), updated_at: new Date().toISOString() }
      rows.set(id, next)
      return structuredClone(next)
    },
    async photo(path) {
      return photos.get(path) ?? null
    },
  }
}
