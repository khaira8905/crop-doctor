import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { classesForCrop, type CropId } from '../data/catalog'
import { springs } from '../lib/motion'
import { useLocale } from '../locales'

/**
 * Shown while the model looks at the photo: the photo in a viewfinder, a line sweeping over it,
 * small marks appearing where it "looks", and a line of text saying what is happening.
 */
export function Scanning({ photoUrl, crop, modelLoading }: { photoUrl: string; crop: CropId; modelLoading: boolean }) {
  const { t } = useLocale()
  const reduce = useReducedMotion()
  const steps = useMemo(() => [
    ...(modelLoading ? [t('loadingModel')] : []),
    t('scanLooking'),
    t('scanComparing', { count: classesForCrop(crop).length }),
    t('scanAlmost'),
  ], [crop, modelLoading, t])
  const [step, setStep] = useState(0)
  useEffect(() => {
    const id = window.setInterval(() => setStep((s) => Math.min(s + 1, steps.length - 1)), 1100)
    return () => window.clearInterval(id)
  }, [steps.length])

  // Fixed spots, so the marks do not jump around between renders.
  const marks = [[22, 30], [64, 24], [40, 58], [72, 66], [30, 78], [58, 42]]

  return (
    <div className="flex flex-col items-center gap-6 py-6 text-center" role="status" aria-live="polite">
      <motion.div
        initial={reduce ? false : { scale: 0.85, opacity: 0, rotate: -3 }}
        animate={{ scale: 1, opacity: 1, rotate: 0 }}
        transition={springs.gentle}
        className="relative aspect-square w-full max-w-[22rem] overflow-hidden rounded-[32px] bg-khet-900 shadow-[0_24px_60px_-20px_rgba(15,59,44,.6)]"
      >
        <img src={photoUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div aria-hidden className="absolute inset-0 bg-khet-950/25" />
        {/* Grid, like a viewfinder. */}
        <div
          aria-hidden
          className="absolute inset-0 opacity-30"
          style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.5) 1px, transparent 1px)', backgroundSize: '33.33% 33.33%' }}
        />
        {/* Corner brackets. */}
        {['left-4 top-4 border-l-4 border-t-4 rounded-tl-xl', 'right-4 top-4 border-r-4 border-t-4 rounded-tr-xl', 'left-4 bottom-4 border-l-4 border-b-4 rounded-bl-xl', 'right-4 bottom-4 border-r-4 border-b-4 rounded-br-xl'].map((c) => (
          <motion.span
            key={c}
            aria-hidden
            className={`absolute h-10 w-10 border-sarson-400 ${c}`}
            animate={reduce ? undefined : { scale: [1, 0.9, 1] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
          />
        ))}
        {/* The sweeping line. */}
        {!reduce && (
          <div aria-hidden className="absolute inset-x-0 top-0 h-full animate-scan">
            <div className="h-24 bg-gradient-to-b from-transparent via-sarson-400/35 to-transparent" />
            <div className="-mt-12 h-[3px] bg-sarson-300 shadow-[0_0_18px_4px_rgba(242,179,33,.8)]" />
          </div>
        )}
        {/* Points the check is looking at. */}
        {marks.map(([x, y], i) => (
          <motion.span
            key={i}
            aria-hidden
            className="absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-sarson-300 bg-sarson-400/40"
            style={{ left: `${x}%`, top: `${y}%` }}
            initial={{ scale: 0, opacity: 0 }}
            animate={reduce ? { scale: 1, opacity: 1 } : { scale: [0, 1.4, 1, 1, 0], opacity: [0, 1, 1, 1, 0] }}
            transition={{ duration: 2.2, delay: 0.3 + i * 0.35, repeat: reduce ? 0 : Infinity, repeatDelay: 0.6 }}
          />
        ))}
      </motion.div>

      <div className="h-16 w-full max-w-[22rem]">
        <AnimatePresence mode="wait">
          <motion.p
            key={steps[step]}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25 }}
            className="font-display text-xl font-bold text-khet-900"
          >
            {steps[step]}
          </motion.p>
        </AnimatePresence>
        <div aria-hidden className="mx-auto mt-3 flex w-28 gap-1.5">
          {steps.map((s, i) => (
            <motion.span
              key={s}
              className="h-1.5 flex-1 rounded-full"
              animate={{ backgroundColor: i <= step ? '#F2B321' : 'rgba(15,59,44,.15)' }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
