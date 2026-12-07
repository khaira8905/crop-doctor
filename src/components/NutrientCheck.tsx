import { FlaskConical, Phone } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { KISAN_CALL_CENTRE, NUTRIENT_SPRAYS, PATTERNS, PATTERN_TO_NUTRIENT, type Pattern, type Where } from '../data/catalog'
import { useLocale } from '../locales'
import { LeafPicture, type LeafShape } from './LeafPicture'
import { SprayCard } from './SprayCard'
import { Bullets, Button, Card, Section } from './ui'

/**
 * Nutrient shortages cannot be read reliably from a photo by our model, so we ask two
 * picture questions instead: where on the plant, and what it looks like. This follows
 * the standard agronomy key (mobile nutrients show on old leaves, immobile on new ones).
 */
const SHAPE_KEY = 'crop-doctor:leaf-shape'

export function NutrientCheck({ onDone }: { onDone: () => void }) {
  const { locale, t } = useLocale()
  const [where, setWhere] = useState<Where | null>(null)
  const [pattern, setPattern] = useState<Pattern | null>(null)
  const [shape, setShapeState] = useState<LeafShape>(() => (localStorage.getItem(SHAPE_KEY) === 'narrow' ? 'narrow' : 'broad'))
  const setShape = (s: LeafShape) => {
    setShapeState(s)
    localStorage.setItem(SHAPE_KEY, s)
  }
  // Fruit rot (calcium) does not apply to grass-type crops.
  const patterns = (w: Where) => PATTERNS[w].filter((p) => shape === 'broad' || p !== 'tip_fruit_rot')

  if (!where) {
    return (
      <div className="space-y-4">
        <fieldset className="space-y-2">
          <legend className="font-semibold text-stone-700">{t('leafShape')}</legend>
          <div className="grid grid-cols-2 gap-2">
            {(['broad', 'narrow'] as LeafShape[]).map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={shape === s}
                onClick={() => setShape(s)}
                className={`flex min-h-20 items-center gap-2 rounded-2xl p-2 text-left text-base font-semibold ring-2 ${shape === s ? 'bg-leaf-50 ring-leaf-700' : 'bg-white ring-black/10'}`}
              >
                <LeafPicture pattern="new_whole_pale" shape={s} className="h-12 w-12 shrink-0" />
                <span>{t(s === 'broad' ? 'broadLeaf' : 'narrowLeaf')}</span>
              </button>
            ))}
          </div>
        </fieldset>
        <h2 className="text-2xl font-bold text-leaf-900">{t('whereQuestion')}</h2>
        <div className="grid gap-3">
          {(Object.keys(PATTERNS) as Where[]).map((w) => (
            <ChoiceButton key={w} onClick={() => setWhere(w)} picture={<LeafPicture where={w} shape={shape} className="h-20 w-20 shrink-0" />} label={locale.where[w]} />
          ))}
        </div>
      </div>
    )
  }

  if (!pattern) {
    return (
      <div className="space-y-4">
        <p className="text-stone-600">{locale.where[where]}</p>
        <h2 className="text-2xl font-bold text-leaf-900">{t('patternQuestion')}</h2>
        <div className="grid gap-3">
          {patterns(where).map((p) => (
            <ChoiceButton key={p} onClick={() => setPattern(p)} picture={<LeafPicture pattern={p} shape={shape} className="h-20 w-20 shrink-0" />} label={locale.patterns[p]} />
          ))}
        </div>
        <Button tone="quiet" onClick={() => setWhere(null)}>{t('back')}</Button>
      </div>
    )
  }

  const nutrient = PATTERN_TO_NUTRIENT[pattern]
  const text = locale.nutrients[nutrient]
  const sprays = NUTRIENT_SPRAYS[nutrient]
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <LeafPicture pattern={pattern} shape={shape} className="h-20 w-20 shrink-0" />
        <h2 className="text-2xl font-bold text-stone-900">{t('nutrientResult', { nutrient: text.name })}</h2>
      </div>
      <Card><p>{text.signs}</p></Card>
      {sprays.length > 0 && (
        <Card>
          <Section title={t('quickFix')}>
            <div className="space-y-2">{sprays.map((s) => <SprayCard key={s.product} spray={s} />)}</div>
          </Section>
        </Card>
      )}
      <Card className="space-y-3">
        <Section title={t('soilFix')}><Bullets items={text.soil} /></Section>
        {text.note && <p className="rounded-xl bg-red-50 p-3 font-semibold text-red-900">⚠️ {text.note}</p>}
        <p className="flex gap-2 rounded-xl bg-leaf-50 p-3">
          <FlaskConical className="mt-0.5 shrink-0 text-leaf-700" size={20} aria-hidden /> {t('soilTest')}
        </p>
      </Card>
      <details className="rounded-2xl bg-amber-50 p-4 ring-1 ring-amber-200">
        <summary className="cursor-pointer text-base font-bold text-amber-950">⚠️ {t('safetyTitle')}</summary>
        <div className="mt-2"><Bullets items={locale.safety} /></div>
      </details>
      <div className="grid gap-3">
        <a href={`tel:${KISAN_CALL_CENTRE}`} className="flex min-h-14 items-center justify-center gap-3 rounded-2xl border-2 border-leaf-800 bg-white px-5 text-lg font-semibold text-leaf-900">
          <Phone aria-hidden /> {t('callKcc')}: {KISAN_CALL_CENTRE}
        </a>
        <Button tone="secondary" onClick={() => { setPattern(null); setWhere(null) }}>{t('nutrientTitle')}</Button>
        <Button tone="quiet" onClick={onDone}>{t('home')}</Button>
      </div>
      <p className="text-sm text-stone-600">{t('disclaimer')}</p>
    </div>
  )
}

function ChoiceButton({ picture, label, onClick }: { picture: ReactNode; label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-24 w-full items-center gap-4 rounded-2xl bg-white p-3 text-left text-lg font-semibold shadow-sm ring-1 ring-black/5 active:bg-leaf-50">
      {picture}
      <span>{label}</span>
    </button>
  )
}
