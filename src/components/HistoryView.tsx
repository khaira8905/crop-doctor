import { ChevronRight, Sprout } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import type { HistoryEntry } from '../lib/history'
import { motionTokens, riseItem, springs, staggerList } from '../lib/motion'
import { useLocale } from '../locales'
import { Button } from './ui'

export function HistoryView({ entries, onClear, onOpen }: {
  entries: HistoryEntry[]
  onClear: () => void
  onOpen: (entry: HistoryEntry) => void
}) {
  const { locale, t } = useLocale()
  const reduce = useReducedMotion()
  if (entries.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-center">
        <Sprout size={48} className="text-khet-600" aria-hidden />
        <p className="text-lg text-ink/70">{t('historyEmpty')}</p>
      </div>
    )
  }
  const fmt = new Intl.DateTimeFormat(locale.code === 'hi' ? 'hi-IN' : 'en-IN', { dateStyle: 'medium', timeStyle: 'short' })
  return (
    <div className="space-y-5">
      <h2 className="pt-1 text-[2rem] font-extrabold text-khet-900">{t('historyTitle')}</h2>
      <motion.ul className="space-y-3" variants={staggerList} initial={reduce ? false : 'hidden'} animate="visible">
        {entries.map((e) => {
          const named = e.classId && (e.status === 'disease' || e.status === 'healthy')
          const title = named && e.classId ? locale.diseases[e.classId].name : e.status === 'not_a_crop' ? t('notCropTitle') : t('unsureTitle')
          const dot = e.status === 'healthy' ? 'bg-dhaan-500' : e.status === 'disease' ? 'bg-mirch-600' : 'bg-sarson-400'
          return (
            <motion.li key={e.id} variants={riseItem}>
              <motion.button
                type="button"
                onClick={() => onOpen(e)}
                whileHover={{ x: 4 }}
                whileTap={{ scale: motionTokens.scale.press }}
                transition={springs.snappy}
                className="flex w-full items-center gap-3 rounded-[22px] bg-white p-3 text-left ring-1 ring-khet-900/10"
                aria-label={`${title}, ${locale.crops[e.crop]}. ${t('seeAdvice')}`}
              >
                <span className="relative shrink-0">
                  <img src={e.thumb} alt="" className="h-16 w-16 rounded-[16px] object-cover" />
                  <span aria-hidden className={`absolute -right-1 -top-1 h-4 w-4 rounded-full ring-2 ring-white ${dot}`} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-lg font-bold leading-tight">{title}</span>
                  <span className="block text-sm text-ink/70">
                    {locale.crops[e.crop]}
                    {e.confidence != null && e.status !== 'unsure' ? `, ${t('percentSure', { percent: Math.round(e.confidence * 100) })}` : ''}
                  </span>
                  <span className="block text-xs text-ink/50">{fmt.format(new Date(e.at))}</span>
                </span>
                <ChevronRight aria-hidden className="shrink-0 text-khet-900/30" />
              </motion.button>
            </motion.li>
          )
        })}
      </motion.ul>
      <Button tone="secondary" onClick={onClear}>{t('clearHistory')}</Button>
    </div>
  )
}
