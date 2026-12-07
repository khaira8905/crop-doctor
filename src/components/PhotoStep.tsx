import { Camera, ImageUp, Info, Sun } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useRef, type ChangeEvent } from 'react'
import { CROP_EMOJI, DISEASES, SINGLE_DISEASE_CROPS, classesForCrop, type CropId } from '../data/catalog'
import { CROP_PHOTO } from '../data/cropPhotos'
import { motionTokens, riseItem, springs, staggerList } from '../lib/motion'
import { useLocale } from '../locales'
import { Bullets } from './ui'

export function PhotoStep({ crop, onPhoto }: { crop: CropId; onPhoto: (file: File) => void }) {
  const { locale, t } = useLocale()
  const reduce = useReducedMotion()
  const cameraRef = useRef<HTMLInputElement>(null)
  const galleryRef = useRef<HTMLInputElement>(null)
  const limited = SINGLE_DISEASE_CROPS.includes(crop)
  const onlyDisease = classesForCrop(crop).find((c) => DISEASES[c].kind !== 'healthy')
  const photo = CROP_PHOTO[crop]

  const pick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (file) onPhoto(file)
  }

  return (
    <motion.div className="space-y-5" variants={staggerList} initial={reduce ? false : 'hidden'} animate="visible">
      <motion.div variants={riseItem} className="flex items-center gap-3 rounded-[22px] p-2 pr-4" style={{ background: photo?.tint ?? '#fff' }}>
        <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-[16px] bg-white/60">
          {photo ? (
            <img src={photo.src} alt="" className={photo.kind === 'field' ? 'h-full w-full object-cover' : 'h-full w-full object-contain p-1'} />
          ) : (
            <span aria-hidden className="flex h-full items-center justify-center text-4xl">{CROP_EMOJI[crop]}</span>
          )}
        </span>
        <span className="min-w-0">
          <span className="block text-sm text-ink/60">{t('cropLabel')}</span>
          <span className="block font-display text-xl font-bold leading-tight">{locale.crops[crop]}</span>
        </span>
      </motion.div>

      <motion.h2 variants={riseItem} className="text-[2rem] font-extrabold leading-tight text-khet-900">{t('photoTitle')}</motion.h2>

      {limited && onlyDisease && (
        <motion.p variants={riseItem} className="flex gap-2 rounded-2xl bg-sarson-50 p-3 text-ink ring-1 ring-sarson-400/40">
          <Info className="mt-0.5 shrink-0 text-sarson-500" size={20} aria-hidden />
          {t('limitedCrop', { disease: locale.diseases[onlyDisease].name })}
        </motion.p>
      )}

      <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={pick} data-testid="camera-input" />
      <input ref={galleryRef} type="file" accept="image/*" className="hidden" onChange={pick} data-testid="gallery-input" />

      <motion.div variants={riseItem} className="relative">
        {!reduce && <span aria-hidden className="absolute inset-0 animate-breathe rounded-[28px] ring-4 ring-sarson-300" />}
        <motion.button
          type="button"
          onClick={() => cameraRef.current?.click()}
          whileHover={{ scale: motionTokens.scale.pop }}
          whileTap={{ scale: motionTokens.scale.press, y: 3 }}
          transition={springs.snappy}
          className="relative flex min-h-24 w-full items-center justify-center gap-4 rounded-[28px] bg-sarson-400 font-display text-[1.7rem] font-extrabold text-khet-950 shadow-[0_8px_0_-2px_var(--color-sarson-500)]"
        >
          <span className="flex h-14 w-14 items-center justify-center rounded-[18px] bg-khet-900 text-sarson-300">
            <Camera size={32} aria-hidden />
          </span>
          {t('takePhoto')}
        </motion.button>
      </motion.div>

      <motion.button
        variants={riseItem}
        type="button"
        onClick={() => galleryRef.current?.click()}
        whileTap={{ scale: motionTokens.scale.press, y: 2 }}
        className="flex min-h-16 w-full items-center justify-center gap-3 rounded-[22px] bg-white text-xl font-bold text-khet-900 ring-2 ring-inset ring-khet-900/80"
      >
        <ImageUp size={26} aria-hidden /> {t('uploadPhoto')}
      </motion.button>

      <motion.div variants={riseItem} className="rounded-[22px] bg-khet-900 p-5 text-white">
        <h3 className="mb-3 flex items-center gap-2 text-lg font-bold text-sarson-300">
          <Sun size={20} aria-hidden /> {t('tipsTitle')}
        </h3>
        <div className="[&_li_svg]:text-sarson-400">
          <Bullets items={locale.photoTips} />
        </div>
      </motion.div>
    </motion.div>
  )
}
