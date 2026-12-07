import { BookOpen, Check, Phone, Sprout } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import { CROP_EMOJI, GUIDE_CROPS, KISAN_CALL_CENTRE, PHOTO_CROPS, TRIAL_CROPS, type CropId } from '../data/catalog'
import { CROP_PHOTO, FIELD_CROPS, FRUIT_CROPS } from '../data/cropPhotos'
import { motionTokens, riseItem, springs, staggerList } from '../lib/motion'
import { useLocale } from '../locales'
import { Button, Card, LinkButton } from './ui'

/** How long the chosen card shows its tick before the next screen slides in. */
const PICK_DELAY_MS = 320

export function CropPicker({ onPick, onNutrients, onGuide }: {
  onPick: (crop: CropId) => void
  onNutrients: () => void
  /** Open the crop guide for a crop the photo check does not know yet. */
  onGuide: (crop: CropId) => void
}) {
  const { t } = useLocale()
  const reduce = useReducedMotion()
  const [other, setOther] = useState(false)
  const [picked, setPicked] = useState<CropId | null>(null)

  const pick = (crop: CropId) => {
    if (picked) return
    setPicked(crop)
    window.setTimeout(() => onPick(crop), reduce ? 0 : PICK_DELAY_MS)
  }

  if (other) {
    return (
      <motion.div className="space-y-4" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={springs.gentle}>
        <Card className="space-y-2">
          <p className="text-lg">{t('otherCropNote')}</p>
        </Card>
        <Button onClick={onNutrients}>{t('checkNutrients')}</Button>
        <LinkButton href={`tel:${KISAN_CALL_CENTRE}`}>
          <Phone aria-hidden /> {t('callKcc')}: {KISAN_CALL_CENTRE}
        </LinkButton>
        <Button tone="quiet" onClick={() => setOther(false)}>{t('back')}</Button>
      </motion.div>
    )
  }

  const field = PHOTO_CROPS.filter((c) => FIELD_CROPS.includes(c))
  const veg = PHOTO_CROPS.filter((c) => !FIELD_CROPS.includes(c) && !FRUIT_CROPS.includes(c))
  const fruit = PHOTO_CROPS.filter((c) => FRUIT_CROPS.includes(c))

  return (
    <div className="space-y-6">
      <motion.h2
        initial={reduce ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="pt-1 text-[2rem] font-extrabold text-khet-900"
      >
        {t('pickCrop')}
      </motion.h2>

      <CropGroup title={t('fieldCrops')}>
        {field.map((crop) => (
          <CropCard key={crop} crop={crop} picked={picked} onPick={pick} large />
        ))}
      </CropGroup>

      <CropGroup title={t('vegCrops')}>
        {veg.map((crop) => (
          <CropCard key={crop} crop={crop} picked={picked} onPick={pick} />
        ))}
      </CropGroup>

      <CropGroup title={t('fruitCrops')}>
        {fruit.map((crop) => (
          <CropCard key={crop} crop={crop} picked={picked} onPick={pick} />
        ))}
      </CropGroup>

      <CropGroup title={t('guideCrops')}>
        {GUIDE_CROPS.map((crop) => (
          <GuideCard key={crop} crop={crop} onOpen={onGuide} />
        ))}
        <motion.button
          variants={riseItem}
          type="button"
          onClick={() => setOther(true)}
          whileTap={{ scale: motionTokens.scale.press }}
          className="flex min-h-36 flex-col items-center justify-center gap-1 rounded-[22px] border-2 border-dashed border-mitti-700/40 bg-mitti-50 p-3 text-center"
        >
          <Sprout size={34} className="text-mitti-700" aria-hidden />
          <span className="font-display text-base font-bold leading-tight">{t('otherCrop')}</span>
          <span className="text-xs text-mitti-700">{t('otherCropSub')}</span>
        </motion.button>
      </CropGroup>
    </div>
  )
}

/** A crop with advice but no photo check: opens the crop guide. */
function GuideCard({ crop, onOpen }: { crop: CropId; onOpen: (crop: CropId) => void }) {
  const { locale, t } = useLocale()
  return (
    <motion.button
      variants={riseItem}
      type="button"
      onClick={() => onOpen(crop)}
      whileHover={{ y: -3 }}
      whileTap={{ scale: motionTokens.scale.press }}
      transition={springs.snappy}
      className="relative flex min-h-28 flex-col justify-end rounded-[22px] bg-white p-3 text-left ring-1 ring-khet-900/10"
    >
      <span aria-hidden className="absolute right-3 top-2 text-4xl">{CROP_EMOJI[crop]}</span>
      <span className="font-display text-lg font-bold leading-tight text-ink">{locale.crops[crop]}</span>
      <span className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-mitti-700">
        <BookOpen size={13} aria-hidden /> {t('guideShort')}
      </span>
    </motion.button>
  )
}

function CropGroup({ title, children }: { title: string; children: React.ReactNode }) {
  const reduce = useReducedMotion()
  return (
    <section className="space-y-3">
      <h3 className="text-lg font-bold text-khet-900/70">{title}</h3>
      <motion.div
        className="grid grid-cols-2 gap-3 sm:grid-cols-3"
        variants={staggerList}
        initial={reduce ? false : 'hidden'}
        animate="visible"
      >
        {children}
      </motion.div>
    </section>
  )
}

function CropCard({ crop, picked, onPick, large = false }: {
  crop: CropId
  picked: CropId | null
  onPick: (crop: CropId) => void
  large?: boolean
}) {
  const { locale, t } = useLocale()
  const photo = CROP_PHOTO[crop]
  const isPicked = picked === crop
  const dimmed = picked !== null && !isPicked
  const trial = TRIAL_CROPS.includes(crop)

  return (
    <motion.button
      variants={riseItem}
      type="button"
      onClick={() => onPick(crop)}
      // Every state names every value: a value left out would fall back to the hidden variant (opacity 0).
      animate={isPicked ? { scale: 1.04, y: -4, opacity: 1 } : dimmed ? { scale: 0.96, y: 0, opacity: 0.45 } : { scale: 1, y: 0, opacity: 1 }}
      whileHover={picked ? undefined : { y: -3 }}
      whileTap={{ scale: motionTokens.scale.press }}
      transition={springs.snappy}
      className={`group relative overflow-hidden rounded-[22px] text-left ${large ? 'min-h-40' : 'min-h-36'} ${
        isPicked ? 'ring-4 ring-sarson-400' : 'ring-1 ring-khet-900/10'
      }`}
      style={{ background: photo?.tint ?? '#fff' }}
    >
      {photo?.kind === 'field' && (
        <>
          <img src={photo.src} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" />
          <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-khet-950/85 via-khet-950/10 to-transparent" />
        </>
      )}
      {photo?.kind === 'leaf' && (
        <img
          src={photo.src}
          alt=""
          loading="lazy"
          className="absolute right-[-6%] top-[2%] h-[72%] w-[72%] rotate-[-8deg] object-contain drop-shadow-[0_10px_12px_rgba(20,36,27,.28)] transition-transform duration-500 group-hover:rotate-[4deg] group-hover:scale-105"
        />
      )}
      {photo?.kind === 'leaf' && (
        // Fade the leaf into the tile's colour behind the name, so long names stay readable.
        <span aria-hidden className="absolute inset-x-0 bottom-0 h-1/2" style={{ background: `linear-gradient(to top, ${photo.tint} 45%, ${photo.tint}00)` }} />
      )}
      {!photo && <span aria-hidden className="absolute right-3 top-3 text-5xl">{CROP_EMOJI[crop]}</span>}

      <span className={`absolute inset-x-0 bottom-0 p-3 font-display text-lg font-bold leading-tight ${photo?.kind === 'field' ? 'text-white' : 'text-ink'}`}>
        {locale.crops[crop]}
        {trial && (
          <span className={`mt-0.5 block font-sans text-xs font-semibold ${photo?.kind === 'field' ? 'text-sarson-300' : 'text-mitti-700'}`}>
            {t('trialShort')}
          </span>
        )}
      </span>

      <AnimatePresence>
        {isPicked && (
          <motion.span
            key="tick"
            initial={{ scale: 0, rotate: -45 }}
            animate={{ scale: 1, rotate: 0 }}
            exit={{ scale: 0 }}
            transition={springs.bouncy}
            className="absolute left-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-sarson-400 text-khet-950 shadow-lg"
          >
            <Check size={22} strokeWidth={3} aria-hidden />
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  )
}
