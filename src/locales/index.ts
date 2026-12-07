import { createContext, useContext } from 'react'
import { en } from './en'
import { hi } from './hi'
import type { Locale, UiKey } from './types'

/**
 * Every supported language. To add one (for example Punjabi), copy en.ts to pa.ts,
 * translate the text, and add it here. TypeScript reports anything left out.
 */
export const LOCALES: Locale[] = [hi, en]

export function getLocale(code: string | null | undefined): Locale | undefined {
  return LOCALES.find((l) => l.code === code)
}

/** Fill {placeholders} in a string. */
export function fill(text: string, vars: Record<string, string | number> = {}): string {
  return text.replace(/\{(\w+)\}/g, (_, k: string) => (k in vars ? String(vars[k]) : `{${k}}`))
}

export interface LocaleState {
  locale: Locale
  t: (key: UiKey, vars?: Record<string, string | number>) => string
  setLanguage: (code: string) => void
}

export const LocaleContext = createContext<LocaleState | null>(null)

export function useLocale(): LocaleState {
  const ctx = useContext(LocaleContext)
  if (!ctx) throw new Error('useLocale must be used inside LocaleContext')
  return ctx
}

export function makeT(locale: Locale) {
  return (key: UiKey, vars?: Record<string, string | number>) => fill(locale.ui[key], vars)
}

export type { Locale, UiKey }
