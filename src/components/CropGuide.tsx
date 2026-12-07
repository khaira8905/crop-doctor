import { Bug, ChevronRight, Phone, ShieldAlert, Sprout } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { ADVICE, CROP_EMOJI, GUIDE_CROPS, KISAN_CALL_CENTRE, PHOTO_CROPS, adviceForCrop, type AdviceId, type CropId, type Spray } from '../data/catalog'
import { CROP_PHOTO } from '../data/cropPhotos'
import { riseItem, springs, staggerList } from '../lib/motion'
import { useLocale } from '../locales'
import { Contours, KineticText } from './fx'
import { DiseaseDetails } from './ResultView'
import { LinkButton, Pill } from './ui'

const URGENCY_DOT = { high: 'bg-mirch-600', medium: 'bg-sarson-400', low: 'bg-sky-500', none: 'bg-dhaan-500' } as const
const URGENCY_KEY = { high: 'urgencyHighShort', medium: 'urgencyMediumShort', low: 'urgencyLowShort' } as const

const problemsOf = (crop: CropId) => adviceForCrop(crop).filter((c) => ADVICE[c].kind !== 'healthy')

/** Read about any disease the app knows, without a photo: crop, then disease, then the advice. */
export function CropGuide({ crop, disease, onCrop, onDisease, onCalc }: {
  crop?: CropId
  disease?: AdviceId
  onCrop: (crop: CropId) => void
  onDisease: (id: AdviceId) => void
  onCalc: (spray: Spray, from: AdviceId) => void
}) {
  if (disease) return <DiseasePage id={disease} onCalc={onCalc} />
  if (crop) return <DiseaseList crop={crop} onDisease={onDisease} />
  return <CropList onCrop={onCrop} />
}

function Title({ text, sub }: { text: string; sub?: string }) {
  return (
    <div className="pt-1">
      <h2 className="text-[2.3rem] font-extrabold leading-[1] text-khet-900"><KineticText text={text} /></h2>
      {sub && (
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }} className="mt-2 text-lg text-khet-900/70">
          {sub}
        </motion.p>
      )}
    </div>
  )
}

function CropList({ onCrop }: { onCrop: (crop: CropId) => void }) {
  const { locale, t } = useLocale()
  const reduce = useReducedMotion()
  const crops = [...PHOTO_CROPS, ...GUIDE_CROPS].filter((c) => problemsOf(c).length > 0)
  return (
    <div className="space-y-5">
      <Title text={t('guideTitle')} sub={t('guidePickCrop')} />
      <motion.div className="grid grid-cols-2 gap-3 sm:grid-cols-3" variants={staggerList} initial={reduce ? false : 'hidden'} animate="visible">
        {crops.map((c) => {
          const photo = CROP_PHOTO[c]
          return (
            <motion.button
              key={c}
              variants={riseItem}
              type="button"
              onClick={() => onCrop(c)}
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.95 }}
              transition={springs.snappy}
              className="group relative flex min-h-32 flex-col justify-end overflow-hidden rounded-[22px] p-3 text-left ring-1 ring-khet-900/10"
              style={{ background: photo?.tint ?? '#fff' }}
            >
              {photo?.kind === 'field' && (
                <>
                  <img src={photo.src} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" />
                  <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-khet-950/90 via-khet-950/20 to-transparent" />
                </>
              )}
              {!photo && <span aria-hidden className="absolute right-3 top-2 text-5xl">{CROP_EMOJI[c]}</span>}
              {photo?.kind === 'leaf' && (
                <img src={photo.src} alt="" loading="lazy" className="absolute -right-3 -top-2 h-24 w-24 rotate-[-10deg] object-contain drop-shadow-[0_8px_10px_rgba(20,36,27,.25)] transition-transform duration-500 group-hover:rotate-6 group-hover:scale-110" />
              )}
              <span className={`relative font-display text-lg font-bold leading-tight ${photo?.kind === 'field' ? 'text-white' : 'text-ink'}`}>{locale.crops[c]}</span>
              <span className={`relative text-sm font-semibold ${photo?.kind === 'field' ? 'text-sarson-300' : 'text-mitti-700'}`}>
                {problemsOf(c).length === 1 ? t('guideCountOne') : t('guideCount', { count: problemsOf(c).length })}
              </span>
            </motion.button>
          )
        })}
      </motion.div>
    </div>
  )
}

function DiseaseList({ crop, onDisease }: { crop: CropId; onDisease: (id: AdviceId) => void }) {
  const { locale, t } = useLocale()
  const reduce = useReducedMotion()
  const photo = CROP_PHOTO[crop]
  const list = problemsOf(crop).sort((a, b) => rank(ADVICE[a].urgency) - rank(ADVICE[b].urgency))
  return (
    <div className="space-y-5">
      <motion.div
        initial={reduce ? false : { opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={springs.gentle}
        className="relative flex items-center gap-4 overflow-hidden rounded-[26px] bg-khet-900 p-4 text-white"
      >
        <Contours className="pointer-events-none absolute inset-0 h-full w-full text-white/[0.1]" />
        {!photo && <span aria-hidden className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-[18px] bg-patta text-5xl">{CROP_EMOJI[crop]}</span>}
        {photo && (
          <img src={photo.src} alt="" className={`relative h-20 w-20 shrink-0 rounded-[18px] ${photo.kind === 'field' ? 'object-cover' : 'object-contain p-1.5'}`} style={{ background: photo.tint }} />
        )}
        <div className="relative">
          <h2 className="text-[2rem] font-extrabold leading-none"><KineticText text={locale.crops[crop]} /></h2>
          <p className="mt-1 font-semibold text-sarson-300">{list.length === 1 ? t('guideCountOne') : t('guideCount', { count: list.length })}</p>
        </div>
      </motion.div>

      {GUIDE_CROPS.includes(crop) && (
        <p className="rounded-2xl bg-sarson-50 p-3 text-ink ring-1 ring-sarson-400/50">{t('guideOnlyNote', { crop: locale.crops[crop] })}</p>
      )}

      <motion.ul className="space-y-3" variants={staggerList} initial={reduce ? false : 'hidden'} animate="visible">
        {list.map((id) => {
          const f = ADVICE[id]
          const KindIcon = f.kind === 'pest' ? Bug : f.kind === 'virus' ? ShieldAlert : Sprout
          return (
            <motion.li key={id} variants={riseItem}>
              <motion.button
                type="button"
                onClick={() => onDisease(id)}
                whileHover={{ x: 6 }}
                whileTap={{ scale: 0.97 }}
                transition={springs.snappy}
                className="group relative flex w-full items-center gap-3 overflow-hidden rounded-[22px] bg-white p-4 pl-5 text-left ring-1 ring-khet-900/10"
              >
                <span aria-hidden className={`absolute inset-y-0 left-0 w-1.5 ${URGENCY_DOT[f.urgency]}`} />
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-lg font-bold leading-tight text-ink">{locale.diseases[id].name}</span>
                  <span className="mt-1.5 flex flex-wrap items-center gap-2">
                    <Pill className="bg-patta py-0.5 text-sm text-khet-900"><KindIcon size={13} aria-hidden /> {locale.kinds[f.kind]}</Pill>
                    {f.urgency !== 'none' && (
                      <span className="flex items-center gap-1.5 text-sm font-semibold text-khet-900/70">
                        <span aria-hidden className={`h-2 w-2 rounded-full ${URGENCY_DOT[f.urgency]}`} />
                        {t(URGENCY_KEY[f.urgency])}
                      </span>
                    )}
                  </span>
                </span>
                <ChevronRight aria-hidden className="shrink-0 text-khet-900/30 transition-colors group-hover:text-sarson-500" />
              </motion.button>
            </motion.li>
          )
        })}
      </motion.ul>
    </div>
  )
}

function DiseasePage({ id, onCalc }: { id: AdviceId; onCalc: (spray: Spray, from: AdviceId) => void }) {
  const { locale, t } = useLocale()
  const reduce = useReducedMotion()
  const f = ADVICE[id]
  const photo = CROP_PHOTO[f.crop]
  const KindIcon = f.kind === 'pest' ? Bug : f.kind === 'virus' ? ShieldAlert : Sprout
  return (
    <motion.div className="space-y-4" variants={staggerList} initial={reduce ? false : 'hidden'} animate="visible">
      <motion.div variants={riseItem} className="flex items-start gap-3">
        {photo && <img src={photo.src} alt="" className={`h-14 w-14 shrink-0 rounded-[14px] ${photo.kind === 'field' ? 'object-cover' : 'object-contain p-1'}`} style={{ background: photo.tint }} />}
        <div>
          <p className="font-semibold text-khet-900/60">{locale.crops[f.crop]}</p>
          <h2 className="text-[2rem] font-extrabold leading-[1.05] text-ink">{locale.diseases[id].name}</h2>
        </div>
      </motion.div>
      <motion.div variants={riseItem} className="flex flex-wrap gap-2">
        <Pill className="bg-white text-ink ring-1 ring-khet-900/10"><KindIcon size={14} aria-hidden /> {locale.kinds[f.kind]}</Pill>
      </motion.div>
      <DiseaseDetails id={id} onCalc={(s) => onCalc(s, id)} />
      <motion.div variants={riseItem}>
        <LinkButton href={`tel:${KISAN_CALL_CENTRE}`}>
          <Phone aria-hidden /> {t('callKcc')}: {KISAN_CALL_CENTRE}
        </LinkButton>
      </motion.div>
      <motion.p variants={riseItem} className="text-sm text-ink/60">{t('disclaimer')}</motion.p>
    </motion.div>
  )
}

function rank(u: 'high' | 'medium' | 'low' | 'none') {
  return u === 'high' ? 0 : u === 'medium' ? 1 : u === 'low' ? 2 : 3
}
