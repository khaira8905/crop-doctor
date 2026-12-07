import { CheckCircle2, CloudOff, FlaskConical, Loader2, MapPin } from 'lucide-react'
import { useState } from 'react'
import type { Diagnosis } from '../lib/diagnose'
import { pendingSamples, photoForUpload, queueSample, sampleFromCheck, uploadPending, type FieldSettings } from '../lib/fieldTest'
import { useLocale } from '../locales'
import { Button, Card } from './ui'

const PLACE_KEY = 'crop-doctor:field-place'
export const fieldInput = 'w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-base focus:border-leaf-700 focus:outline-none'

type SaveState =
  | { kind: 'idle' }
  | { kind: 'saving' }
  | { kind: 'done'; id: string; sent: boolean }
  | { kind: 'error'; message: string }

/** Under a result, in field test mode: save the photo and the app's answer as a sample. */
export function FieldSaveCard({ diagnosis, photo, modelVersion, settings, onOpinions }: {
  diagnosis: Diagnosis
  photo: Blob
  modelVersion: string
  settings: FieldSettings
  onOpinions: (id: string) => void
}) {
  const { locale, t } = useLocale()
  const [place, setPlace] = useState(() => localStorage.getItem(PLACE_KEY) ?? '')
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null)
  const [gps, setGps] = useState<'idle' | 'busy' | 'failed'>('idle')
  const [state, setState] = useState<SaveState>({ kind: 'idle' })

  const locate = () => {
    if (!navigator.geolocation) return setGps('failed')
    setGps('busy')
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setCoords({ lat: Math.round(p.coords.latitude * 1e5) / 1e5, lon: Math.round(p.coords.longitude * 1e5) / 1e5 })
        setGps('idle')
      },
      () => setGps('failed'),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    )
  }

  const save = async () => {
    setState({ kind: 'saving' })
    try {
      localStorage.setItem(PLACE_KEY, place)
      const id = crypto.randomUUID()
      const sample = sampleFromCheck(diagnosis, {
        id, tester: settings.tester, place, latitude: coords?.lat, longitude: coords?.lon, language: locale.code, modelVersion,
      })
      await queueSample(sample, await photoForUpload(photo))
      await uploadPending(settings.code).catch(() => undefined)
      const sent = !(await pendingSamples()).some((item) => item.sample.id === id)
      setState({ kind: 'done', id, sent })
    } catch (err) {
      setState({ kind: 'error', message: err instanceof Error ? err.message : String(err) })
    }
  }

  return (
    <Card className="space-y-3 ring-2 ring-sky-300">
      <h3 className="flex items-center gap-2 text-lg font-bold text-sky-950">
        <FlaskConical size={20} aria-hidden /> {t('fieldSaveTitle')}
      </h3>
      {state.kind === 'done' ? (
        <>
          <p className="flex items-center gap-2 font-semibold" role="status">
            {state.sent ? <CheckCircle2 className="text-leaf-700" aria-hidden /> : <CloudOff className="text-amber-700" aria-hidden />}
            {state.sent ? t('fieldSaved') : t('fieldQueued')}
          </p>
          {state.sent && <Button tone="secondary" onClick={() => onOpinions(state.id)}>{t('fieldAddOpinions')}</Button>}
        </>
      ) : (
        <>
          <label className="block space-y-1">
            <span className="text-sm font-semibold">{t('fieldPlace')}</span>
            <input className={fieldInput} value={place} maxLength={200} onChange={(e) => setPlace(e.target.value)} />
          </label>
          <div className="flex items-center gap-3 text-sm">
            <button type="button" onClick={locate} disabled={gps === 'busy'} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 font-semibold text-sky-900 ring-1 ring-sky-300">
              {gps === 'busy' ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <MapPin size={16} aria-hidden />} {t('fieldGps')}
            </button>
            {coords && <span className="text-stone-600">{coords.lat}, {coords.lon}</span>}
            {gps === 'failed' && <span className="text-amber-800">{t('fieldGpsFailed')}</span>}
          </div>
          <Button onClick={save} disabled={state.kind === 'saving'}>
            {state.kind === 'saving' && <Loader2 className="animate-spin" aria-hidden />} {state.kind === 'saving' ? t('fieldSaving') : t('fieldSave')}
          </Button>
          {state.kind === 'error' && <p className="text-red-700" role="alert">{t('fieldError', { error: state.message })}</p>}
        </>
      )}
    </Card>
  )
}
