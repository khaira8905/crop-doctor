import { LOCALES } from '../locales'

/** First screen: shown in every language at once, so anyone can pick theirs. */
export function LanguagePicker({ onPick }: { onPick: (code: string) => void }) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-8 px-6 py-10">
      <div className="text-center">
        <div className="text-6xl" aria-hidden>🌱</div>
        <h1 className="mt-3 text-3xl font-bold text-leaf-900">
          {LOCALES.map((l) => l.ui.appName).join(' · ')}
        </h1>
        {LOCALES.map((l) => (
          <p key={l.code} lang={l.code} className="mt-1 text-lg text-stone-700">{l.ui.chooseLanguage}</p>
        ))}
      </div>
      <div className="grid gap-4">
        {LOCALES.map((l) => (
          <button
            key={l.code}
            type="button"
            lang={l.code}
            onClick={() => onPick(l.code)}
            className="min-h-20 rounded-3xl bg-leaf-800 px-6 text-3xl font-bold text-white shadow-md active:bg-leaf-900"
          >
            {l.label}
          </button>
        ))}
      </div>
    </div>
  )
}
