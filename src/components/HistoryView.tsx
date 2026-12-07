import type { HistoryEntry } from '../lib/history'
import { useLocale } from '../locales'
import { Button } from './ui'

export function HistoryView({ entries, onClear }: { entries: HistoryEntry[]; onClear: () => void }) {
  const { locale, t } = useLocale()
  if (entries.length === 0) return <p className="text-lg text-stone-600">{t('historyEmpty')}</p>
  const fmt = new Intl.DateTimeFormat(locale.code === 'hi' ? 'hi-IN' : 'en-IN', { dateStyle: 'medium', timeStyle: 'short' })
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-leaf-900">{t('historyTitle')}</h2>
      <ul className="space-y-3">
        {entries.map((e) => {
          const title = e.classId && (e.status === 'disease' || e.status === 'healthy')
            ? locale.diseases[e.classId].name
            : t('unsureTitle')
          return (
            <li key={e.id} className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-black/5">
              <img src={e.thumb} alt="" className="h-16 w-16 shrink-0 rounded-xl object-cover" />
              <div className="min-w-0">
                <p className="font-bold leading-tight">{title}</p>
                <p className="text-sm text-stone-600">
                  {locale.crops[e.crop]}
                  {e.confidence != null && e.status !== 'unsure' ? ` · ${t('percentSure', { percent: Math.round(e.confidence * 100) })}` : ''}
                </p>
                <p className="text-xs text-stone-500">{fmt.format(new Date(e.at))}</p>
              </div>
            </li>
          )
        })}
      </ul>
      <Button tone="secondary" onClick={onClear}>{t('clearHistory')}</Button>
    </div>
  )
}
