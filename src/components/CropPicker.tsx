import { Phone, Sprout } from 'lucide-react'
import { useState } from 'react'
import { CROP_EMOJI, KISAN_CALL_CENTRE, PHOTO_CROPS, type CropId } from '../data/catalog'
import { useLocale } from '../locales'
import { Button, Card } from './ui'

export function CropPicker({ onPick, onNutrients }: { onPick: (crop: CropId) => void; onNutrients: () => void }) {
  const { locale, t } = useLocale()
  const [other, setOther] = useState(false)

  if (other) {
    return (
      <div className="space-y-4">
        <Card className="space-y-2">
          <p className="text-lg">{t('otherCropNote')}</p>
        </Card>
        <Button onClick={onNutrients}>{t('checkNutrients')}</Button>
        <a href={`tel:${KISAN_CALL_CENTRE}`} className="flex min-h-14 items-center justify-center gap-3 rounded-2xl border-2 border-leaf-800 bg-white px-5 text-lg font-semibold text-leaf-900">
          <Phone aria-hidden /> {t('callKcc')}: {KISAN_CALL_CENTRE}
        </a>
        <Button tone="quiet" onClick={() => setOther(false)}>{t('back')}</Button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-leaf-900">{t('pickCrop')}</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {PHOTO_CROPS.map((crop) => (
          <button
            key={crop}
            type="button"
            onClick={() => onPick(crop)}
            className="flex min-h-28 flex-col items-center justify-center gap-1 rounded-2xl bg-white p-3 text-center shadow-sm ring-1 ring-black/5 active:bg-leaf-50"
          >
            <span className="text-4xl" aria-hidden>{CROP_EMOJI[crop]}</span>
            <span className="text-base font-semibold leading-tight">{locale.crops[crop]}</span>
          </button>
        ))}
        <button
          type="button"
          onClick={() => setOther(true)}
          className="flex min-h-28 flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-stone-400 bg-soil-100 p-3 text-center active:bg-soil-50"
        >
          <Sprout size={36} className="text-soil-700" aria-hidden />
          <span className="text-base font-semibold leading-tight">{t('otherCrop')}</span>
          <span className="text-xs text-stone-600">{t('otherCropSub')}</span>
        </button>
      </div>
    </div>
  )
}
