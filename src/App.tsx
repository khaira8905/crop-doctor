import { Loader2 } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { CropPicker } from './components/CropPicker'
import { FieldSaveCard } from './components/FieldSaveCard'
import { FieldTest } from './components/FieldTest'
import { Header } from './components/Header'
import { HistoryView } from './components/HistoryView'
import { Home } from './components/Home'
import { LanguagePicker } from './components/LanguagePicker'
import { NutrientCheck } from './components/NutrientCheck'
import { PhotoStep } from './components/PhotoStep'
import { ResultView } from './components/ResultView'
import { Button, Card } from './components/ui'
import type { CropId } from './data/catalog'
import { diagnose, type Diagnosis } from './lib/diagnose'
import { clearFieldSettings, loadFieldSettings, uploadPending, type FieldSettings } from './lib/fieldTest'
import { addHistory, clearHistory, loadHistory, type HistoryEntry } from './lib/history'
import { analyse, loadModel, thumbnail } from './lib/model'
import { LOCALES, LocaleContext, getLocale, makeT, type LocaleState } from './locales'

type Screen =
  | { name: 'home' }
  | { name: 'crop' }
  | { name: 'photo'; crop: CropId }
  | { name: 'working'; crop: CropId; modelLoading: boolean }
  | { name: 'result'; crop: CropId; diagnosis: Diagnosis; photoUrl: string; photo: File; modelVersion: string }
  | { name: 'error'; crop: CropId }
  | { name: 'nutrient' }
  | { name: 'history' }
  | { name: 'field'; openId?: string }

const LANG_KEY = 'crop-doctor:lang'

export default function App() {
  const [lang, setLang] = useState<string | null>(() => localStorage.getItem(LANG_KEY))
  const [screen, setScreen] = useState<Screen>({ name: 'home' })
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory())
  const [modelReady, setModelReady] = useState(false)
  const [fieldSettings, setFieldSettings] = useState<FieldSettings | null>(() => loadFieldSettings())
  const { offlineReady: [swReady] } = useRegisterSW()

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
    document.title = `${locale.ui.appName} · ${locale.code === 'hi' ? 'Crop Doctor' : 'फसल डॉक्टर'}`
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

  // Release the previous photo when leaving a result.
  useEffect(() => {
    if (screen.name !== 'result') return
    const url = screen.photoUrl
    return () => URL.revokeObjectURL(url)
  }, [screen])

  const check = useCallback(async (crop: CropId, file: File) => {
    setScreen({ name: 'working', crop, modelLoading: !modelReady })
    try {
      const raw = await analyse(file)
      setModelReady(true)
      const diagnosis = diagnose(raw.probs, raw.similarity, crop, raw.meta, raw.contrast)
      const photoUrl = URL.createObjectURL(file)
      const modelVersion = raw.meta.version ?? raw.meta.config ?? 'unknown'
      setScreen({ name: 'result', crop, diagnosis, photoUrl, photo: file, modelVersion })
      const thumb = await thumbnail(file).catch(() => '')
      setHistory(addHistory({
        id: crypto.randomUUID?.() ?? String(Date.now()),
        at: new Date().toISOString(),
        crop,
        status: diagnosis.status,
        classId: diagnosis.top?.id ?? null,
        confidence: diagnosis.top?.p ?? null,
        thumb,
      }))
    } catch (err) {
      console.error(err)
      setScreen({ name: 'error', crop })
    }
  }, [modelReady])

  if (!lang) {
    return (
      <LocaleContext.Provider value={ctx}>
        <LanguagePicker onPick={ctx.setLanguage} />
      </LocaleContext.Provider>
    )
  }

  const home = () => setScreen({ name: 'home' })
  const back: (() => void) | undefined = (() => {
    switch (screen.name) {
      case 'crop': case 'nutrient': case 'history': case 'field': return home
      case 'photo': return () => setScreen({ name: 'crop' })
      case 'result': case 'error': return () => setScreen({ name: 'photo', crop: screen.crop })
      default: return undefined
    }
  })()
  const t = ctx.t

  return (
    <LocaleContext.Provider value={ctx}>
      <Header onBack={back} onHome={home} />
      <main className="mx-auto max-w-xl px-4 pb-16 pt-4" key={screen.name}>
        {screen.name === 'home' && (
          <Home
            offlineReady={swReady || modelReady}
            historyCount={history.length}
            onCheck={() => setScreen({ name: 'crop' })}
            onNutrients={() => setScreen({ name: 'nutrient' })}
            onHistory={() => setScreen({ name: 'history' })}
            fieldMode={fieldSettings !== null}
            onFieldTest={() => setScreen({ name: 'field' })}
          />
        )}
        {screen.name === 'crop' && <CropPicker onPick={(crop) => setScreen({ name: 'photo', crop })} onNutrients={() => setScreen({ name: 'nutrient' })} />}
        {screen.name === 'photo' && <PhotoStep crop={screen.crop} onPhoto={(file) => check(screen.crop, file)} />}
        {screen.name === 'working' && (
          <div className="flex flex-col items-center gap-4 py-16 text-center" role="status">
            <Loader2 size={56} className="animate-spin text-leaf-700" aria-hidden />
            <p className="text-xl font-semibold">{screen.modelLoading ? t('loadingModel') : t('analysing')}</p>
          </div>
        )}
        {screen.name === 'result' && (
          <ResultView
            diagnosis={screen.diagnosis}
            photoUrl={screen.photoUrl}
            onRetake={() => setScreen({ name: 'photo', crop: screen.crop })}
            onNutrients={() => setScreen({ name: 'nutrient' })}
            onHome={home}
          />
        )}
        {screen.name === 'result' && fieldSettings && (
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
          <Card className="space-y-3">
            <h2 className="text-2xl font-bold">{t('errorTitle')}</h2>
            <p>{t('errorBody')}</p>
            <Button onClick={() => setScreen({ name: 'photo', crop: screen.crop })}>{t('retake')}</Button>
          </Card>
        )}
        {screen.name === 'nutrient' && <NutrientCheck onDone={home} />}
        {screen.name === 'history' && (
          <HistoryView entries={history} onClear={() => { clearHistory(); setHistory([]) }} />
        )}
      </main>
    </LocaleContext.Provider>
  )
}
