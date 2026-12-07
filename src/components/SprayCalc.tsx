import { Droplets, Info, Minus, Plus } from 'lucide-react'
import { motion, useReducedMotion, useSpring, useTransform } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import type { ProductId, Spray } from '../data/catalog'
import { num } from '../lib/format'
import { riseItem, springs, staggerList } from '../lib/motion'
import { TANK_SIZES, WATER_PER_ACRE, productDefaults, sprayPlan, type AreaUnit } from '../lib/tools'
import { useLocale } from '../locales'
import { Contours, KineticText } from './fx'

const TANK_KEY = 'crop-doctor:tank'

/** How much medicine to mix, for a number of tanks or for a field. */
export function SprayCalc({ spray }: { spray?: Spray }) {
  const { locale, t } = useLocale()
  const reduce = useReducedMotion()
  const defaults = useMemo(productDefaults, [])
  const products = useMemo(
    () => [...defaults.keys()].sort((a, b) => locale.products[a].localeCompare(locale.products[b], locale.code)),
    [defaults, locale],
  )

  const [product, setProduct] = useState<ProductId>(spray?.product ?? products[0])
  const [dose, setDose] = useState(spray?.dose ?? defaults.get(products[0])!.dose)
  const unit = (defaults.get(product) ?? spray)!.unit
  const [tankLitres, setTank] = useState<number>(() => Number(localStorage.getItem(TANK_KEY)) || 15)
  const [mode, setMode] = useState<'tanks' | 'area'>('area')
  const [tanks, setTanks] = useState(4)
  const [area, setArea] = useState(1)
  const [areaUnit, setAreaUnit] = useState<AreaUnit>('acre')
  const [waterPerAcre, setWater] = useState(WATER_PER_ACRE)

  const pickProduct = (p: ProductId) => {
    setProduct(p)
    setDose(defaults.get(p)!.dose)
  }
  const pickTank = (l: number) => {
    setTank(l)
    localStorage.setItem(TANK_KEY, String(l))
  }

  const plan = sprayPlan({ dosePerLitre: dose, tankLitres, mode, tanks, area, areaUnit, waterPerAcre })
  const u = unit === 'g' ? t('unitG') : t('unitMl')
  const fmt = (n: number) => num(n, locale)

  return (
    <motion.div className="space-y-4" variants={staggerList} initial={reduce ? false : 'hidden'} animate="visible">
      <div className="pt-1">
        <h2 className="text-[2.3rem] font-extrabold leading-[1] text-khet-900"><KineticText text={t('calcTitle')} /></h2>
        <motion.p variants={riseItem} className="mt-2 text-lg text-khet-900/70">{t('calcSub')}</motion.p>
      </div>

      {/* ---------------- The answer, always in view at the top ---------------- */}
      <motion.section variants={riseItem} className="relative overflow-hidden rounded-[28px] bg-khet-900 p-5 text-white" aria-live="polite">
        <Contours drift={!reduce} className="pointer-events-none absolute inset-0 h-full w-full text-sarson-300/[0.12]" />
        <p className="relative font-semibold text-white/75">{t('calcTotal')}</p>
        <p className="relative font-display text-[3.2rem] font-extrabold leading-none text-sarson-300">
          <Rolling value={plan.total} format={fmt} /> <span className="text-2xl text-white">{u}</span>
        </p>
        <div className="relative mt-4 grid grid-cols-3 gap-2 text-center">
          <Stat label={t('calcPerTank')} value={<><Rolling value={plan.perTank} format={fmt} /> {u}</>} />
          <Stat label={t('calcTanks')} value={<Rolling value={plan.tanks} format={(n) => fmt(Math.round(n))} />} />
          <Stat label={t('calcWater')} value={<><Rolling value={plan.waterLitres} format={(n) => fmt(Math.round(n))} /> L</>} />
        </div>
        <TankRow count={plan.tanks} />
      </motion.section>

      {/* ---------------- Medicine and dose ---------------- */}
      <motion.section variants={riseItem} className="space-y-3 rounded-[22px] bg-white p-4 ring-1 ring-khet-900/10">
        <label className="block space-y-1.5">
          <span className="font-bold text-khet-900">{t('calcProduct')}</span>
          <select
            value={product}
            onChange={(e) => pickProduct(e.target.value as ProductId)}
            className="block min-h-14 w-full rounded-2xl bg-patta px-4 text-lg font-semibold text-ink ring-1 ring-khet-900/15"
          >
            {products.map((p) => <option key={p} value={p}>{locale.products[p]}</option>)}
          </select>
        </label>
        <Stepper label={t('calcDose')} value={dose} unit={`${u} / L`} step={unit === 'g' && dose >= 2 ? 0.5 : 0.1} min={0.1} onChange={setDose} format={fmt} />
      </motion.section>

      {/* ---------------- Tank ---------------- */}
      <motion.section variants={riseItem} className="space-y-2 rounded-[22px] bg-white p-4 ring-1 ring-khet-900/10">
        <p className="font-bold text-khet-900">{t('calcTank')}</p>
        <Segmented
          id="tank"
          value={tankLitres}
          options={TANK_SIZES.map((l) => ({ value: l, label: t('litres', { n: l }) }))}
          onChange={pickTank}
        />
      </motion.section>

      {/* ---------------- Tanks or field size ---------------- */}
      <motion.section variants={riseItem} className="space-y-3 rounded-[22px] bg-white p-4 ring-1 ring-khet-900/10">
        <Segmented
          id="mode"
          value={mode}
          options={[{ value: 'area', label: t('calcByArea') }, { value: 'tanks', label: t('calcByTanks') }]}
          onChange={setMode}
        />
        {mode === 'tanks' ? (
          <Stepper label={t('calcTankCount')} value={tanks} step={1} min={1} onChange={setTanks} format={fmt} />
        ) : (
          <>
            <Stepper label={t('calcArea')} value={area} unit={areaUnit === 'acre' ? t('calcAcre') : t('calcHectare')} step={0.5} min={0.5} onChange={setArea} format={fmt} />
            <Segmented
              id="area-unit"
              value={areaUnit}
              options={[{ value: 'acre', label: t('calcAcre') }, { value: 'hectare', label: t('calcHectare') }]}
              onChange={setAreaUnit}
            />
            <Stepper label={t('calcWaterPerAcre')} value={waterPerAcre} unit="L" step={10} min={50} onChange={setWater} format={fmt} />
          </>
        )}
      </motion.section>

      <motion.p variants={riseItem} className="flex gap-2 rounded-2xl bg-sarson-50 p-3 text-[0.95rem] text-ink ring-1 ring-sarson-400/40">
        <Info size={20} className="mt-0.5 shrink-0 text-sarson-500" aria-hidden /> {t('calcNote')}
      </motion.p>
      <motion.p variants={riseItem} className="text-sm text-ink/60">{t('disclaimer')}</motion.p>
    </motion.div>
  )
}

/** A number that rolls smoothly to its new value. */
function Rolling({ value, format }: { value: number; format: (n: number) => string }) {
  const reduce = useReducedMotion()
  // Starts from zero so the numbers roll up when the screen opens.
  const mv = useSpring(reduce ? value : 0, { stiffness: 140, damping: 22 })
  useEffect(() => {
    if (reduce) mv.jump(value)
    else mv.set(value)
  }, [mv, reduce, value])
  const text = useTransform(mv, (v) => format(Math.round(v * 100) / 100))
  return <motion.span>{text}</motion.span>
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-white/10 px-2 py-2.5">
      <p className="font-display text-xl font-bold leading-tight">{value}</p>
      <p className="text-xs font-semibold text-white/70">{label}</p>
    </div>
  )
}

/** One drop per tank (up to 24), popping in as the count grows. */
function TankRow({ count }: { count: number }) {
  const shown = Math.min(count, 24)
  return (
    <div aria-hidden className="relative mt-4 flex min-h-7 flex-wrap gap-1.5">
      {Array.from({ length: shown }, (_, i) => (
        <motion.span key={i} initial={{ scale: 0, y: -8 }} animate={{ scale: 1, y: 0 }} transition={{ ...springs.bouncy, delay: i * 0.02 }}>
          <Droplets size={22} className="text-sky-300" />
        </motion.span>
      ))}
      {count > shown && <span className="self-center font-bold text-sky-200">+{count - shown}</span>}
    </div>
  )
}

function Stepper({ label, value, unit, step, min, onChange }: {
  label: string
  value: number
  unit?: string
  step: number
  min: number
  onChange: (n: number) => void
  format: (n: number) => string
}) {
  const { t } = useLocale()
  const set = (n: number) => onChange(Math.max(min, Math.round(n * 100) / 100))
  return (
    <div className="space-y-1.5">
      <p className="font-bold text-khet-900">{label}</p>
      <div className="flex items-center gap-2">
        <StepButton label={`${t('less')}: ${label}`} onClick={() => set(value - step)}><Minus aria-hidden /></StepButton>
        <label className="flex min-h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-patta px-3 ring-1 ring-khet-900/15">
          <span className="sr-only">{label}</span>
          <input
            type="number"
            inputMode="decimal"
            min={min}
            step={step}
            value={Number.isFinite(value) ? value : ''}
            onChange={(e) => set(Number(e.target.value) || min)}
            className="w-24 bg-transparent text-center font-display text-2xl font-bold text-ink outline-none"
          />
          {unit && <span className="font-semibold text-khet-900/60">{unit}</span>}
        </label>
        <StepButton label={`${t('more')}: ${label}`} onClick={() => set(value + step)}><Plus aria-hidden /></StepButton>
      </div>
    </div>
  )
}

function StepButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      onClick={onClick}
      whileTap={{ scale: 0.85, rotate: -8 }}
      transition={springs.snappy}
      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-khet-900 text-sarson-300"
    >
      {children}
    </motion.button>
  )
}

/** Choices side by side, with a pill that slides to the chosen one. */
function Segmented<T extends string | number>({ id, value, options, onChange }: {
  id: string
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
}) {
  return (
    <div className="relative grid gap-1 rounded-2xl bg-patta p-1 ring-1 ring-khet-900/10" style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={`relative min-h-12 rounded-xl px-2 font-bold transition-colors ${o.value === value ? 'text-khet-950' : 'text-khet-900/60'}`}
        >
          {o.value === value && <motion.span layoutId={`seg-${id}`} transition={springs.snappy} className="absolute inset-0 rounded-xl bg-sarson-400 shadow-sm" />}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  )
}
