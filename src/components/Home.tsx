import { Camera, CheckCircle2, ChevronRight, FlaskConical, History, Loader2, ShieldCheck } from 'lucide-react'
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { useLocale } from '../locales'
import { motionTokens, riseItem, springs, staggerList } from '../lib/motion'
import { LeafPicture } from './LeafPicture'
import { Logo } from './Logo'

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
  const reduce = useReducedMotion()
  const { scrollY } = useScroll()
  // The field photo drifts a little slower than the page: a quiet sense of depth.
  const photoY = useTransform(scrollY, [0, 400], [0, reduce ? 0 : 90])

  return (
    <div className="space-y-5">
      {/* The one big moment: a real paddy field, the mark rising with the sun, and the main action. */}
      <section className="relative -mx-4 -mt-4 overflow-hidden rounded-b-[40px] bg-khet-900 text-white sm:mx-0 sm:mt-0 sm:rounded-[36px]">
        <motion.img
          src="/hero-paddy-720.webp"
          srcSet="/hero-paddy-720.webp 720w, /hero-paddy-1280.webp 1280w"
          sizes="(min-width: 640px) 576px, 100vw"
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-[50%_35%]"
          style={{ y: photoY }}
          initial={reduce ? false : { scale: 1.14, opacity: 0 }}
          animate={{ scale: 1.04, opacity: 1 }}
          transition={{ duration: 1.8, ease: motionTokens.easing.smooth }}
        />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-khet-950/70 via-khet-900/25 to-khet-950/90" />

        <motion.div
          className="relative px-5 pb-7 pt-8"
          variants={staggerList}
          initial={reduce ? false : 'hidden'}
          animate="visible"
        >
          <motion.div variants={riseItem}>
            <Logo size={68} animated shape="circle" className="drop-shadow-[0_6px_18px_rgba(0,0,0,.35)]" />
          </motion.div>
          <motion.h1 variants={riseItem} className="mt-4 text-[2.6rem] font-extrabold leading-[0.95] tracking-tight">
            {t('appName')}
          </motion.h1>
          <motion.p variants={riseItem} className="mt-3 max-w-[22rem] text-lg leading-snug text-white/90">
            {t('tagline')}
          </motion.p>

          <motion.div variants={riseItem} className="relative mt-24">
            {!reduce && (
              <span aria-hidden className="absolute inset-0 animate-breathe rounded-[26px] ring-4 ring-sarson-300" />
            )}
            <motion.button
              type="button"
              onClick={onCheck}
              whileHover={{ scale: motionTokens.scale.pop }}
              whileTap={{ scale: motionTokens.scale.press, y: 3 }}
              transition={springs.snappy}
              className="relative flex w-full items-center gap-3.5 rounded-[26px] bg-sarson-400 p-4 pr-4 text-left text-khet-950 shadow-[0_8px_0_-2px_var(--color-sarson-500),0_18px_40px_-12px_rgba(0,0,0,.6)]"
            >
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[18px] bg-khet-900 text-sarson-300">
                <Camera size={30} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-[1.5rem] font-extrabold leading-[1.1]">{t('checkCrop')}</span>
                <span className="mt-0.5 block font-semibold leading-snug text-khet-900/80">{t('checkCropSub')}</span>
              </span>
              <ChevronRight size={28} aria-hidden className="shrink-0" />
            </motion.button>
          </motion.div>
        </motion.div>
      </section>

      <motion.div className="space-y-4" variants={staggerList} initial={reduce ? false : 'hidden'} animate="visible">
        <motion.button
          variants={riseItem}
          type="button"
          onClick={onNutrients}
          whileTap={{ scale: motionTokens.scale.press }}
          className="group flex w-full items-center gap-4 overflow-hidden rounded-[26px] bg-mitti-50 p-4 text-left ring-1 ring-mitti-700/15"
        >
          <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-[20px] bg-white">
            <LeafPicture pattern="old_between_veins" className="h-16 w-16 transition-transform duration-500 group-hover:rotate-6" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-display text-xl font-bold leading-tight text-ink">{t('nutrientCheck')}</span>
            <span className="mt-0.5 block leading-snug text-mitti-700">{t('nutrientCheckSub')}</span>
          </span>
          <ChevronRight aria-hidden className="shrink-0 text-mitti-700 transition-transform group-hover:translate-x-1" />
        </motion.button>

        {historyCount > 0 && (
          <motion.button
            variants={riseItem}
            type="button"
            onClick={onHistory}
            whileTap={{ scale: motionTokens.scale.press }}
            className="flex min-h-14 w-full items-center gap-3 rounded-2xl bg-white px-5 font-semibold text-khet-900 ring-1 ring-khet-900/10"
          >
            <History aria-hidden className="text-khet-600" />
            <span className="flex-1 text-left">{t('pastChecks')}</span>
            <span className="rounded-full bg-dhaan-100 px-2.5 py-0.5 text-sm font-bold text-khet-900">{historyCount}</span>
          </motion.button>
        )}

        <motion.div variants={riseItem} className="space-y-2 rounded-[22px] bg-dhaan-50 p-4 text-[0.95rem] text-khet-900">
          <p className="flex items-center gap-2.5">
            {offlineReady
              ? <CheckCircle2 size={20} className="shrink-0 text-dhaan-500" aria-hidden />
              : <Loader2 size={20} className="shrink-0 animate-spin text-khet-600" aria-hidden />}
            <span className={offlineReady ? 'font-semibold' : ''}>{offlineReady ? t('offlineReady') : t('offlinePreparing')}</span>
          </p>
          <p className="flex items-center gap-2.5">
            <ShieldCheck size={20} className="shrink-0 text-dhaan-500" aria-hidden /> {t('modelNote')}
          </p>
          {fieldMode && (
            <p className="flex items-center gap-2.5 font-semibold text-sky-900">
              <FlaskConical size={20} className="shrink-0" aria-hidden /> {t('fieldTestOn')}
            </p>
          )}
        </motion.div>

        <motion.button
          variants={riseItem}
          type="button"
          onClick={onFieldTest}
          whileTap={{ scale: motionTokens.scale.press }}
          className="flex min-h-12 w-full items-center gap-3 rounded-2xl px-4 py-2 text-left text-sm text-khet-900/70 ring-1 ring-khet-900/15"
        >
          <FlaskConical size={18} aria-hidden className="shrink-0" />
          <span><span className="font-bold text-khet-900">{t('fieldTest')}</span>: {t('fieldTestSub')}</span>
        </motion.button>

        <motion.p variants={riseItem} className="px-1 text-xs leading-relaxed text-khet-900/50">{t('photoCredit')}</motion.p>
      </motion.div>
    </div>
  )
}
