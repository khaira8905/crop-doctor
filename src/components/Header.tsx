import { ArrowLeft, Languages, WifiOff } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { springs } from '../lib/motion'
import { LOCALES, useLocale } from '../locales'
import { Logo } from './Logo'

function useOnline() {
  const [online, setOnline] = useState(() => navigator.onLine)
  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])
  return online
}

export function Header({ onBack, onHome }: { onBack?: () => void; onHome: () => void }) {
  const { locale, t, setLanguage } = useLocale()
  const online = useOnline()
  const other = LOCALES.find((l) => l.code !== locale.code) ?? locale
  return (
    <header className="sticky top-0 z-20 bg-khet-900/95 text-white backdrop-blur supports-[backdrop-filter]:bg-khet-900/85">
      <div className="mx-auto flex max-w-xl items-center gap-1 px-3 py-2">
        <AnimatePresence initial={false}>
          {onBack && (
            <motion.button
              key="back"
              type="button"
              onClick={onBack}
              initial={{ opacity: 0, x: -12, width: 0 }}
              animate={{ opacity: 1, x: 0, width: 44 }}
              exit={{ opacity: 0, x: -12, width: 0 }}
              transition={springs.snappy}
              whileTap={{ scale: 0.9 }}
              className="flex h-11 shrink-0 items-center justify-center overflow-hidden rounded-full hover:bg-white/10"
              aria-label={t('back')}
            >
              <ArrowLeft aria-hidden />
            </motion.button>
          )}
        </AnimatePresence>
        <button type="button" onClick={onHome} className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl py-1 pl-1 text-left">
          <Logo size={34} className="shrink-0 rounded-[10px] ring-1 ring-white/15" />
          <span className="truncate font-display text-[1.35rem] font-extrabold leading-none tracking-tight">{t('appName')}</span>
        </button>
        <AnimatePresence>
          {!online && (
            <motion.span
              key="offline"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="flex items-center gap-1 rounded-full bg-sarson-400 px-2 py-1 text-xs font-bold text-khet-950"
            >
              <WifiOff size={14} aria-hidden /> {t('offline')}
            </motion.span>
          )}
        </AnimatePresence>
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={() => setLanguage(other.code)}
          className="flex min-h-11 items-center gap-1.5 rounded-full bg-white/10 px-3.5 text-base font-bold ring-1 ring-white/25 hover:bg-white/15"
          aria-label={other.label}
          lang={other.code}
        >
          <Languages size={18} aria-hidden className="text-sarson-300" />
          {other.label}
        </motion.button>
      </div>
    </header>
  )
}
