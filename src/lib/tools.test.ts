import { describe, expect, it } from 'vitest'
import { bestWindow, fetchForecast, productDefaults, rateHours, sprayPlan, upcoming, type Hour } from './tools'

const base = { dosePerLitre: 2.5, tankLitres: 15, tanks: 4, area: 1, areaUnit: 'acre' as const, waterPerAcre: 200 }

describe('spray calculator', () => {
  it('works out tanks given directly', () => {
    expect(sprayPlan({ ...base, mode: 'tanks' })).toEqual({ tanks: 4, waterLitres: 60, perTank: 37.5, total: 150 })
  })

  it('rounds the water for a field up to whole tanks', () => {
    // 1 acre × 200 L = 200 L → 13.3 tanks → 14 tanks of 15 L.
    const p = sprayPlan({ ...base, mode: 'area' })
    expect(p.tanks).toBe(14)
    expect(p.waterLitres).toBe(210)
    expect(p.total).toBeCloseTo(14 * 37.5)
  })

  it('converts hectares to acres', () => {
    const p = sprayPlan({ ...base, mode: 'area', area: 1, areaUnit: 'hectare', tankLitres: 20 })
    expect(p.tanks).toBe(Math.ceil((2.471 * 200) / 20))
  })

  it('does not add a tank for float error on an exact fit', () => {
    expect(sprayPlan({ ...base, mode: 'area', area: 0.3, waterPerAcre: 150 }).tanks).toBe(3)
  })

  it('gives nothing for an empty field', () => {
    expect(sprayPlan({ ...base, mode: 'area', area: 0 })).toMatchObject({ tanks: 0, total: 0 })
  })

  it('knows a default dose for every product the app recommends', () => {
    const d = productDefaults()
    expect(d.get('mancozeb')?.dose).toBeGreaterThan(0)
    expect(d.get('urea')?.unit).toBe('g')
  })
})

const hour = (i: number, over: Partial<Hour> = {}): Hour => ({
  time: `2026-12-07T${String(6 + i).padStart(2, '0')}:00`,
  rainProb: 0, rainMm: 0, windKmh: 5, tempC: 24, isDay: true, ...over,
})

describe('spray weather', () => {
  it('calls calm, dry daylight hours good', () => {
    expect(rateHours([hour(0)])[0]).toMatchObject({ verdict: 'good', reason: 'fine' })
  })

  it('marks an hour bad when rain is likely within the next four hours', () => {
    const hours = [hour(0), hour(1), hour(2), hour(3, { rainProb: 80 }), hour(4)]
    const r = rateHours(hours)
    expect(r[0].verdict).toBe('bad')
    expect(r[0].reason).toBe('rain')
    expect(r[4].verdict).toBe('good')
  })

  it('warns about wind and heat, and leaves the night out', () => {
    expect(rateHours([hour(0, { windKmh: 14 })])[0]).toMatchObject({ verdict: 'caution', reason: 'wind' })
    expect(rateHours([hour(0, { windKmh: 25 })])[0]).toMatchObject({ verdict: 'bad', reason: 'wind' })
    expect(rateHours([hour(0, { tempC: 39 })])[0]).toMatchObject({ verdict: 'bad', reason: 'hot' })
    expect(rateHours([hour(0, { isDay: false })])[0].verdict).toBe('night')
  })

  it('finds the longest run of good hours', () => {
    const r = rateHours([hour(0), hour(1, { windKmh: 30 }), hour(2), hour(3), hour(4), hour(5, { windKmh: 30 })])
    expect(bestWindow(r)).toEqual(['2026-12-07T08:00', '2026-12-07T11:00'])
    expect(bestWindow(rateHours([hour(0, { isDay: false })]))).toBeNull()
    // The soonest two-hour window wins over a longer one later on.
    const soon = rateHours([hour(0), hour(1), hour(2, { windKmh: 30 }), hour(3), hour(4), hour(5)])
    expect(bestWindow(soon)).toEqual(['2026-12-07T06:00', '2026-12-07T08:00'])
  })

  it('keeps only hours from the current one on', () => {
    const hours = [hour(0), hour(1), hour(2)]
    expect(upcoming(hours, new Date('2026-12-07T07:30')).map((h) => h.time)).toEqual(['2026-12-07T07:00', '2026-12-07T08:00'])
  })

  it('reads the Open-Meteo answer and rounds the position', async () => {
    let asked = ''
    const fake = (async (url: URL) => {
      asked = String(url)
      return new Response(JSON.stringify({ hourly: {
        time: ['2026-12-07T06:00'], temperature_2m: [20], precipitation_probability: [null], precipitation: [0.1], wind_speed_10m: [7], is_day: [1],
      } }))
    }) as unknown as typeof fetch
    const hours = await fetchForecast(28.61394, 77.20902, fake)
    expect(asked).toContain('latitude=28.61')
    expect(asked).toContain('longitude=77.21')
    expect(hours).toEqual([{ time: '2026-12-07T06:00', tempC: 20, rainProb: 0, rainMm: 0.1, windKmh: 7, isDay: true }])
  })
})
