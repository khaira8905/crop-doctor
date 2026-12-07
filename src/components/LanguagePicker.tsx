import { motion, useReducedMotion } from 'motion/react'
import { motionTokens, riseItem, springs, staggerList } from '../lib/motion'
import { LOCALES } from '../locales'
import { Logo } from './Logo'

/** First screen: shown in every language at once, so anyone can pick theirs. */
export function LanguagePicker({ onPick }: { onPick: (code: string) => void }) {
  const reduce = useReducedMotion()
  return (
    <div className="relative min-h-dvh overflow-hidden bg-khet-900 text-white">
      <motion.img
        src="/hero-paddy-720.webp"
        srcSet="/hero-paddy-720.webp 720w, /hero-paddy-1280.webp 1280w"
        sizes="100vw"
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
        initial={reduce ? false : { scale: 1.2, opacity: 0 }}
        animate={{ scale: 1.05, opacity: 1 }}
        transition={{ duration: 2.2, ease: motionTokens.easing.smooth }}
      />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-khet-950/80 via-khet-900/30 to-khet-950/95" />

      <motion.div
        className="relative mx-auto flex min-h-dvh max-w-xl flex-col justify-between gap-10 px-6 pb-10 pt-16"
        variants={staggerList}
        initial={reduce ? false : 'hidden'}
        animate="visible"
      >
        <div>
          <motion.div variants={riseItem}>
            <Logo size={96} animated shape="circle" className="drop-shadow-[0_10px_30px_rgba(0,0,0,.45)]" />
          </motion.div>
          <motion.h1 variants={riseItem} className="mt-6 text-5xl font-extrabold leading-[0.95] tracking-tight">
            {LOCALES.map((l) => (
              <span key={l.code} lang={l.code} className="block">{l.ui.appName}</span>
            ))}
          </motion.h1>
        </div>

        <div className="space-y-4">
          {LOCALES.map((l) => (
            <motion.p key={l.code} variants={riseItem} lang={l.code} className="text-lg text-white/85">
              {l.ui.chooseLanguage}
            </motion.p>
          ))}
          <div className="grid gap-3 pt-2">
            {LOCALES.map((l, i) => (
              <motion.button
                key={l.code}
                variants={riseItem}
                type="button"
                lang={l.code}
                onClick={() => onPick(l.code)}
                whileHover={{ scale: motionTokens.scale.pop }}
                whileTap={{ scale: motionTokens.scale.press, y: 3 }}
                transition={springs.snappy}
                className={`min-h-20 rounded-[26px] px-6 font-display text-3xl font-extrabold ${
                  i === 0
                    ? 'bg-sarson-400 text-khet-950 shadow-[0_8px_0_-2px_var(--color-sarson-500)]'
                    : 'bg-white text-khet-900 shadow-[0_8px_0_-2px_rgba(255,255,255,.35)]'
                }`}
              >
                {l.label}
              </motion.button>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  )
}
