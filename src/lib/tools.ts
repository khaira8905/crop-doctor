import { DISEASES, NUTRIENT_SPRAYS, type ProductId, type Spray } from '../data/catalog'

/* ================================================================== */
/* Spray calculator                                                    */
/* ================================================================== */

/** Common advice on labels in India: 150 to 200 litres of spray water per acre. */
export const WATER_PER_ACRE = 200
export const ACRES_PER_HECTARE = 2.471
export const TANK_SIZES = [15, 16, 20] as const

export type AreaUnit = 'acre' | 'hectare'

export interface PlanInput {
  /** Grams or millilitres of product per litre of water. */
  dosePerLitre: number
  tankLitres: number
  mode: 'tanks' | 'area'
  tanks: number
  area: number
  areaUnit: AreaUnit
  waterPerAcre: number
}

export interface Plan {
  tanks: number
  waterLitres: number
  perTank: number
  total: number
}

/**
 * How much to mix. By field size, the water is rounded up to whole tanks, and the total is
 * what those full tanks need, since that is what the farmer actually mixes.
 */
export function sprayPlan(p: PlanInput): Plan {
  const perTank = p.dosePerLitre * p.tankLitres
  let tanks: number
  if (p.mode === 'tanks') {
    tanks = Math.max(0, Math.round(p.tanks))
  } else {
    const acres = p.areaUnit === 'hectare' ? p.area * ACRES_PER_HECTARE : p.area
    const water = Math.max(0, acres) * p.waterPerAcre
    // A tiny tolerance so 3.0000001 tanks (float error) is not rounded up to 4.
    tanks = water > 0 ? Math.ceil(water / p.tankLitres - 1e-9) : 0
  }
  return { tanks, waterLitres: tanks * p.tankLitres, perTank, total: perTank * tanks }
}

/** Every product the app recommends, with the first dose it is recommended at. */
export function productDefaults(): Map<ProductId, Spray> {
  const out = new Map<ProductId, Spray>()
  for (const d of Object.values(DISEASES)) for (const s of d.sprays) if (!out.has(s.product)) out.set(s.product, s)
  for (const list of Object.values(NUTRIENT_SPRAYS)) for (const s of list) if (!out.has(s.product)) out.set(s.product, s)
  return out
}

/* ================================================================== */
/* Spray weather                                                       */
/* ================================================================== */

export interface Hour {
  /** Local time, as Open-Meteo gives it with timezone=auto (no offset). */
  time: string
  rainProb: number
  rainMm: number
  windKmh: number
  tempC: number
  isDay: boolean
}

export type Verdict = 'good' | 'caution' | 'bad' | 'night'
export type Reason = 'rain' | 'wind' | 'hot' | 'fine' | 'night'

export interface RatedHour extends Hour {
  verdict: Verdict
  reason: Reason
}

/** Hours a spray needs to dry on the leaf before rain stops washing it off. */
export const RAIN_FREE_HOURS = 4

/**
 * Rate each hour for spraying. Rain counts over the hour and the next three, since the spray
 * has to dry; strong wind makes it drift; great heat dries it before it works and can scorch leaves.
 */
export function rateHours(hours: Hour[]): RatedHour[] {
  return hours.map((h, i) => {
    if (!h.isDay) return { ...h, verdict: 'night', reason: 'night' }
    const ahead = hours.slice(i, i + RAIN_FREE_HOURS)
    const prob = Math.max(...ahead.map((x) => x.rainProb))
    const mm = ahead.reduce((sum, x) => sum + x.rainMm, 0)
    if (prob >= 60 || mm >= 1) return { ...h, verdict: 'bad', reason: 'rain' }
    if (h.windKmh >= 20) return { ...h, verdict: 'bad', reason: 'wind' }
    if (h.tempC >= 38) return { ...h, verdict: 'bad', reason: 'hot' }
    if (prob >= 30 || mm >= 0.2) return { ...h, verdict: 'caution', reason: 'rain' }
    if (h.windKmh >= 12) return { ...h, verdict: 'caution', reason: 'wind' }
    if (h.tempC >= 33) return { ...h, verdict: 'caution', reason: 'hot' }
    return { ...h, verdict: 'good', reason: 'fine' }
  })
}

/**
 * When to spray: the soonest run of at least two good hours (a farmer wants the next chance,
 * not the best one tomorrow), else the longest run. [first hour, hour after the last], or null.
 */
export function bestWindow(rated: RatedHour[]): [string, string] | null {
  const runs: [number, number][] = []
  for (let i = 0; i < rated.length; i++) {
    if (rated[i].verdict !== 'good') continue
    const last = runs[runs.length - 1]
    if (last && last[1] === i - 1) last[1] = i
    else runs.push([i, i])
  }
  if (runs.length === 0) return null
  const longest = runs.reduce((x, y) => (y[1] - y[0] > x[1] - x[0] ? y : x))
  const [a, b] = runs.find(([x, y]) => y > x) ?? longest
  const end = rated[b + 1]?.time ?? addHour(rated[b].time)
  return [rated[a].time, end]
}

function addHour(local: string): string {
  const d = new Date(local)
  d.setHours(d.getHours() + 1)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`
}

/** Hourly forecast from Open-Meteo (free, no key). Position is rounded to about 1 km. */
export async function fetchForecast(lat: number, lon: number, fetcher: typeof fetch = fetch): Promise<Hour[]> {
  const url = new URL('https://api.open-meteo.com/v1/forecast')
  url.search = new URLSearchParams({
    latitude: lat.toFixed(2),
    longitude: lon.toFixed(2),
    hourly: 'temperature_2m,precipitation_probability,precipitation,wind_speed_10m,is_day',
    // 24 hours to show, plus the look-ahead for rain after the last one.
    forecast_hours: String(24 + RAIN_FREE_HOURS),
    timezone: 'auto',
    wind_speed_unit: 'kmh',
  }).toString()
  const res = await fetcher(url)
  if (!res.ok) throw new Error(`forecast ${res.status}`)
  const j = (await res.json()) as {
    hourly: { time: string[]; temperature_2m: number[]; precipitation_probability: (number | null)[]; precipitation: (number | null)[]; wind_speed_10m: number[]; is_day: number[] }
  }
  const h = j.hourly
  return h.time.map((time, i) => ({
    time,
    tempC: h.temperature_2m[i],
    rainProb: h.precipitation_probability[i] ?? 0,
    rainMm: h.precipitation[i] ?? 0,
    windKmh: h.wind_speed_10m[i],
    isDay: h.is_day[i] === 1,
  }))
}

const WEATHER_KEY = 'crop-doctor:weather'

export interface SavedForecast {
  at: string
  hours: Hour[]
}

export function loadForecast(): SavedForecast | null {
  try {
    const raw = localStorage.getItem(WEATHER_KEY)
    const saved = raw ? (JSON.parse(raw) as SavedForecast) : null
    return saved && Array.isArray(saved.hours) ? saved : null
  } catch {
    return null
  }
}

export function saveForecast(hours: Hour[]): SavedForecast {
  const saved = { at: new Date().toISOString(), hours }
  try {
    localStorage.setItem(WEATHER_KEY, JSON.stringify(saved))
  } catch {
    // Storage full: the forecast is still shown, just not kept.
  }
  return saved
}

/** Hours from now on (the saved forecast may be a few hours old). */
export function upcoming(hours: Hour[], now = new Date()): Hour[] {
  const hourStart = new Date(now)
  hourStart.setMinutes(0, 0, 0)
  return hours.filter((h) => new Date(h.time).getTime() >= hourStart.getTime())
}
