import { AlertTriangle, Bug, CircleHelp, HeartPulse, Phone, ShieldAlert, Sprout, Volume2, VolumeX } from 'lucide-react'
import { useEffect, useState } from 'react'
import { DISEASES, KISAN_CALL_CENTRE, TRIAL_CROPS, type ClassId } from '../data/catalog'
import type { Diagnosis } from '../lib/diagnose'
import { sprayLines } from '../lib/format'
import { canSpeak, speak, stopSpeaking } from '../lib/speech'
import { useLocale, type Locale } from '../locales'
import { SprayCard } from './SprayCard'
import { Bullets, Button, Card, Pill, Section } from './ui'

const URGENCY_STYLE = {
  high: 'bg-red-600 text-white',
  medium: 'bg-amber-300 text-amber-950',
  low: 'bg-sky-100 text-sky-950',
  none: '',
} as const

function confidenceLabel(d: Diagnosis, t: ReturnType<typeof useLocale>['t']) {
  const key = d.confidence === 'high' ? 'confidenceHigh' : d.confidence === 'medium' ? 'confidenceMedium' : 'confidenceLow'
  return `${t(key)} · ${t('percentSure', { percent: Math.round((d.top?.p ?? 0) * 100) })}`
}

/** Everything a farmer needs to hear, as one plain text for read-aloud. */
function speechText(d: Diagnosis, locale: Locale): string {
  const t = locale.ui
  if (!d.top || d.status === 'unsure' || d.status === 'not_this_crop') return `${t.unsureTitle}. ${t.unsureBody}`
  const text = locale.diseases[d.top.id]
  if (d.status === 'healthy') return `${t.healthyTitle}. ${t.healthyBody} ${t.healthyHint}`
  if (d.status === 'not_detected') return t.notDetectedTitle.replace('{disease}', text.name)
  const sprays = DISEASES[d.top.id].sprays.map((s) => {
    const l = sprayLines(s, locale)
    return `${l.product}: ${l.perLitre}.`
  })
  return [text.name + '.', text.cause, t.whatToDo + ':', ...text.actions, ...sprays].join(' ')
}

export function ResultView({ diagnosis, photoUrl, onRetake, onNutrients, onHome }: {
  diagnosis: Diagnosis
  photoUrl: string
  onRetake: () => void
  onNutrients: () => void
  onHome: () => void
}) {
  const { locale, t } = useLocale()
  const [speaking, setSpeaking] = useState(false)
  useEffect(() => () => stopSpeaking(), [])

  const d = diagnosis
  const toggleSpeech = () => {
    if (speaking) {
      stopSpeaking()
      setSpeaking(false)
    } else {
      setSpeaking(true)
      speak(speechText(d, locale), locale.speechLang, () => setSpeaking(false))
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <img src={photoUrl} alt="" className="h-24 w-24 shrink-0 rounded-2xl object-cover ring-1 ring-black/10" />
        <div className="min-w-0 flex-1">
          <Headline d={d} />
        </div>
      </div>

      {TRIAL_CROPS.includes(d.crop) && (
        <p className="flex gap-2 rounded-xl bg-amber-50 p-3 text-amber-950 ring-1 ring-amber-200">
          <AlertTriangle className="mt-0.5 shrink-0" size={20} aria-hidden /> {t('trialCrop', { crop: locale.crops[d.crop] })}
        </p>
      )}

      {canSpeak() && (
        <Button tone="secondary" onClick={toggleSpeech}>
          {speaking ? <VolumeX aria-hidden /> : <Volume2 aria-hidden />} {speaking ? t('stopListening') : t('listen')}
        </Button>
      )}

      {d.status === 'disease' && d.top && <DiseaseDetails id={d.top.id} />}

      {d.status === 'healthy' && (
        <Card className="space-y-3">
          <p>{t('healthyBody')}</p>
          <p className="font-semibold">{t('healthyHint')}</p>
          <Button tone="secondary" onClick={onNutrients}>{t('checkNutrients')}</Button>
        </Card>
      )}

      {(d.status === 'unsure' || d.status === 'not_this_crop') && (
        <Card className="space-y-3">
          <p>{d.status === 'not_this_crop' ? t('notThisCrop', { crop: locale.crops[d.crop] }) : t('unsureBody')}</p>
          <Bullets items={locale.photoTips} />
        </Card>
      )}

      {d.status === 'not_detected' && d.top && (
        <Card>
          <p>{t('notDetectedBody', { disease: locale.diseases[d.top.id].name })}</p>
        </Card>
      )}

      {d.alternatives.length > 0 && (
        <Card>
          <Section title={t('otherPossibilities')} icon={<CircleHelp size={18} aria-hidden />}>
            <ul className="space-y-1">
              {d.alternatives.map((a) => (
                <li key={a.id} className="flex justify-between gap-3">
                  <span>{locale.diseases[a.id].name}</span>
                  <span className="text-stone-500">{Math.round(a.p * 100)}%</span>
                </li>
              ))}
            </ul>
          </Section>
        </Card>
      )}

      <div className="grid gap-3">
        <Button onClick={onRetake}>{t('retake')}</Button>
        {d.status !== 'healthy' && <Button tone="secondary" onClick={onNutrients}>{t('checkNutrients')}</Button>}
        <a href={`tel:${KISAN_CALL_CENTRE}`} className="flex min-h-14 items-center justify-center gap-3 rounded-2xl border-2 border-leaf-800 bg-white px-5 text-lg font-semibold text-leaf-900">
          <Phone aria-hidden /> {t('callKcc')}: {KISAN_CALL_CENTRE}
        </a>
        <Button tone="quiet" onClick={onHome}>{t('home')}</Button>
      </div>

      <p className="text-sm text-stone-600">{t('disclaimer')}</p>
    </div>
  )
}

function Headline({ d }: { d: Diagnosis }) {
  const { locale, t } = useLocale()
  if (d.status === 'unsure' || d.status === 'not_this_crop' || !d.top) {
    return (
      <>
        <h2 className="flex items-center gap-2 text-2xl font-bold text-stone-800">
          <CircleHelp className="shrink-0 text-amber-600" aria-hidden /> {t('unsureTitle')}
        </h2>
      </>
    )
  }
  const facts = DISEASES[d.top.id]
  const text = locale.diseases[d.top.id]
  if (d.status === 'healthy') {
    return (
      <>
        <h2 className="flex items-center gap-2 text-2xl font-bold text-leaf-800">
          <HeartPulse className="shrink-0" aria-hidden /> {t('healthyTitle')}
        </h2>
        <p className="mt-1 text-sm text-stone-600">{confidenceLabel(d, t)}</p>
      </>
    )
  }
  if (d.status === 'not_detected') {
    return <h2 className="text-2xl font-bold text-leaf-800">{t('notDetectedTitle', { disease: text.name })}</h2>
  }
  const KindIcon = facts.kind === 'pest' ? Bug : facts.kind === 'virus' ? ShieldAlert : Sprout
  return (
    <>
      <h2 className="text-2xl font-bold leading-tight text-stone-900">{text.name}</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        <Pill className="bg-stone-100 text-stone-800"><KindIcon size={14} aria-hidden /> {locale.kinds[facts.kind]}</Pill>
        <Pill className={d.confidence === 'high' ? 'bg-leaf-100 text-leaf-900' : 'bg-amber-100 text-amber-900'}>{confidenceLabel(d, t)}</Pill>
      </div>
    </>
  )
}

function DiseaseDetails({ id }: { id: ClassId }) {
  const { locale, t } = useLocale()
  const facts = DISEASES[id]
  const text = locale.diseases[id]
  const chemical = facts.sprays.filter((s) => !s.organic)
  const organic = facts.sprays.filter((s) => s.organic)
  const urgencyKey = facts.urgency === 'high' ? 'urgencyHigh' : facts.urgency === 'medium' ? 'urgencyMedium' : 'urgencyLow'
  return (
    <div className="space-y-4">
      {facts.urgency !== 'none' && (
        <p className={`flex items-center gap-2 rounded-xl px-4 py-3 text-lg font-bold ${URGENCY_STYLE[facts.urgency]}`}>
          <AlertTriangle className="shrink-0" aria-hidden /> {t(urgencyKey)}
        </p>
      )}
      <Card className="space-y-4">
        <Section title={t('causeTitle')}><p>{text.cause}</p></Section>
        <Section title={t('signsTitle')}><Bullets items={text.symptoms} /></Section>
      </Card>
      <Card className="space-y-4">
        <Section title={t('whatToDo')}><Bullets items={text.actions} /></Section>
        {facts.sprays.length > 0 ? (
          <Section title={t('sprayTitle')}>
            <div className="space-y-2">
              {[...chemical, ...organic].map((s) => <SprayCard key={s.product} spray={s} />)}
            </div>
          </Section>
        ) : (
          <p className="rounded-xl bg-stone-100 p-3 font-semibold">{t('noSprayCure')}</p>
        )}
      </Card>
      {text.prevention.length > 0 && (
        <Card><Section title={t('preventionTitle')}><Bullets items={text.prevention} /></Section></Card>
      )}
      {facts.sprays.length > 0 && (
        <details className="rounded-2xl bg-amber-50 p-4 ring-1 ring-amber-200">
          <summary className="cursor-pointer text-base font-bold text-amber-950">⚠️ {t('safetyTitle')}</summary>
          <div className="mt-2"><Bullets items={locale.safety} /></div>
        </details>
      )}
    </div>
  )
}
