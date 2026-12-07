/**
 * Runs the crop disease model on the phone with onnxruntime-web (WebAssembly).
 * No photo leaves the device. The model, its metadata and the runtime are cached
 * by the service worker, so this works offline after the first visit.
 */
import type { InferenceSession, Tensor } from 'onnxruntime-web'
import type { ModelMeta, PhotoCheck } from './diagnose'

const BASE = import.meta.env.BASE_URL
const MODEL_URL = `${BASE}model/crop-disease.onnx`
const META_URL = `${BASE}model/meta.json`

/**
 * Download a file, trying up to three times. On the first visit the service worker may be saving
 * the same large file for offline use at the same moment, and the browser can then fail the
 * page's download ("Failed to fetch"); patchy mobile data fails too. Later tries skip the
 * browser's own cache.
 */
async function fetchBytes(url: string, tries = 3): Promise<Uint8Array> {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, i === 0 ? {} : { cache: 'no-store' })
      if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`)
      return new Uint8Array(await r.arrayBuffer())
    } catch (err) {
      if (i + 1 >= tries) throw err
      await new Promise((done) => setTimeout(done, 500 * (i + 1)))
    }
  }
}

let ready: Promise<{ session: InferenceSession; meta: ModelMeta; ort: typeof import('onnxruntime-web') }> | null = null

export function loadModel() {
  if (!ready) {
    ready = (async () => {
      // The WebAssembly runtime is bundled by Vite as an asset, so it is precached with the app.
      const ort = await import('onnxruntime-web/wasm')
      // One thread: multi-threading needs cross-origin isolation headers that many hosts lack.
      ort.env.wasm.numThreads = 1
      const [metaBytes, modelBytes] = await Promise.all([fetchBytes(META_URL), fetchBytes(MODEL_URL)])
      const meta = JSON.parse(new TextDecoder().decode(metaBytes)) as ModelMeta
      const session = await ort.InferenceSession.create(modelBytes, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' })
      return { session, meta, ort: ort as unknown as typeof import('onnxruntime-web') }
    })()
    ready.catch(() => {
      ready = null // allow a retry after a failure
    })
  }
  return ready
}

/** Decode a photo with its camera orientation applied. */
async function decode(file: Blob): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    return await createImageBitmap(file)
  }
}

/**
 * Two views of the photo, packed as one NCHW batch: the centre square (short side resized
 * to `resize`, centre `size`×`size` crop, as in training) and its mirror image.
 * Also returns the contrast of the centre square (standard deviation of brightness, 0–1):
 * a plain or black photo has almost none, and the model should not be asked about it.
 */
export function photoBatch(bitmap: ImageBitmap, meta: ModelMeta): { tensor: Float32Array; contrast: number } {
  const { size, resize, mean, std } = meta.input
  const side = (Math.min(bitmap.width, bitmap.height) * size) / resize
  const sx = (bitmap.width - side) / 2
  const sy = (bitmap.height - side) / 2
  const canvas = new OffscreenCanvas(size, size)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('canvas not available')
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  const plane = size * size
  const out = new Float32Array(2 * 3 * plane)
  let contrast = 0
  for (let view = 0; view < 2; view++) {
    ctx.setTransform(view === 1 ? -1 : 1, 0, 0, 1, view === 1 ? size : 0, 0)
    ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, size, size)
    const { data } = ctx.getImageData(0, 0, size, size)
    const o = view * 3 * plane
    for (let i = 0; i < plane; i++) {
      out[o + i] = (data[i * 4] / 255 - mean[0]) / std[0]
      out[o + plane + i] = (data[i * 4 + 1] / 255 - mean[1]) / std[1]
      out[o + 2 * plane + i] = (data[i * 4 + 2] / 255 - mean[2]) / std[2]
    }
    if (view === 0) contrast = brightnessSpread(data)
  }
  return { tensor: out, contrast }
}

/** Standard deviation of brightness (0–1) of RGBA pixel data. */
export function brightnessSpread(rgba: ArrayLike<number>): number {
  let sum = 0
  let sq = 0
  const n = rgba.length / 4
  for (let i = 0; i < rgba.length; i += 4) {
    const y = (0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2]) / 255
    sum += y
    sq += y * y
  }
  const m = sum / n
  return Math.sqrt(Math.max(0, sq / n - m * m))
}

export interface RawResult {
  probs: Float32Array
  similarity: number
  /** Contrast of the photo (0–1), see photoBatch. */
  contrast: number
  /** Is it a crop leaf at all, and what else it looks like (models with a photo check only). */
  check?: PhotoCheck
  meta: ModelMeta
}

/** Average the scores of the views (test-time augmentation: +1–2 points on field photos). */
export function averageViews(probs: Float32Array, sims: Float32Array, classes: number): { probs: Float32Array; similarity: number } {
  const views = sims.length
  const avg = new Float32Array(classes)
  for (let v = 0; v < views; v++) for (let c = 0; c < classes; c++) avg[c] += probs[v * classes + c] / views
  let similarity = 0
  for (let v = 0; v < views; v++) similarity += sims[v] / views
  return { probs: avg, similarity }
}

function mean(xs: Float32Array): number {
  let sum = 0
  for (const x of xs) sum += x
  return sum / xs.length
}

export async function analyse(photo: Blob): Promise<RawResult> {
  const { session, meta, ort } = await loadModel()
  const bitmap = await decode(photo)
  try {
    const { tensor, contrast } = photoBatch(bitmap, meta)
    const input = new ort.Tensor('float32', tensor, [2, 3, meta.input.size, meta.input.size]) as Tensor
    const out = await session.run({ [meta.input.name]: input })
    const { probs, similarity } = averageViews(
      out[meta.outputs.probs].data as Float32Array,
      out[meta.outputs.similarity].data as Float32Array,
      meta.classes.length,
    )
    const { leaf, objects } = meta.outputs
    let check: PhotoCheck | undefined
    if (leaf && out[leaf]) {
      const groups = meta.objectGroups?.length ?? 0
      check = {
        leaf: mean(out[leaf].data as Float32Array),
        objects: objects && out[objects] && groups ? averageViews(out[objects].data as Float32Array, new Float32Array(2), groups).probs : undefined,
      }
    }
    return { probs, similarity, contrast, check, meta }
  } finally {
    bitmap.close()
  }
}

/** A small JPEG preview of the photo for the history list. */
export async function thumbnail(photo: Blob, max = 160): Promise<string> {
  const bitmap = await decode(photo)
  try {
    const scale = max / Math.max(bitmap.width, bitmap.height)
    const w = Math.max(1, Math.round(bitmap.width * scale))
    const h = Math.max(1, Math.round(bitmap.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, w, h)
    return canvas.toDataURL('image/jpeg', 0.7)
  } finally {
    bitmap.close()
  }
}
