import { ChevronRight, FlaskConical, Phone } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useRef, useState, type ReactNode } from 'react'
import { KISAN_CALL_CENTRE, NUTRIENT_SPRAYS, PATTERNS, PATTERN_TO_NUTRIENT, type Pattern, type Where } from '../data/catalog'
import { motionTokens, riseItem, springs, staggerList } from '../lib/motion'
import { useLocale } from '../locales'
import { LeafPicture, type LeafShape } from './LeafPicture'
import { SafetyNote } from './ResultView'
import { SprayCard } from './SprayCard'
import { Bullets, Button, Card, LinkButton, Section } from './ui'

/**
 * Nutrient shortages cannot be read reliably from a photo by our model, so we ask two
 * picture questions instead: where on the plant, and what it looks like. This follows
 * the standard agronomy key (mobile nutrients show on old leaves, immobile on new ones).
 */
const SHAPE_KEY = 'crop-doctor:leaf-shape'

export function NutrientCheck({ onDone }: { onDone: () => void }) {
  const { locale, t } = useLocale()
  const reduce = useReducedMotion()
  const [where, setWhere] = useState<Where | null>(null)
  const [pattern, setPattern] = useState<Pattern | null>(null)
  const [shape, setShapeState] = useState<LeafShape>(() => (localStorage.getItem(SHAPE_KEY) === 'narrow' ? 'narrow' : 'broad'))
  const step = !where ? 0 : !pattern ? 1 : 2
  // Slide forward when going deeper, back when going back.
  const lastStep = useRef(step)
  const direction = step >= lastStep.current ? 1 : -1
  lastStep.current = step

  const setShape = (s: LeafShape) => {
    setShapeState(s)
    localStorage.setItem(SHAPE_KEY, s)
  }
  // Fruit rot (calcium) does not apply to grass-type crops.
  const patterns = (w: Where) => PATTERNS[w].filter((p) => shape === 'broad' || p !== 'tip_fruit_rot')

  const slide = {
    initial: reduce ? false as const : { opacity: 0, x: direction * motionTokens.distance.slide },
    animate: { opacity: 1, x: 0 },
    transition: springs.gentle,
  }

  return (
    <div className="space-y-5">
      <Progress step={step} />
      {step === 0 && (
        <motion.div key="where" className="space-y-5" {...slide}>
          <fieldset className="space-y-2">
            <legend className="mb-2 font-semibold text-ink/70">{t('leafShape')}</legend>
            <div className="relative grid grid-cols-2 gap-1 rounded-[22px] bg-white p-1.5 ring-1 ring-khet-900/10">
              {(['broad', 'narrow'] as LeafShape[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={shape === s}
                  onClick={() => setShape(s)}
                  className="relative flex min-h-20 items-center gap-2 rounded-[18px] p-2 text-left text-base font-semibold"
                >
                  {shape === s && (
                    <motion.span layoutId="leaf-shape-pill" transition={springs.snappy} className="absolute inset-0 rounded-[18px] bg-dhaan-100 ring-2 ring-khet-600" />
                  )}
                  <LeafPicture pattern="new_whole_pale" shape={s} className="relative h-12 w-12 shrink-0" />
                  <span className="relative">{t(s === 'broad' ? 'broadLeaf' : 'narrowLeaf')}</span>
                </button>
              ))}
            </div>
          </fieldset>
          <h2 className="text-[1.8rem] font-extrabold leading-tight text-khet-900">{t('whereQuestion')}</h2>
          <motion.div className="grid gap-3" variants={staggerList} initial={reduce ? false : 'hidden'} animate="visible">
            {(Object.keys(PATTERNS) as Where[]).map((w) => (
              <ChoiceButton key={w} onClick={() => setWhere(w)} picture={<LeafPicture where={w} shape={shape} className="h-20 w-20 shrink-0" />} label={locale.where[w]} />
            ))}
          </motion.div>
        </motion.div>
      )}

      {step === 1 && where && (
        <motion.div key="pattern" className="space-y-4" {...slide}>
          <h2 className="text-[1.8rem] font-extrabold leading-tight text-khet-900">{t('patternQuestion')}</h2>
          <p className="text-ink/60">{locale.where[where]}</p>
          <motion.div className="grid gap-3" variants={staggerList} initial={reduce ? false : 'hidden'} animate="visible">
            {patterns(where).map((p) => (
              <ChoiceButton key={p} onClick={() => setPattern(p)} picture={<LeafPicture pattern={p} shape={shape} className="h-20 w-20 shrink-0" />} label={locale.patterns[p]} />
            ))}
          </motion.div>
          <Button tone="quiet" onClick={() => setWhere(null)}>{t('back')}</Button>
        </motion.div>
      )}

      {step === 2 && pattern && <NutrientResult pattern={pattern} shape={shape} slide={slide} onAgain={() => { setPattern(null); setWhere(null) }} onDone={onDone} />}
    </div>
  )
}

function NutrientResult({ pattern, shape, slide, onAgain, onDone }: {
  pattern: Pattern
  shape: LeafShape
  slide: object
  onAgain: () => void
  onDone: () => void
}) {
  const { locale, t } = useLocale()
  const reduce = useReducedMotion()
  const nutrient = PATTERN_TO_NUTRIENT[pattern]
  const text = locale.nutrients[nutrient]
  const sprays = NUTRIENT_SPRAYS[nutrient]
  return (
    <motion.div key="result" {...slide}>
      <motion.div className="space-y-4" variants={staggerList} initial={reduce ? false : 'hidden'} animate="visible">
        <motion.div variants={riseItem} className="flex items-center gap-4 rounded-[26px] bg-mitti-50 p-4 ring-1 ring-mitti-700/15">
          <motion.span
            initial={reduce ? false : { rotate: -20, scale: 0.6 }}
            animate={{ rotate: 0, scale: 1 }}
            transition={springs.bouncy}
            className="flex h-24 w-24 shrink-0 items-center justify-center rounded-[20px] bg-white"
          >
            <LeafPicture pattern={pattern} shape={shape} className="h-20 w-20" />
          </motion.span>
          <h2 className="text-[1.7rem] font-extrabold leading-tight text-ink">{t('nutrientResult', { nutrient: text.name })}</h2>
        </motion.div>
        <motion.div variants={riseItem}><Card><p>{text.signs}</p></Card></motion.div>
        {sprays.length > 0 && (
          <motion.div variants={riseItem}>
            <Card className="ring-2 ring-khet-900/80">
              <Section title={t('quickFix')}>
                <div className="space-y-2.5">{sprays.map((s) => <SprayCard key={s.product} spray={s} />)}</div>
              </Section>
            </Card>
          </motion.div>
        )}
        <motion.div variants={riseItem}>
          <Card className="space-y-3">
            <Section title={t('soilFix')}><Bullets items={text.soil} /></Section>
            {text.note && <p className="rounded-xl bg-red-50 p-3 font-semibold text-red-900">⚠️ {text.note}</p>}
            <p className="flex gap-2 rounded-xl bg-dhaan-50 p-3">
              <FlaskConical className="mt-0.5 shrink-0 text-khet-600" size={20} aria-hidden /> {t('soilTest')}
            </p>
          </Card>
        </motion.div>
        <SafetyNote />
        <motion.div variants={riseItem} className="grid gap-3">
          <LinkButton href={`tel:${KISAN_CALL_CENTRE}`}>
            <Phone aria-hidden /> {t('callKcc')}: {KISAN_CALL_CENTRE}
          </LinkButton>
          <Button tone="secondary" onClick={onAgain}>{t('nutrientTitle')}</Button>
          <Button tone="quiet" onClick={onDone}>{t('home')}</Button>
        </motion.div>
        <motion.p variants={riseItem} className="text-sm text-ink/60">{t('disclaimer')}</motion.p>
      </motion.div>
    </motion.div>
  )
}

/** Three short bars: where you are in the two questions and the answer. */
function Progress({ step }: { step: number }) {
  return (
    <div aria-hidden className="flex gap-1.5 pt-1">
      {[0, 1, 2].map((i) => (
        <span key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-khet-900/10">
          <motion.span
            className="block h-full rounded-full bg-sarson-400"
            initial={false}
            animate={{ width: i <= step ? '100%' : '0%' }}
            transition={{ duration: motionTokens.duration.slow, ease: motionTokens.easing.smooth }}
          />
        </span>
      ))}
    </div>
  )
}

function ChoiceButton({ picture, label, onClick }: { picture: ReactNode; label: string; onClick: () => void }) {
  return (
    <motion.button
      variants={riseItem}
      type="button"
      onClick={onClick}
      whileHover={{ x: 4 }}
      whileTap={{ scale: motionTokens.scale.press }}
      transition={springs.snappy}
      className="group flex min-h-24 w-full items-center gap-4 rounded-[22px] bg-white p-3 pr-4 text-left text-lg font-semibold ring-1 ring-khet-900/10 hover:ring-2 hover:ring-sarson-400"
    >
      {picture}
      <span className="flex-1">{label}</span>
      <ChevronRight aria-hidden className="shrink-0 text-khet-900/30 transition-colors group-hover:text-sarson-500" />
    </motion.button>
  )
}
