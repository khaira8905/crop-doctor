import { Camera, ImageUp, Info } from 'lucide-react'
import { useRef, type ChangeEvent } from 'react'
import { CROP_EMOJI, DISEASES, SINGLE_DISEASE_CROPS, classesForCrop, type CropId } from '../data/catalog'
import { useLocale } from '../locales'
import { Bullets, Card } from './ui'

export function PhotoStep({ crop, onPhoto }: { crop: CropId; onPhoto: (file: File) => void }) {
  const { locale, t } = useLocale()
  const cameraRef = useRef<HTMLInputElement>(null)
  const galleryRef = useRef<HTMLInputElement>(null)
  const limited = SINGLE_DISEASE_CROPS.includes(crop)
  const onlyDisease = classesForCrop(crop).find((c) => DISEASES[c].kind !== 'healthy')

  const pick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (file) onPhoto(file)
  }

  return (
    <div className="space-y-4">
      <p className="flex items-center gap-2 text-lg">
        <span className="text-3xl" aria-hidden>{CROP_EMOJI[crop]}</span>
        <span className="text-stone-600">{t('cropLabel')}:</span>
        <span className="font-bold">{locale.crops[crop]}</span>
      </p>
      <h2 className="text-2xl font-bold text-leaf-900">{t('photoTitle')}</h2>
      {limited && onlyDisease && (
        <p className="flex gap-2 rounded-xl bg-amber-100 p-3 text-amber-950">
          <Info className="mt-0.5 shrink-0" size={20} aria-hidden />
          {t('limitedCrop', { disease: locale.diseases[onlyDisease].name })}
        </p>
      )}

      <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={pick} data-testid="camera-input" />
      <input ref={galleryRef} type="file" accept="image/*" className="hidden" onChange={pick} data-testid="gallery-input" />

      <button type="button" onClick={() => cameraRef.current?.click()} className="flex min-h-20 w-full items-center justify-center gap-3 rounded-3xl bg-leaf-800 text-2xl font-bold text-white shadow-md active:bg-leaf-900">
        <Camera size={32} aria-hidden /> {t('takePhoto')}
      </button>
      <button type="button" onClick={() => galleryRef.current?.click()} className="flex min-h-16 w-full items-center justify-center gap-3 rounded-3xl border-2 border-leaf-800 bg-white text-xl font-semibold text-leaf-900 active:bg-leaf-50">
        <ImageUp size={28} aria-hidden /> {t('uploadPhoto')}
      </button>

      <Card>
        <h3 className="mb-2 font-bold text-leaf-900">{t('tipsTitle')}</h3>
        <Bullets items={locale.photoTips} />
      </Card>
    </div>
  )
}
