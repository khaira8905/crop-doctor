import { CloudRain, Loader2, LocateFixed, Moon, RefreshCw, Sun, Thermometer, Wind } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import { riseItem, springs, staggerList } from '../lib/motion'
import { bestWindow, fetchForecast, loadForecast, rateHours, saveForecast, upcoming, type RatedHour, type SavedForecast, type Verdict } from '../lib/tools'
import { useLocale } from '../locales'
import { Contours, KineticText } from './fx'
import { Button } from './ui'

const SHOWN_HOURS = 24

const COLOR: Record<Verdict, { bar: string; card: string; icon: string }> = {
  good: { bar: 'bg-dhaan-500', card: 'bg-dhaan-500 text-white', icon: 'text-sarson-300' },
  caution: { bar: 'bg-sarson-400', card: 'bg-sarson-400 text-khet-950', icon: 'text-khet-900' },
  bad: { bar: 'bg-mirch-600', card: 'bg-mirch-600 text-white', icon: 'text-white' },
  night: { bar: 'bg-khet-900/25', card: 'bg-khet-900 text-white', icon: 'text-sarson-300' },
}

type State = { kind: 'idle' } | { kind: 'busy' } | { kind: 'error'; what: 'location' | 'forecast' }

/** Rain, wind and heat for the next day, turned into "spray now / wait". Needs internet. */
export function SprayWeather() {
  const { locale, t } = useLocale()
  const reduce = useReducedMotion()
  const [saved, setSaved] = useState<SavedForecast | null>(() => loadForecast())
  const [state, setState] = useState<State>({ kind: 'idle' })

  const ask = () => {
    if (!('geolocation' in navigator)) return setState({ kind: 'error', what: 'location' })
    setState({ kind: 'busy' })
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const hours = await fetchForecast(pos.coords.latitude, pos.coords.longitude)
          setSaved(saveForecast(hours))
          setState({ kind: 'idle' })
        } catch {
          setState({ kind: 'error', what: 'forecast' })
        }
      },
      () => setState({ kind: 'error', what: 'location' }),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 30 * 60 * 1000 },
    )
  }

  const rated = saved ? rateHours(upcoming(saved.hours)) : []
  const shown = rated.slice(0, SHOWN_HOURS)
  const now = shown[0]
  const best = bestWindow(shown)
  const lang = locale.code === 'hi' ? 'hi-IN' : 'en-IN'
  const hourFmt = new Intl.DateTimeFormat(lang, { hour: 'numeric' })
  const dayHourFmt = new Intl.DateTimeFormat(lang, { weekday: 'long', hour: 'numeric' })
  const today = new Date().toDateString()
  /** "6 am", or "Tuesday 6 am" when it is not today. */
  const when = (local: string) => {
    const d = new Date(local)
    return d.toDateString() === today ? hourFmt.format(d) : dayHourFmt.format(d)
  }
  const timeFmt = new Intl.DateTimeFormat(locale.code === 'hi' ? 'hi-IN' : 'en-IN', { weekday: 'short', hour: 'numeric', minute: '2-digit' })
  const busy = state.kind === 'busy'

  return (
    <motion.div className="space-y-4" variants={staggerList} initial={reduce ? false : 'hidden'} animate="visible">
      <div className="pt-1">
        <h2 className="text-[2.3rem] font-extrabold leading-[1] text-khet-900"><KineticText text={t('weatherTitle')} /></h2>
        <motion.p variants={riseItem} className="mt-2 text-lg text-khet-900/70">{t('weatherSub')}</motion.p>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {now ? (
          <motion.section
            key={`${saved?.at}-${now.time}`}
            initial={reduce ? false : { opacity: 0, scale: 0.92, rotate: -1 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={springs.gentle}
            className={`relative overflow-hidden rounded-[28px] p-5 ${COLOR[now.verdict].card}`}
            aria-live="polite"
          >
            <Contours className="pointer-events-none absolute inset-0 h-full w-full text-white/[0.15]" />
            <div className="relative flex items-start gap-4">
              <VerdictIcon h={now} className={COLOR[now.verdict].icon} />
              <div className="min-w-0">
                <p className="font-display text-[1.7rem] font-extrabold leading-tight">{headline(now, t)}</p>
                <p className="mt-1 font-semibold opacity-90">{reason(now, t)}</p>
              </div>
            </div>
            <div className="relative mt-4 flex flex-wrap gap-2 text-sm font-bold">
              <Chip><CloudRain size={16} aria-hidden /> {t('weatherRain', { p: Math.round(now.rainProb) })}</Chip>
              <Chip><Wind size={16} aria-hidden /> {t('weatherWind', { v: Math.round(now.windKmh) })}</Chip>
              <Chip><Thermometer size={16} aria-hidden /> {t('weatherTemp', { v: Math.round(now.tempC) })}</Chip>
            </div>
          </motion.section>
        ) : (
          <motion.section key="empty" variants={riseItem} className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-sky-600 to-khet-800 p-5 text-white">
            <Contours drift={!reduce} className="pointer-events-none absolute inset-0 h-full w-full text-white/[0.15]" />
            <div className="relative flex items-center gap-4">
              <motion.span animate={reduce ? undefined : { rotate: 360 }} transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}>
                <Sun size={64} className="text-sarson-300" aria-hidden />
              </motion.span>
              <p className="text-lg leading-snug">{t('weatherPrivacy')}</p>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {shown.length > 0 && (
        <motion.section variants={riseItem} className="space-y-3 rounded-[22px] bg-white p-4 ring-1 ring-khet-900/10">
          <p className="font-display text-lg font-bold text-khet-900">{best ? t('weatherBest', { from: when(best[0]), to: hourFmt.format(new Date(best[1])) }) : t('weatherNoGood')}</p>
          <p className="text-sm font-semibold text-khet-900/60">{t('weatherNext')}</p>
          <div className="-mx-1 overflow-x-auto px-1 pb-1">
            <div className="flex h-36 items-end gap-1" role="list">
              {shown.map((h, i) => (
                <div key={h.time} role="listitem" className="flex w-6 shrink-0 flex-col items-center gap-1" aria-label={`${hourFmt.format(new Date(h.time))}: ${verdictWord(h.verdict, t)}`}>
                  <div className="flex h-28 w-full items-end">
                    <motion.div
                      className={`w-full rounded-t-md ${COLOR[h.verdict].bar} ${best && h.time >= best[0] && h.time < best[1] ? 'ring-2 ring-sarson-400 ring-offset-1' : ''}`}
                      initial={reduce ? false : { height: 0 }}
                      animate={{ height: `${Math.max(18, h.verdict === 'night' ? 18 : 30 + h.rainProb * 0.7)}%` }}
                      transition={{ ...springs.gentle, delay: 0.1 + i * 0.025 }}
                    />
                  </div>
                  <span className="text-[0.65rem] font-semibold leading-none text-khet-900/60">{hourFmt.format(new Date(h.time)).replace(/\s?(am|pm|AM|PM|पूर्वाह्न|अपराह्न)/, '')}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-3 text-sm font-semibold text-khet-900/70" aria-hidden>
            {(['good', 'caution', 'bad', 'night'] as Verdict[]).map((v) => (
              <span key={v} className="flex items-center gap-1.5"><span className={`h-3 w-3 rounded ${COLOR[v].bar}`} /> {verdictWord(v, t)}</span>
            ))}
          </div>
        </motion.section>
      )}

      {state.kind === 'error' && (
        <motion.p initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} className="rounded-2xl bg-mirch-600/10 p-3 font-semibold text-mirch-600" role="alert">
          {state.what === 'location' ? t('weatherNoLocation') : t('weatherFailed')}
        </motion.p>
      )}

      <motion.div variants={riseItem}>
        <Button tone={saved ? 'secondary' : 'action'} onClick={ask} disabled={busy}>
          {busy ? <Loader2 className="animate-spin" aria-hidden /> : saved ? <RefreshCw aria-hidden /> : <LocateFixed aria-hidden />}
          {busy ? t('weatherLoading') : saved ? t('weatherRefresh') : t('weatherAsk')}
        </Button>
      </motion.div>

      {saved && <p className="text-sm text-khet-900/60">{t('weatherUpdated', { time: timeFmt.format(new Date(saved.at)) })} · {t('weatherPrivacy')}</p>}
      <p className="text-xs text-khet-900/50">{t('weatherSource')}</p>
    </motion.div>
  )
}

type T = ReturnType<typeof useLocale>['t']

function headline(h: RatedHour, t: T) {
  return h.verdict === 'good' ? t('weatherNowGood') : h.verdict === 'caution' ? t('weatherNowCaution') : h.verdict === 'bad' ? t('weatherNowBad') : t('weatherNowNight')
}

function reason(h: RatedHour, t: T) {
  if (h.reason === 'night') return ''
  return h.reason === 'rain' ? t('weatherReasonRain') : h.reason === 'wind' ? t('weatherReasonWind') : h.reason === 'hot' ? t('weatherReasonHot') : t('weatherReasonFine')
}

function verdictWord(v: Verdict, t: T) {
  return v === 'good' ? t('weatherGood') : v === 'caution' ? t('weatherCaution') : v === 'bad' ? t('weatherBad') : t('weatherNight')
}

function Chip({ children }: { children: React.ReactNode }) {
  return <span className="flex items-center gap-1.5 rounded-full bg-black/15 px-3 py-1">{children}</span>
}

/** The icon for the hour, with a small motion of its own: rain falls, wind sways, sun turns. */
function VerdictIcon({ h, className }: { h: RatedHour; className: string }) {
  const reduce = useReducedMotion()
  const common = `h-16 w-16 shrink-0 ${className}`
  if (h.reason === 'night') return <Moon className={common} aria-hidden />
  if (h.reason === 'rain') {
    return (
      <motion.span animate={reduce ? undefined : { y: [0, 4, 0] }} transition={{ duration: 1.2, repeat: Infinity }}>
        <CloudRain className={common} aria-hidden />
      </motion.span>
    )
  }
  if (h.reason === 'wind') {
    return (
      <motion.span animate={reduce ? undefined : { x: [0, 6, 0], skewX: [0, -6, 0] }} transition={{ duration: 1.6, repeat: Infinity }}>
        <Wind className={common} aria-hidden />
      </motion.span>
    )
  }
  if (h.reason === 'hot') {
    return (
      <motion.span animate={reduce ? undefined : { scale: [1, 1.12, 1] }} transition={{ duration: 1.4, repeat: Infinity }}>
        <Thermometer className={common} aria-hidden />
      </motion.span>
    )
  }
  return (
    <motion.span animate={reduce ? undefined : { rotate: 360 }} transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}>
      <Sun className={common} aria-hidden />
    </motion.span>
  )
}
