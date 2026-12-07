import { BookOpen, Calculator, Camera, CheckCircle2, ChevronRight, CloudSun, FlaskConical, History, Lightbulb, Loader2, ShieldCheck } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { useEffect, useState } from 'react'
import { CLASSES, DISEASES, NUTRIENT_SPRAYS, PHOTO_CROPS } from '../data/catalog'
import { CROP_PHOTO } from '../data/cropPhotos'
import { motionTokens, riseItem, springs, staggerList } from '../lib/motion'
import { useLocale } from '../locales'
import { Contours, CountUp, GrassEdge, KineticText, Pollen, TiltCard, wiggle } from './fx'
import { LeafPicture } from './LeafPicture'
import { Logo } from './Logo'

const PROBLEM_COUNT = CLASSES.filter((c) => DISEASES[c].kind !== 'healthy').length
const NUTRIENT_COUNT = Object.keys(NUTRIENT_SPRAYS).length

/** Sections after the hero rise into place as they scroll into view. */
const reveal = {
  initial: { opacity: 0, y: 36 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: springs.gentle,
}

export function Home({ offlineReady, onCheck, onNutrients, onHistory, onGuide, onCalc, onWeather, historyCount, fieldMode, onFieldTest }: {
  offlineReady: boolean
  fieldMode: boolean
  onFieldTest: () => void
  onCheck: () => void
  onNutrients: () => void
  onHistory: () => void
  onGuide: () => void
  onCalc: () => void
  onWeather: () => void
  historyCount: number
}) {
  const { locale, t } = useLocale()
  const reduce = useReducedMotion()
  const { scrollY } = useScroll()
  // The field photo drifts slower than the page and the outlined name faster: a sense of depth.
  const photoY = useTransform(scrollY, [0, 400], [0, reduce ? 0 : 90])
  const nameY = useTransform(scrollY, [0, 400], [0, reduce ? 0 : -60])
  const otherName = locale.code === 'hi' ? 'Fasal Saathi' : 'फसल साथी'
  const rv = reduce ? {} : reveal

  return (
    <div className="space-y-7">
      {/* ---------------- Hero: the field, the mark, the main action ---------------- */}
      <section className="relative -mx-4 -mt-4 overflow-hidden rounded-b-[44px] bg-khet-900 text-white sm:mx-0 sm:mt-0 sm:rounded-[40px]">
        <motion.img
          src="/hero-paddy-720.webp"
          srcSet="/hero-paddy-720.webp 720w, /hero-paddy-1280.webp 1280w"
          sizes="(min-width: 768px) 768px, 100vw"
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-[50%_35%]"
          style={{ y: photoY }}
          initial={reduce ? false : { scale: 1.18, opacity: 0 }}
          animate={{ scale: 1.04, opacity: 1 }}
          transition={{ duration: 1.8, ease: motionTokens.easing.smooth }}
        />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-khet-950/80 via-khet-900/30 to-khet-950/95" />
        <Contours drift={!reduce} className="pointer-events-none absolute inset-0 h-full w-full text-white/[0.13]" />
        {!reduce && <Pollen />}

        {/* The name in the other script, large and outlined, behind everything. */}
        <motion.p
          aria-hidden
          style={{ y: nameY }}
          initial={reduce ? false : { opacity: 0, x: 60 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 1.4, ease: motionTokens.easing.smooth, delay: 0.3 }}
          className="text-outline pointer-events-none absolute -right-8 top-7 select-none whitespace-nowrap font-display text-[4.6rem] font-extrabold leading-none [--stroke:rgb(248_211_107/.45)] sm:text-[6.5rem]"
        >
          {otherName}
        </motion.p>

        <motion.div className="relative px-5 pb-20 pt-8" variants={staggerList} initial={reduce ? false : 'hidden'} animate="visible">
          <motion.div variants={riseItem}>
            <Logo size={72} animated shape="circle" className="drop-shadow-[0_6px_18px_rgba(0,0,0,.35)]" />
          </motion.div>
          <h1 className="mt-5 text-[3.1rem] font-extrabold leading-[0.92] tracking-tight sm:text-[4rem]">
            <KineticText text={t('appName')} delay={0.25} />
          </h1>
          <motion.p variants={riseItem} className="mt-4 max-w-[22rem] text-lg leading-snug text-white/90">
            {t('tagline')}
          </motion.p>

          <motion.div variants={riseItem} className="relative mt-20">
            {!reduce && <span aria-hidden className="absolute inset-0 animate-breathe rounded-[26px] ring-4 ring-sarson-300" />}
            <motion.button
              type="button"
              onClick={onCheck}
              whileHover={{ scale: motionTokens.scale.pop }}
              whileTap={{ scale: motionTokens.scale.press, y: 3 }}
              transition={springs.snappy}
              className="group relative flex w-full items-center gap-3.5 overflow-hidden rounded-[26px] bg-sarson-400 p-4 text-left text-khet-950 shadow-[0_8px_0_-2px_var(--color-sarson-500),0_18px_40px_-12px_rgba(0,0,0,.6)]"
            >
              {/* A sheen that sweeps across the button now and then. */}
              {!reduce && (
                <motion.span
                  aria-hidden
                  className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 skew-x-[-20deg] bg-white/35"
                  animate={{ x: ['0%', '450%'] }}
                  transition={{ duration: 1.1, repeat: Infinity, repeatDelay: 3.2, ease: 'easeInOut', delay: 1.6 }}
                />
              )}
              <motion.span
                className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-[18px] bg-khet-900 text-sarson-300"
                animate={reduce ? undefined : { rotate: [0, -8, 8, 0] }}
                transition={{ duration: 0.7, repeat: Infinity, repeatDelay: 3.6, delay: 2 }}
              >
                <Camera size={30} aria-hidden />
              </motion.span>
              <span className="relative min-w-0 flex-1">
                <span className="block font-display text-[1.5rem] font-extrabold leading-[1.1]">{t('checkCrop')}</span>
                <span className="mt-0.5 block font-semibold leading-snug text-khet-900/80">{t('checkCropSub')}</span>
              </span>
              <ChevronRight size={28} aria-hidden className="relative shrink-0 transition-transform group-hover:translate-x-1" />
            </motion.button>
          </motion.div>
        </motion.div>

        <GrassEdge className="pointer-events-none absolute inset-x-0 -bottom-1 h-14 w-full" />
      </section>

      {/* ---------------- Numbers that count up ---------------- */}
      <motion.section {...rv} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { n: PHOTO_CROPS.length, label: t('statCrops') },
          { n: PROBLEM_COUNT, label: t('statProblems') },
          { n: NUTRIENT_COUNT, label: t('statNutrients') },
          { n: 100, suffix: '%', label: t('statOffline') },
        ].map((s) => (
          <div key={s.label} className="relative overflow-hidden rounded-[22px] bg-white p-4 ring-1 ring-khet-900/8">
            <p className="font-display text-[2.6rem] font-extrabold leading-none text-khet-900">
              <CountUp to={s.n} suffix={s.suffix} />
            </p>
            <span aria-hidden className="mt-2 block h-1 w-8 rounded-full bg-sarson-400" />
            <p className="mt-2 text-sm font-semibold leading-snug text-khet-900/70">{s.label}</p>
          </div>
        ))}
      </motion.section>

      {/* ---------------- Tools ---------------- */}
      <section className="space-y-3">
        <motion.h3 {...rv} className="font-display text-[1.7rem] font-extrabold text-khet-900">{t('toolsTitle')}</motion.h3>
        <motion.div
          className="grid grid-cols-2 gap-3"
          variants={staggerList}
          initial={reduce ? false : 'hidden'}
          whileInView="visible"
          viewport={{ once: true, margin: '-40px' }}
        >
          {/* The nutrient check stays the second button on the page (after "Check my crop"). */}
          <motion.div variants={riseItem} className="col-span-2">
            <TiltCard onClick={onNutrients} className="flex w-full items-center gap-4 rounded-[26px] bg-mitti-50 p-4 ring-1 ring-mitti-700/15">
              <motion.span variants={wiggle} className="flex h-20 w-20 shrink-0 items-center justify-center rounded-[20px] bg-white">
                <LeafPicture pattern="old_between_veins" className="h-16 w-16" />
              </motion.span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-xl font-bold leading-tight text-ink">{t('nutrientCheck')}</span>
                <span className="mt-0.5 block leading-snug text-mitti-700">{t('nutrientCheckSub')}</span>
              </span>
              <ChevronRight aria-hidden className="shrink-0 text-mitti-700" />
            </TiltCard>
          </motion.div>

          <motion.div variants={riseItem}>
            <ToolCard onClick={onGuide} icon={<BookOpen size={28} />} title={t('guideTitle')} sub={t('guideSub')} className="bg-khet-900 text-white" iconClass="bg-sarson-400 text-khet-950" subClass="text-white/75" contours />
          </motion.div>
          <motion.div variants={riseItem}>
            <ToolCard onClick={onCalc} icon={<Calculator size={28} />} title={t('calcTitle')} sub={t('calcSub')} className="bg-sarson-50 text-ink ring-1 ring-sarson-500/25" iconClass="bg-sarson-400 text-khet-950" subClass="text-mitti-700" />
          </motion.div>
          <motion.div variants={riseItem} className={historyCount > 0 ? '' : 'col-span-2'}>
            <ToolCard onClick={onWeather} wide={historyCount === 0} icon={<CloudSun size={28} />} title={t('weatherTitle')} sub={t('weatherSub')} className="bg-gradient-to-br from-sky-100 to-dhaan-50 text-ink ring-1 ring-sky-700/15" iconClass="bg-sky-600 text-white" subClass="text-sky-900/75" />
          </motion.div>
          {historyCount > 0 && (
            <motion.div variants={riseItem}>
              <ToolCard
                onClick={onHistory}
                icon={<History size={28} />}
                title={t('pastChecks')}
                sub={t('seeAdvice')}
                badge={historyCount}
                className="bg-white text-ink ring-1 ring-khet-900/10"
                iconClass="bg-dhaan-100 text-khet-700"
                subClass="text-khet-900/60"
              />
            </motion.div>
          )}
        </motion.div>
      </section>

      {/* ---------------- Tip for today ---------------- */}
      <motion.div {...rv}><TipCarousel /></motion.div>

      {/* ---------------- The crops it knows, scrolling by ---------------- */}
      <motion.section {...rv} aria-label={t('statCrops')} className="-mx-4 overflow-hidden py-1 sm:mx-0 sm:rounded-[22px]">
        <div className={`flex w-max gap-3 ${reduce ? '' : 'animate-marquee hover:[animation-play-state:paused]'}`}>
          {[...PHOTO_CROPS, ...PHOTO_CROPS].map((c, i) => {
            const photo = CROP_PHOTO[c]
            return (
              <span key={`${c}-${i}`} aria-hidden={i >= PHOTO_CROPS.length} className="flex shrink-0 items-center gap-2 rounded-full bg-white py-1.5 pl-1.5 pr-4 ring-1 ring-khet-900/10">
                {photo && <img src={photo.src} alt="" loading="lazy" className="h-9 w-9 rounded-full object-cover" style={{ background: photo.tint }} />}
                <span className="whitespace-nowrap font-display font-bold text-khet-900">{locale.crops[c]}</span>
              </span>
            )
          })}
        </div>
      </motion.section>

      {/* ---------------- Trust and status ---------------- */}
      <motion.div {...rv} className="relative space-y-2 overflow-hidden rounded-[22px] bg-dhaan-50 p-4 text-[0.95rem] text-khet-900">
        <Contours className="pointer-events-none absolute inset-0 h-full w-full text-khet-900/[0.06]" />
        <p className="relative flex items-center gap-2.5">
          {offlineReady
            ? <CheckCircle2 size={20} className="shrink-0 text-dhaan-500" aria-hidden />
            : <Loader2 size={20} className="shrink-0 animate-spin text-khet-600" aria-hidden />}
          <span className={offlineReady ? 'font-semibold' : ''}>{offlineReady ? t('offlineReady') : t('offlinePreparing')}</span>
        </p>
        <p className="relative flex items-center gap-2.5">
          <ShieldCheck size={20} className="shrink-0 text-dhaan-500" aria-hidden /> {t('modelNote')}
        </p>
        {fieldMode && (
          <p className="relative flex items-center gap-2.5 font-semibold text-sky-900">
            <FlaskConical size={20} className="shrink-0" aria-hidden /> {t('fieldTestOn')}
          </p>
        )}
      </motion.div>

      <motion.button
        type="button"
        onClick={onFieldTest}
        whileTap={{ scale: motionTokens.scale.press }}
        className="flex min-h-12 w-full items-center gap-3 rounded-2xl px-4 py-2 text-left text-sm text-khet-900/70 ring-1 ring-khet-900/15"
      >
        <FlaskConical size={18} aria-hidden className="shrink-0" />
        <span><span className="font-bold text-khet-900">{t('fieldTest')}</span>: {t('fieldTestSub')}</span>
      </motion.button>

      <p className="px-1 text-xs leading-relaxed text-khet-900/50">{t('photoCredit')} {t('weatherSource')}</p>
    </div>
  )
}

function ToolCard({ onClick, icon, title, sub, className, iconClass, subClass, badge, contours = false, wide = false }: {
  onClick: () => void
  icon: React.ReactNode
  title: string
  sub: string
  className: string
  iconClass: string
  subClass: string
  badge?: number
  contours?: boolean
  /** Full width: a row, with a weather scene on the right. */
  wide?: boolean
}) {
  const reduce = useReducedMotion()
  if (wide) {
    return (
      <TiltCard onClick={onClick} className={`flex w-full items-center gap-4 rounded-[26px] p-4 ${className}`}>
        <motion.span variants={wiggle} className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] ${iconClass}`} aria-hidden>{icon}</motion.span>
        <span className="relative min-w-0 flex-1">
          <span className="block font-display text-lg font-bold leading-tight">{title}</span>
          <span className={`mt-1 block text-sm leading-snug ${subClass}`}>{sub}</span>
        </span>
        <span aria-hidden className="relative h-20 w-24 shrink-0">
          <motion.span className="absolute right-1 top-0 h-12 w-12 rounded-full bg-sarson-400 shadow-[0_0_24px_rgba(242,179,33,.7)]" animate={reduce ? undefined : { scale: [1, 1.08, 1] }} transition={{ duration: 3, repeat: Infinity }} />
          <motion.span className="absolute bottom-2 left-0 h-9 w-20 rounded-full bg-white shadow-sm" animate={reduce ? undefined : { x: [0, 10, 0] }} transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}>
            <span className="absolute -top-4 left-4 h-9 w-9 rounded-full bg-white" />
          </motion.span>
        </span>
      </TiltCard>
    )
  }
  return (
    <TiltCard onClick={onClick} className={`flex h-full min-h-44 w-full flex-col justify-between gap-3 rounded-[26px] p-4 ${className}`}>
      {contours && <Contours className="pointer-events-none absolute inset-0 h-full w-full text-white/[0.09]" />}
      <span className="relative flex items-start justify-between">
        <motion.span variants={wiggle} className={`flex h-12 w-12 items-center justify-center rounded-[16px] ${iconClass}`} aria-hidden>
          {icon}
        </motion.span>
        {badge != null && <span className="rounded-full bg-dhaan-100 px-2.5 py-0.5 text-sm font-bold text-khet-900">{badge}</span>}
      </span>
      <span className="relative block">
        <span className="block font-display text-lg font-bold leading-tight">{title}</span>
        <span className={`mt-1 block text-sm leading-snug ${subClass}`}>{sub}</span>
      </span>
    </TiltCard>
  )
}

/** One farming tip at a time; it moves on by itself, or with a swipe or the button. */
function TipCarousel() {
  const { locale, t } = useLocale()
  const reduce = useReducedMotion()
  const tips = locale.farmTips
  // Start on a different tip each day.
  const [[index, dir], setState] = useState<[number, number]>(() => [Math.floor(Date.now() / 86_400_000) % tips.length, 1])
  const go = (step: number) => setState(([i]) => [(i + step + tips.length) % tips.length, step])

  useEffect(() => {
    if (reduce) return
    const id = window.setInterval(() => go(1), 7000)
    return () => window.clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce, index])

  return (
    <section className="relative overflow-hidden rounded-[26px] bg-khet-900 p-5 text-white">
      <Contours className="pointer-events-none absolute inset-0 h-full w-full text-sarson-300/[0.12]" />
      <div className="relative flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-display text-lg font-bold text-sarson-300">
          <motion.span animate={reduce ? undefined : { rotate: [0, 14, -10, 0], scale: [1, 1.15, 1] }} transition={{ duration: 1.2, repeat: Infinity, repeatDelay: 2.5 }}>
            <Lightbulb size={22} aria-hidden />
          </motion.span>
          {t('tipTitle')}
        </h3>
        <button type="button" onClick={() => go(1)} className="flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-sm font-semibold text-white/90">
          {t('tipNext')} <ChevronRight size={16} aria-hidden />
        </button>
      </div>
      <div className="relative mt-3 min-h-[6.5rem]" aria-live="polite">
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.p
            key={index}
            custom={dir}
            variants={{
              enter: (d: number) => ({ x: d * 80, opacity: 0, rotate: d * 2 }),
              center: { x: 0, opacity: 1, rotate: 0 },
              exit: (d: number) => ({ x: d * -80, opacity: 0, rotate: d * -2 }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={springs.gentle}
            drag={reduce ? false : 'x'}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.6}
            onDragEnd={(_, info) => { if (Math.abs(info.offset.x) > 60) go(info.offset.x < 0 ? 1 : -1) }}
            className="cursor-grab text-[1.15rem] leading-snug active:cursor-grabbing"
          >
            {tips[index]}
          </motion.p>
        </AnimatePresence>
      </div>
      <div className="relative mt-3 flex gap-1.5" aria-hidden>
        {tips.map((_, i) => (
          <motion.span key={i} className="h-1.5 rounded-full bg-sarson-300" animate={{ width: i === index ? 22 : 6, opacity: i === index ? 1 : 0.35 }} transition={springs.snappy} />
        ))}
      </div>
    </section>
  )
}
