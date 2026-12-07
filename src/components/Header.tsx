import { ArrowLeft, WifiOff } from 'lucide-react'
import { useEffect, useState } from 'react'
import { LOCALES, useLocale } from '../locales'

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
    <header className="sticky top-0 z-10 bg-leaf-800 text-white shadow">
      <div className="mx-auto flex max-w-xl items-center gap-2 px-3 py-2">
        {onBack ? (
          <button type="button" onClick={onBack} className="flex h-11 w-11 items-center justify-center rounded-full active:bg-leaf-900" aria-label={t('back')}>
            <ArrowLeft aria-hidden />
          </button>
        ) : (
          <span className="w-2" />
        )}
        <button type="button" onClick={onHome} className="flex-1 truncate text-left text-xl font-bold">
          🌱 {t('appName')}
        </button>
        {!online && (
          <span className="flex items-center gap-1 rounded-full bg-amber-300 px-2 py-1 text-xs font-bold text-amber-950">
            <WifiOff size={14} aria-hidden /> {t('offline')}
          </span>
        )}
        <button
          type="button"
          onClick={() => setLanguage(other.code)}
          className="min-h-11 rounded-full border-2 border-white/70 px-3 text-base font-bold active:bg-leaf-900"
          aria-label={other.label}
          lang={other.code}
        >
          {other.label}
        </button>
      </div>
    </header>
  )
}
