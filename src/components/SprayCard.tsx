import { Droplets, Leaf, RotateCw } from 'lucide-react'
import type { Spray } from '../data/catalog'
import { useLocale } from '../locales'
import { sprayLines } from '../lib/format'
import { Pill } from './ui'

export function SprayCard({ spray }: { spray: Spray }) {
  const { locale, t } = useLocale()
  const line = sprayLines(spray, locale)
  return (
    <div className="rounded-xl border border-leaf-100 bg-leaf-50 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-bold text-leaf-900">{line.product}</span>
        {line.organic && (
          <Pill className="bg-leaf-700 text-white">
            <Leaf size={14} aria-hidden /> {t('organic')}
          </Pill>
        )}
      </div>
      <p className="mt-1 flex items-center gap-2 text-lg font-semibold">
        <Droplets size={18} className="shrink-0 text-sky-700" aria-hidden />
        {line.perLitre}
      </p>
      <p className="ml-7 text-stone-700">{line.perTank}</p>
      {line.repeat && (
        <p className="mt-1 flex items-center gap-2 text-sm text-stone-600">
          <RotateCw size={14} className="shrink-0" aria-hidden />
          {line.repeat}
        </p>
      )}
    </div>
  )
}
