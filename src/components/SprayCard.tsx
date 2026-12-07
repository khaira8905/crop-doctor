import { Droplets, Leaf, RotateCw } from 'lucide-react'
import type { Spray } from '../data/catalog'
import { useLocale } from '../locales'
import { sprayLines } from '../lib/format'
import { Pill } from './ui'

/** One spray: the product, then the dose as the largest text, since that is what gets measured. */
export function SprayCard({ spray }: { spray: Spray }) {
  const { locale, t } = useLocale()
  const line = sprayLines(spray, locale)
  return (
    <div className={`relative overflow-hidden rounded-[18px] p-4 ${line.organic ? 'bg-dhaan-50 ring-1 ring-dhaan-500/30' : 'bg-patta ring-1 ring-khet-900/10'}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-bold text-khet-900">{line.product}</span>
        {line.organic && (
          <Pill className="bg-dhaan-500 text-white">
            <Leaf size={14} aria-hidden /> {t('organic')}
          </Pill>
        )}
      </div>
      <p className="mt-2 flex items-center gap-2 font-display text-[1.35rem] font-extrabold leading-tight text-ink">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky-100">
          <Droplets size={18} className="text-sky-700" aria-hidden />
        </span>
        {line.perLitre}
      </p>
      <p className="ml-10 text-ink/75">{line.perTank}</p>
      {line.repeat && (
        <p className="mt-2 flex items-center gap-2 text-sm text-ink/60">
          <RotateCw size={14} className="shrink-0" aria-hidden />
          {line.repeat}
        </p>
      )}
    </div>
  )
}
