import { TANK_LITRES, type Spray } from '../data/catalog'
import { fill, type Locale } from '../locales'

/** Format a number for display: at most 2 decimals, no trailing zeros. */
export function num(n: number, locale: Locale): string {
  const r = Math.round(n * 100) / 100
  return r.toLocaleString(locale.code === 'hi' ? 'hi-IN' : 'en-IN', { maximumFractionDigits: 2 })
}

export interface SprayLines {
  product: string
  perLitre: string
  perTank: string
  repeat: string | null
  organic: boolean
}

/** Turn a spray from the catalog into display text in the chosen language. */
export function sprayLines(spray: Spray, locale: Locale): SprayLines {
  const unit = spray.unit === 'g' ? locale.ui.unitG : locale.ui.unitMl
  let repeat: string | null = null
  if (spray.every) {
    const [a, b] = spray.every
    repeat = a === b ? fill(locale.ui.repeatOnce, { a: num(a, locale) }) : fill(locale.ui.repeatRange, { a: num(a, locale), b: num(b, locale) })
  }
  return {
    product: locale.products[spray.product],
    perLitre: fill(locale.ui.perLitre, { dose: num(spray.dose, locale), unit }),
    perTank: fill(locale.ui.perTank, { amount: num(spray.dose * TANK_LITRES, locale), unit, litres: num(TANK_LITRES, locale) }),
    repeat,
    organic: Boolean(spray.organic),
  }
}
