import { AlertTriangle, Bug, Calculator, CircleHelp, HeartPulse, ImageOff, Phone, Repeat, Share2, ShieldAlert, Sprout, Volume2, VolumeX } from 'lucide-react'
import { animate, AnimatePresence, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react'
import { useEffect, useState } from 'react'
import { ADVICE, DISEASES, KISAN_CALL_CENTRE, TRIAL_CROPS, type AdviceId, type Spray } from '../data/catalog'
import type { Diagnosis } from '../lib/diagnose'
import { sprayLines } from '../lib/format'
import { motionTokens, riseItem, springs, staggerList } from '../lib/motion'
import { canSpeak, speak, stopSpeaking } from '../lib/speech'
import { useLocale, type Locale } from '../locales'
import type { UiKey } from '../locales/types'
import { SprayCard } from './SprayCard'
import { Bullets, Button, Card, LinkButton, Pill, Section } from './ui'

const URGENCY_STYLE = {
  high: 'bg-mirch-600 text-white',
  medium: 'bg-sarson-400 text-khet-950',
  low: 'bg-sky-100 text-sky-950',
  none: '',
} as const

type Mood = 'disease' | 'healthy' | 'unsure'

function moodOf(d: Diagnosis): Mood {
  if (d.status === 'healthy') return 'healthy'
  if (d.status === 'disease') return 'disease'
  return 'unsure'
}

const MOOD = {
  disease: { ring: '#C2361F', track: 'rgba(194,54,31,.15)', wash: 'from-mirch-600/0 to-mirch-600/70' },
  healthy: { ring: '#43A047', track: 'rgba(67,160,71,.18)', wash: 'from-khet-900/0 to-khet-900/70' },
  unsure: { ring: '#E09D0B', track: 'rgba(224,157,11,.18)', wash: 'from-khet-950/0 to-khet-950/60' },
}

/** What a photo that is not of a crop seems to show, as words ("a vehicle"), if the model could tell. */
function thingText(d: Diagnosis, locale: Locale): string | null {
  const key = `look_${d.looksLike}`
  return d.looksLike && key in locale.ui ? locale.ui[key as UiKey] : null
}

/** The "not a crop photo" message: what it looks like, then what to do. */
function notCropLines(d: Diagnosis, locale: Locale, pickedCrop: string): string[] {
  const t = locale.ui
  const thing = thingText(d, locale)
  const plantLike = d.looksLike === 'plant' || d.looksLike === 'produce'
  const lines = []
  if (thing) lines.push((plantLike ? t.notCropPlantLike : t.notCropLooksLike).replace('{thing}', thing))
  lines.push(t.notCropAsk.replace('{crop}', pickedCrop))
  return lines
}

function confidenceKey(d: Diagnosis) {
  return d.confidence === 'high' ? 'confidenceHigh' : d.confidence === 'medium' ? 'confidenceMedium' : 'confidenceLow'
}

/** Everything a farmer needs to hear, as one plain text for read-aloud. */
function speechText(d: Diagnosis, locale: Locale): string {
  const t = locale.ui
  if (d.status === 'not_a_crop') return [`${t.notCropTitle}.`, ...notCropLines(d, locale, locale.crops[d.crop].toLocaleLowerCase(locale.code))].join(' ')
  const unsureContact = t.unsureContact.replace('{phone}', KISAN_CALL_CENTRE)
  if (!d.top || d.status === 'unsure' || d.status === 'not_this_crop') return `${t.unsureTitle}. ${t.unsureBody} ${unsureContact}`
  const other = d.pickedCrop ? `${otherCropTitle(d, locale)}. ` : ''
  const text = locale.diseases[d.top.id]
  if (d.status === 'healthy') return `${other}${t.healthyTitle}. ${t.healthyBody} ${t.healthyHint}`
  if (d.status === 'not_detected') return other + t.notDetectedTitle.replace('{disease}', text.name)
  const sprays = DISEASES[d.top.id].sprays.map((s) => {
    const l = sprayLines(s, locale)
    return `${l.product}: ${l.perLitre}.`
  })
  return [other + text.name + '.', text.cause, t.whatToDo + ':', ...text.actions, ...sprays].join(' ')
}

function otherCropTitle(d: Diagnosis, locale: Locale): string {
  if (!d.pickedCrop) return ''
  return locale.ui.otherCropTitle.replace('{seen}', locale.crops[d.crop]).replace('{picked}', locale.crops[d.pickedCrop])
}

/** A short message to send to a dealer, the KVK or family over WhatsApp. */
function shareText(d: Diagnosis, locale: Locale): string {
  const t = locale.ui
  const crop = locale.crops[d.crop]
  const lines = [`${t.shareHeader}: ${crop}`]
  if (d.pickedCrop) lines.push(otherCropTitle(d, locale))
  if (d.status === 'not_a_crop') {
    lines.push(t.notCropTitle)
  } else if (d.top && (d.status === 'disease' || d.status === 'healthy')) {
    const name = d.status === 'healthy' ? t.healthyTitle : locale.diseases[d.top.id].name
    lines.push(`${name} (${t[confidenceKey(d)]}, ${Math.round(d.top.p * 100)}%)`)
    if (d.status === 'disease') {
      for (const s of DISEASES[d.top.id].sprays) {
        const l = sprayLines(s, locale)
        lines.push(`• ${l.product}: ${l.perLitre} (${l.perTank})`)
      }
    }
  } else {
    lines.push(t.unsureTitle)
  }
  lines.push('', t.disclaimer)
  return lines.join('\n')
}

export function ResultView({ diagnosis, photoUrl, onRetake, onNutrients, onHome, onCalc }: {
  diagnosis: Diagnosis
  photoUrl: string
  onRetake: () => void
  onNutrients: () => void
  onHome: () => void
  /** Open the spray calculator for one of the sprays. */
  onCalc?: (spray: Spray) => void
}) {
  const { locale, t } = useLocale()
  const reduce = useReducedMotion()
  const [speaking, setSpeaking] = useState(false)
  const [copied, setCopied] = useState(false)
  useEffect(() => () => stopSpeaking(), [])

  const d = diagnosis
  const mood = moodOf(d)
  const speech = canSpeak()
  const toggleSpeech = () => {
    if (speaking) {
      stopSpeaking()
      setSpeaking(false)
    } else {
      setSpeaking(true)
      speak(speechText(d, locale), locale.speechLang, () => setSpeaking(false))
    }
  }
  const share = async () => {
    const text = shareText(d, locale)
    if (navigator.share) {
      try {
        await navigator.share({ title: t('shareHeader'), text })
      } catch {
        // The person closed the share sheet.
      }
      return
    }
    await navigator.clipboard?.writeText(text).catch(() => undefined)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 2600)
  }

  return (
    <motion.div className="space-y-4" variants={staggerList} initial={reduce ? false : 'hidden'} animate="visible">
      <motion.div variants={riseItem} className="relative overflow-hidden rounded-[30px] bg-khet-900">
        <motion.img
          src={photoUrl}
          alt=""
          className="aspect-[4/3] w-full object-cover"
          initial={reduce ? false : { scale: 1.15 }}
          animate={{ scale: 1 }}
          transition={{ duration: 1.1, ease: motionTokens.easing.smooth }}
        />
        <div aria-hidden className={`absolute inset-0 bg-gradient-to-b ${MOOD[mood].wash}`} />
        <div className="absolute bottom-3 right-3">
          <ConfidenceRing d={d} mood={mood} />
        </div>
      </motion.div>

      <motion.div variants={riseItem}>
        <Headline d={d} />
      </motion.div>

      {d.pickedCrop && (
        <motion.div variants={riseItem}>
          <Card className="space-y-3 bg-sarson-50 ring-1 ring-sarson-400/50">
            <p className="flex gap-2 text-lg font-bold leading-snug text-ink">
              <Repeat className="mt-1 shrink-0 text-sarson-500" size={20} aria-hidden /> {otherCropTitle(d, locale)}
            </p>
            <p>{t('otherCropBody', { seen: locale.crops[d.crop], picked: locale.crops[d.pickedCrop] })}</p>
            <Button tone="secondary" onClick={onRetake}>{t('otherCropRetake', { picked: locale.crops[d.pickedCrop] })}</Button>
          </Card>
        </motion.div>
      )}

      {TRIAL_CROPS.includes(d.crop) && (
        <motion.p variants={riseItem} className="flex gap-2 rounded-2xl bg-sarson-50 p-3 text-ink ring-1 ring-sarson-400/50">
          <AlertTriangle className="mt-0.5 shrink-0 text-sarson-500" size={20} aria-hidden /> {t('trialCrop', { crop: locale.crops[d.crop] })}
        </motion.p>
      )}

      <motion.div variants={riseItem} className="grid grid-cols-2 gap-3">
        {speech && (
          <Button tone="secondary" onClick={toggleSpeech}>
            {speaking ? <VolumeX aria-hidden /> : <Volume2 aria-hidden />} {speaking ? t('stopListening') : t('listen')}
          </Button>
        )}
        <Button tone="secondary" onClick={share} className={speech ? '' : 'col-span-2'}>
          <Share2 aria-hidden /> {t('share')}
        </Button>
      </motion.div>
      <AnimatePresence>
        {copied && (
          <motion.p
            key="copied"
            role="status"
            initial={{ opacity: 0, y: -6, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="rounded-xl bg-khet-900 px-4 py-2 text-center font-semibold text-white"
          >
            {t('shareCopied')}
          </motion.p>
        )}
      </AnimatePresence>

      {d.status === 'disease' && d.top && <DiseaseDetails id={d.top.id} onCalc={onCalc} />}

      {d.status === 'healthy' && (
        <motion.div variants={riseItem}>
          <Card className="space-y-3 bg-dhaan-50">
            <p>{t('healthyBody')}</p>
            <p className="font-semibold">{t('healthyHint')}</p>
            <Button tone="secondary" onClick={onNutrients}>{t('checkNutrients')}</Button>
          </Card>
        </motion.div>
      )}

      {d.status === 'not_a_crop' && (
        <motion.div variants={riseItem}>
          <Card className="space-y-3">
            {notCropLines(d, locale, locale.crops[d.crop].toLocaleLowerCase(locale.code)).map((line) => <p key={line}>{line}</p>)}
            <Bullets items={locale.photoTips} />
          </Card>
        </motion.div>
      )}

      {(d.status === 'unsure' || d.status === 'not_this_crop') && (
        <motion.div variants={riseItem}>
          <Card className="space-y-3">
            <p>{d.status === 'not_this_crop' ? t('notThisCrop', { crop: locale.crops[d.crop] }) : t('unsureBody')}</p>
            <Bullets items={locale.photoTips} />
            <p className="rounded-2xl bg-khet-900/5 p-3 font-semibold">{t('unsureContact', { phone: KISAN_CALL_CENTRE })}</p>
          </Card>
        </motion.div>
      )}

      {d.status === 'not_detected' && d.top && (
        <motion.div variants={riseItem}>
          <Card>
            <p>{t('notDetectedBody', { disease: locale.diseases[d.top.id].name })}</p>
          </Card>
        </motion.div>
      )}

      {d.alternatives.length > 0 && (
        <motion.div variants={riseItem}>
          <Card>
            <Section title={t('otherPossibilities')} icon={<CircleHelp size={18} aria-hidden />}>
              <ul className="space-y-3">
                {d.alternatives.map((a, i) => (
                  <li key={a.id}>
                    <div className="flex justify-between gap-3">
                      <span>{locale.diseases[a.id].name}</span>
                      <span className="font-semibold text-ink/60">{Math.round(a.p * 100)}%</span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-khet-900/8">
                      <motion.div
                        className="h-full rounded-full bg-sarson-400"
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.max(3, Math.round(a.p * 100))}%` }}
                        transition={{ duration: 0.9, delay: 0.6 + i * 0.1, ease: motionTokens.easing.smooth }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </Section>
          </Card>
        </motion.div>
      )}

      <motion.div variants={riseItem} className="grid gap-3 pt-2">
        <Button tone="action" onClick={onRetake}>{t('retake')}</Button>
        {d.status !== 'healthy' && d.status !== 'not_a_crop' && <Button tone="secondary" onClick={onNutrients}>{t('checkNutrients')}</Button>}
        <LinkButton href={`tel:${KISAN_CALL_CENTRE}`}>
          <Phone aria-hidden /> {t('callKcc')}: {KISAN_CALL_CENTRE}
        </LinkButton>
        <Button tone="quiet" onClick={onHome}>{t('home')}</Button>
      </motion.div>

      <motion.p variants={riseItem} className="text-sm text-ink/60">{t('disclaimer')}</motion.p>
    </motion.div>
  )
}

/** The confidence as a ring that fills up and a number that counts up. */
function ConfidenceRing({ d, mood }: { d: Diagnosis; mood: Mood }) {
  const { t } = useLocale()
  const reduce = useReducedMotion()
  const target = d.status === 'unsure' || d.status === 'not_this_crop' || d.status === 'not_a_crop' || !d.top ? 0 : Math.round(d.top.p * 100)
  const value = useMotionValue(reduce ? target : 0)
  const shown = useTransform(value, (v) => `${Math.round(v)}%`)
  const R = 34
  const C = 2 * Math.PI * R
  const dash = useTransform(value, (v) => C * (1 - v / 100))
  useEffect(() => {
    if (reduce) { value.set(target); return }
    const controls = animate(value, target, { duration: 1.4, delay: 0.35, ease: motionTokens.easing.smooth })
    return () => controls.stop()
  }, [reduce, target, value])
  if (target === 0) {
    return (
      <span className="flex h-[88px] w-[88px] items-center justify-center rounded-full bg-white/95 shadow-lg">
        {d.status === 'not_a_crop'
          ? <ImageOff size={38} className="text-mirch-600" aria-hidden />
          : <CircleHelp size={40} className="text-sarson-500" aria-hidden />}
      </span>
    )
  }
  return (
    <span className="relative flex h-[88px] w-[88px] items-center justify-center rounded-full bg-white/95 shadow-lg" aria-hidden>
      <svg viewBox="0 0 80 80" className="absolute inset-0 h-full w-full -rotate-90">
        <circle cx="40" cy="40" r={R} fill="none" stroke={MOOD[mood].track} strokeWidth="7" />
        <motion.circle cx="40" cy="40" r={R} fill="none" stroke={MOOD[mood].ring} strokeWidth="7" strokeLinecap="round" strokeDasharray={C} style={{ strokeDashoffset: dash }} />
      </svg>
      <span className="relative text-center leading-none">
        <motion.span className="block font-display text-xl font-extrabold text-ink">{shown}</motion.span>
        <span className="block text-[0.65rem] font-semibold text-ink/60">{t('sureShort')}</span>
      </span>
    </span>
  )
}

function Headline({ d }: { d: Diagnosis }) {
  const { locale, t } = useLocale()
  const percent = Math.round((d.top?.p ?? 0) * 100)
  const confidence = (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-bold ${d.confidence === 'high' ? 'bg-dhaan-100 text-khet-900' : 'bg-sarson-50 text-ink ring-1 ring-sarson-400/50'}`}>
      {t(confidenceKey(d))}, {t('percentSure', { percent })}
    </span>
  )
  if (d.status === 'not_a_crop') {
    return (
      <h2 className="flex items-center gap-2 text-[2rem] font-extrabold leading-tight text-ink">
        <ImageOff className="shrink-0 text-mirch-600" aria-hidden /> {t('notCropTitle')}
      </h2>
    )
  }
  if (d.status === 'unsure' || d.status === 'not_this_crop' || !d.top) {
    return (
      <h2 className="flex items-center gap-2 text-[2rem] font-extrabold text-ink">
        <CircleHelp className="shrink-0 text-sarson-500" aria-hidden /> {t('unsureTitle')}
      </h2>
    )
  }
  const facts = DISEASES[d.top.id]
  const text = locale.diseases[d.top.id]
  if (d.status === 'healthy') {
    return (
      <>
        <h2 className="flex items-center gap-2 text-[2rem] font-extrabold text-khet-900">
          <HeartPulse className="shrink-0 text-dhaan-500" aria-hidden /> {t('healthyTitle')}
        </h2>
        <div className="mt-2">{confidence}</div>
      </>
    )
  }
  if (d.status === 'not_detected') {
    return <h2 className="text-[2rem] font-extrabold leading-tight text-khet-900">{t('notDetectedTitle', { disease: text.name })}</h2>
  }
  const KindIcon = facts.kind === 'pest' ? Bug : facts.kind === 'virus' ? ShieldAlert : Sprout
  return (
    <>
      <h2 className="text-[2rem] font-extrabold leading-[1.05] text-ink">{text.name}</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {confidence}
        <Pill className="bg-white text-ink ring-1 ring-khet-900/10"><KindIcon size={14} aria-hidden /> {locale.kinds[facts.kind]}</Pill>
      </div>
    </>
  )
}

/** Cause, signs, what to do, sprays and prevention for one disease. Also used by the crop guide. */
export function DiseaseDetails({ id, onCalc }: { id: AdviceId; onCalc?: (spray: Spray) => void }) {
  const { locale, t } = useLocale()
  const facts = ADVICE[id]
  const text = locale.diseases[id]
  const chemical = facts.sprays.filter((s) => !s.organic)
  const organic = facts.sprays.filter((s) => s.organic)
  const urgencyKey = facts.urgency === 'high' ? 'urgencyHigh' : facts.urgency === 'medium' ? 'urgencyMedium' : 'urgencyLow'
  return (
    <>
      {facts.urgency !== 'none' && (
        <motion.p
          variants={riseItem}
          className={`relative flex items-center gap-3 overflow-hidden rounded-2xl px-4 py-3.5 text-lg font-bold ${URGENCY_STYLE[facts.urgency]}`}
        >
          {facts.urgency === 'high' && (
            <motion.span
              aria-hidden
              className="absolute inset-0 bg-white/15"
              animate={{ opacity: [0, 1, 0] }}
              transition={{ duration: 2, repeat: 2 }}
            />
          )}
          <AlertTriangle className="relative shrink-0" aria-hidden /> <span className="relative">{t(urgencyKey)}</span>
        </motion.p>
      )}
      <motion.div variants={riseItem}>
        <Card className="space-y-4">
          <Section title={t('causeTitle')}><p>{text.cause}</p></Section>
          <Section title={t('signsTitle')}><Bullets items={text.symptoms} /></Section>
        </Card>
      </motion.div>
      <motion.div variants={riseItem}>
        <Card className="space-y-4 ring-2 ring-khet-900/80">
          <Section title={t('whatToDo')}><Bullets items={text.actions} /></Section>
          {facts.sprays.length > 0 ? (
            <Section title={t('sprayTitle')}>
              <div className="space-y-2.5">
                {[...chemical, ...organic].map((s) => <SprayCard key={s.product} spray={s} />)}
              </div>
              {onCalc && (
                <Button tone="action" className="mt-3" onClick={() => onCalc(chemical[0] ?? organic[0])}>
                  <Calculator aria-hidden /> {t('calcOpen')}
                </Button>
              )}
            </Section>
          ) : (
            <p className="rounded-xl bg-mitti-50 p-3 font-semibold">{t('noSprayCure')}</p>
          )}
        </Card>
      </motion.div>
      {text.prevention.length > 0 && (
        <motion.div variants={riseItem}>
          <Card className="bg-dhaan-50"><Section title={t('preventionTitle')}><Bullets items={text.prevention} /></Section></Card>
        </motion.div>
      )}
      {facts.sprays.length > 0 && <SafetyNote />}
    </>
  )
}

/** Spray safety, folded away; opens with a slide instead of a jump. */
export function SafetyNote() {
  const { locale, t } = useLocale()
  const [open, setOpen] = useState(false)
  return (
    <motion.div variants={riseItem} className="overflow-hidden rounded-2xl bg-sarson-50 ring-1 ring-sarson-400/50">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center gap-2 p-4 text-left font-bold text-ink">
        <AlertTriangle size={20} className="shrink-0 text-sarson-500" aria-hidden />
        <span className="flex-1">{t('safetyTitle')}</span>
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={springs.snappy} aria-hidden className="text-sarson-500">▾</motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: motionTokens.duration.normal, ease: motionTokens.easing.smooth }}
          >
            <div className="px-4 pb-4"><Bullets items={locale.safety} /></div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
