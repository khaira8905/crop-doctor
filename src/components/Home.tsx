import { Camera, CheckCircle2, FlaskConical, History, Loader2, ShieldCheck } from 'lucide-react'
import { useLocale } from '../locales'
import { LeafPicture } from './LeafPicture'
import { Card } from './ui'

export function Home({ offlineReady, onCheck, onNutrients, onHistory, historyCount, fieldMode, onFieldTest }: {
  offlineReady: boolean
  fieldMode: boolean
  onFieldTest: () => void
  onCheck: () => void
  onNutrients: () => void
  onHistory: () => void
  historyCount: number
}) {
  const { t } = useLocale()
  return (
    <div className="space-y-4">
      <p className="text-lg text-stone-700">{t('tagline')}</p>

      <button type="button" onClick={onCheck} className="flex w-full items-center gap-4 rounded-3xl bg-leaf-800 p-5 text-left text-white shadow-md active:bg-leaf-900">
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/15">
          <Camera size={36} aria-hidden />
        </span>
        <span>
          <span className="block text-2xl font-bold">{t('checkCrop')}</span>
          <span className="block text-white/85">{t('checkCropSub')}</span>
        </span>
      </button>

      <button type="button" onClick={onNutrients} className="flex w-full items-center gap-4 rounded-3xl bg-white p-5 text-left shadow-sm ring-2 ring-amber-300 active:bg-amber-50">
        <LeafPicture pattern="old_between_veins" className="h-16 w-16 shrink-0" />
        <span>
          <span className="block text-xl font-bold text-stone-900">{t('nutrientCheck')}</span>
          <span className="block text-stone-600">{t('nutrientCheckSub')}</span>
        </span>
      </button>

      {historyCount > 0 && (
        <button type="button" onClick={onHistory} className="flex min-h-14 w-full items-center gap-3 rounded-2xl bg-white px-5 font-semibold text-leaf-900 shadow-sm ring-1 ring-black/5">
          <History aria-hidden /> {t('pastChecks')} ({historyCount})
        </button>
      )}

      <Card className="space-y-2 text-sm text-stone-700">
        <p className="flex items-center gap-2">
          {offlineReady ? <CheckCircle2 size={18} className="text-leaf-700" aria-hidden /> : <Loader2 size={18} className="animate-spin" aria-hidden />}
          {offlineReady ? t('offlineReady') : t('offlinePreparing')}
        </p>
        <p className="flex items-center gap-2">
          <ShieldCheck size={18} className="text-leaf-700" aria-hidden /> {t('modelNote')}
        </p>
        {fieldMode && (
          <p className="flex items-center gap-2 font-semibold text-sky-900">
            <FlaskConical size={18} aria-hidden /> {t('fieldTestOn')}
          </p>
        )}
      </Card>

      <button type="button" onClick={onFieldTest} className="flex min-h-12 w-full items-center gap-3 rounded-2xl px-4 text-left text-sm text-stone-600 ring-1 ring-stone-200">
        <FlaskConical size={18} aria-hidden />
        <span><span className="font-semibold text-stone-800">{t('fieldTest')}</span> · {t('fieldTestSub')}</span>
      </button>
    </div>
  )
}
