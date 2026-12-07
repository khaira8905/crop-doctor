import { AlertTriangle } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { CropGuide } from './components/CropGuide'
import { CropPicker } from './components/CropPicker'
import { CursorTrail } from './components/CursorTrail'
import { FieldSaveCard } from './components/FieldSaveCard'
import { FieldTest } from './components/FieldTest'
import { Contours } from './components/fx'
import { Header } from './components/Header'
import { HistoryView } from './components/HistoryView'
import { Home } from './components/Home'
import { LanguagePicker } from './components/LanguagePicker'
import { NutrientCheck } from './components/NutrientCheck'
import { PhotoStep } from './components/PhotoStep'
import { ResultView } from './components/ResultView'
import { Scanning } from './components/Scanning'
import { SprayCalc } from './components/SprayCalc'
import { SprayWeather } from './components/SprayWeather'
import { Button, Card } from './components/ui'
import { ADVICE, type AdviceId, type CropId, type Spray } from './data/catalog'
import { diagnose, type Diagnosis } from './lib/diagnose'
import { clearFieldSettings, loadFieldSettings, uploadPending, type FieldSettings } from './lib/fieldTest'
import { addHistory, clearHistory, loadHistory, type HistoryEntry } from './lib/history'
import { analyse, loadModel, thumbnail } from './lib/model'
import { motionTokens, springs } from './lib/motion'
import { LOCALES, LocaleContext, getLocale, makeT, type LocaleState } from './locales'

type Screen =
  | { name: 'home' }
  | { name: 'crop' }
  | { name: 'photo'; crop: CropId }
  | { name: 'working'; crop: CropId; modelLoading: boolean; photoUrl: string }
  /** `photo` is null when a past check is opened again from history (only its thumbnail is kept). */
  | { name: 'result'; crop: CropId; diagnosis: Diagnosis; photoUrl: string; photo: File | null; modelVersion: string; fromHistory?: boolean }
  | { name: 'error'; crop: CropId }
  | { name: 'nutrient' }
  | { name: 'history' }
  | { name: 'field'; openId?: string }
  | { name: 'guide'; crop?: CropId; disease?: AdviceId }
  /** `from` is the disease whose advice opened the calculator, to go back to it. */
  | { name: 'calc'; spray?: Spray; from?: AdviceId }
  | { name: 'weather' }

/** How deep each screen sits: moving deeper slides in from the right, going back from the left. */
function depth(s: Screen): number {
  switch (s.name) {
    case 'home': return 0
    case 'photo': return 2
    case 'working': return 3
    case 'result': case 'error': return 4
    case 'guide': return 1 + (s.crop ? 1 : 0) + (s.disease ? 1 : 0)
    case 'calc': return s.from ? 4 : 1
    default: return 1
  }
}

/** A screen counts as new (and slides in) when this changes. */
function screenKey(s: Screen): string {
  return s.name === 'guide' ? `guide-${s.crop ?? ''}-${s.disease ?? ''}` : s.name
}

const LANG_KEY = 'crop-doctor:lang'
/** Shortest time the scan screen stays up. */
const MIN_SCAN_MS = 1400

/** A past check, rebuilt well enough to show its advice again. */
function fromHistory(e: HistoryEntry): Diagnosis {
  return {
    status: e.status,
    crop: e.crop,
    top: e.classId ? { id: e.classId, p: e.confidence ?? 0 } : null,
    alternatives: [],
    // Old entries have no band: never claim more certainty than "Likely" for them.
    confidence: e.band ?? 'medium',
    similarity: 0,
    cropMass: 0,
    pickedCrop: e.pickedCrop,
    looksLike: e.looksLike,
  }
}

export default function App() {
  const [lang, setLang] = useState<string | null>(() => localStorage.getItem(LANG_KEY))
  const [screen, setScreen] = useState<Screen>({ name: 'home' })
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory())
  const [modelReady, setModelReady] = useState(false)
  const [fieldSettings, setFieldSettings] = useState<FieldSettings | null>(() => loadFieldSettings())
  // A phone keeps the installed copy until it notices a new one. Look for one each time the app
  // comes back to the screen and every half hour; the new copy then takes over and the page reloads.
  const { offlineReady: [swReady] } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (!registration) return
      const look = () => {
        if (navigator.onLine && document.visibilityState === 'visible') void registration.update().catch(() => undefined)
      }
      look()
      window.setInterval(look, 30 * 60 * 1000)
      document.addEventListener('visibilitychange', look)
    },
  })
  const reduce = useReducedMotion()

  const locale = getLocale(lang) ?? LOCALES[0]
  const ctx = useMemo<LocaleState>(() => ({
    locale,
    t: makeT(locale),
    setLanguage: (code) => {
      localStorage.setItem(LANG_KEY, code)
      setLang(code)
    },
  }), [locale])

  useEffect(() => {
    document.documentElement.lang = locale.code
    document.title = `${locale.ui.appName} · ${locale.code === 'hi' ? 'Fasal Saathi' : 'फसल साथी'}`
  }, [locale])

  // Load the model in the background once a language is chosen, so the first check is quick.
  useEffect(() => {
    if (!lang) return
    loadModel().then(() => setModelReady(true), () => setModelReady(false))
  }, [lang])

  // Field test mode: send samples saved without signal at start and whenever the phone is back online.
  useEffect(() => {
    if (!fieldSettings) return
    const send = () => void uploadPending(fieldSettings.code).catch(() => undefined)
    send()
    window.addEventListener('online', send)
    return () => window.removeEventListener('online', send)
  }, [fieldSettings])

  // Release the photo once nothing shows it any more (the scan and the result share one URL).
  const liveUrl = screen.name === 'working' || (screen.name === 'result' && !screen.fromHistory) ? screen.photoUrl : null
  useEffect(() => {
    if (!liveUrl) return
    return () => URL.revokeObjectURL(liveUrl)
  }, [liveUrl])

  // Each new screen starts at the top.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [screenKey(screen)])

  // Direction of the last move, for the slide.
  const key = screenKey(screen)
  const prevDepth = useRef(depth(screen))
  const direction = depth(screen) >= prevDepth.current ? 1 : -1
  useEffect(() => {
    prevDepth.current = depth(screen)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const check = useCallback(async (crop: CropId, file: File) => {
    const photoUrl = URL.createObjectURL(file)
    setScreen({ name: 'working', crop, modelLoading: !modelReady, photoUrl })
    try {
      // Once the model is warm a check takes a fraction of a second; keep the scan on screen long
      // enough to read, so the answer does not seem to appear from nowhere.
      const [raw] = await Promise.all([analyse(file), new Promise((r) => setTimeout(r, reduce ? 0 : MIN_SCAN_MS))])
      setModelReady(true)
      const diagnosis = diagnose(raw.probs, raw.similarity, crop, raw.meta, raw.contrast, raw.check)
      const modelVersion = raw.meta.version ?? raw.meta.config ?? 'unknown'
      setScreen({ name: 'result', crop, diagnosis, photoUrl, photo: file, modelVersion })
      const thumb = await thumbnail(file).catch(() => '')
      setHistory(addHistory({
        id: crypto.randomUUID?.() ?? String(Date.now()),
        at: new Date().toISOString(),
        crop: diagnosis.crop,
        status: diagnosis.status,
        classId: diagnosis.top?.id ?? null,
        confidence: diagnosis.top?.p ?? null,
        band: diagnosis.confidence,
        pickedCrop: diagnosis.pickedCrop,
        looksLike: diagnosis.looksLike,
        thumb,
      }))
    } catch (err) {
      console.error(err)
      setScreen({ name: 'error', crop })
    }
  }, [modelReady, reduce])

  if (!lang) {
    return (
      <LocaleContext.Provider value={ctx}>
        <CursorTrail />
        <LanguagePicker onPick={ctx.setLanguage} />
      </LocaleContext.Provider>
    )
  }

  const home = () => setScreen({ name: 'home' })
  const back: (() => void) | undefined = (() => {
    switch (screen.name) {
      case 'crop': case 'nutrient': case 'history': case 'field': return home
      case 'photo': return () => setScreen({ name: 'crop' })
      case 'result':
        if (screen.fromHistory) return () => setScreen({ name: 'history' })
        return () => setScreen({ name: 'photo', crop: screen.crop })
      case 'error': return () => setScreen({ name: 'photo', crop: screen.crop })
      case 'weather': return home
      case 'guide':
        if (screen.disease) return () => setScreen({ name: 'guide', crop: screen.crop })
        if (screen.crop) return () => setScreen({ name: 'guide' })
        return home
      case 'calc':
        if (screen.from) return () => setScreen({ name: 'guide', crop: ADVICE[screen.from!].crop, disease: screen.from })
        return home
      default: return undefined
    }
  })()
  const t = ctx.t

  return (
    <LocaleContext.Provider value={ctx}>
      {/* A survey map of the fields, drifting slowly behind every screen. */}
      <Contours drift={!reduce} className="pointer-events-none fixed inset-0 -z-10 h-full w-full text-khet-900/[0.07]" />
      <CursorTrail />
      <Header onBack={back} onHome={home} />
      <main className={`mx-auto overflow-x-clip px-4 pb-16 pt-4 ${screen.name === 'home' ? 'max-w-3xl' : 'max-w-xl'}`}>
        {/* Enter-only slide: the old screen leaves at once, so nothing stale can be tapped. */}
        <motion.div
          key={key}
          initial={reduce ? false : { opacity: 0, x: direction * motionTokens.distance.slide, scale: 0.97, filter: 'blur(6px)' }}
          animate={{ opacity: 1, x: 0, scale: 1, filter: 'blur(0px)', transitionEnd: { filter: 'none' } }}
          transition={springs.gentle}
        >
          {screen.name === 'home' && (
            <Home
              offlineReady={swReady || modelReady}
              historyCount={history.length}
              onCheck={() => setScreen({ name: 'crop' })}
              onNutrients={() => setScreen({ name: 'nutrient' })}
              onHistory={() => setScreen({ name: 'history' })}
              fieldMode={fieldSettings !== null}
              onFieldTest={() => setScreen({ name: 'field' })}
              onGuide={() => setScreen({ name: 'guide' })}
              onCalc={() => setScreen({ name: 'calc' })}
              onWeather={() => setScreen({ name: 'weather' })}
            />
          )}
          {screen.name === 'crop' && <CropPicker onPick={(crop) => setScreen({ name: 'photo', crop })} onNutrients={() => setScreen({ name: 'nutrient' })} onGuide={(crop) => setScreen({ name: 'guide', crop })} />}
          {screen.name === 'photo' && <PhotoStep crop={screen.crop} onPhoto={(file) => check(screen.crop, file)} />}
          {screen.name === 'working' && <Scanning photoUrl={screen.photoUrl} crop={screen.crop} modelLoading={screen.modelLoading} />}
          {screen.name === 'result' && (
            <ResultView
              diagnosis={screen.diagnosis}
              photoUrl={screen.photoUrl}
              onRetake={() => setScreen({ name: 'photo', crop: screen.crop })}
              onNutrients={() => setScreen({ name: 'nutrient' })}
              onHome={home}
              onCalc={(spray) => setScreen({ name: 'calc', spray })}
            />
          )}
          {screen.name === 'result' && fieldSettings && screen.photo && (
            <div className="mt-4">
              <FieldSaveCard
                diagnosis={screen.diagnosis}
                photo={screen.photo}
                modelVersion={screen.modelVersion}
                settings={fieldSettings}
                onOpinions={(id) => setScreen({ name: 'field', openId: id })}
              />
            </div>
          )}
          {screen.name === 'field' && (
            <FieldTest
              settings={fieldSettings}
              openId={screen.openId}
              onSettings={(s) => {
                if (!s) clearFieldSettings()
                setFieldSettings(s)
                if (!s) home()
              }}
            />
          )}
          {screen.name === 'error' && (
            <Card className="space-y-4">
              <AlertTriangle size={40} className="text-sarson-500" aria-hidden />
              <h2 className="text-[1.8rem] font-extrabold leading-tight">{t('errorTitle')}</h2>
              <p>{t('errorBody')}</p>
              <Button tone="action" onClick={() => setScreen({ name: 'photo', crop: screen.crop })}>{t('retake')}</Button>
            </Card>
          )}
          {screen.name === 'nutrient' && <NutrientCheck onDone={home} />}
          {screen.name === 'guide' && (
            <CropGuide
              crop={screen.crop}
              disease={screen.disease}
              onCrop={(crop) => setScreen({ name: 'guide', crop })}
              onDisease={(disease) => setScreen({ name: 'guide', crop: ADVICE[disease].crop, disease })}
              onCalc={(spray, from) => setScreen({ name: 'calc', spray, from })}
            />
          )}
          {screen.name === 'calc' && <SprayCalc spray={screen.spray} />}
          {screen.name === 'weather' && <SprayWeather />}
          {screen.name === 'history' && (
            <HistoryView
              entries={history}
              onClear={() => { clearHistory(); setHistory([]) }}
              onOpen={(e) => setScreen({
                name: 'result', crop: e.crop, diagnosis: fromHistory(e), photoUrl: e.thumb, photo: null, modelVersion: '', fromHistory: true,
              })}
            />
          )}
        </motion.div>
      </main>
    </LocaleContext.Provider>
  )
}
