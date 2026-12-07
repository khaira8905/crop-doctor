import { motion, type HTMLMotionProps } from 'motion/react'
import type { ReactNode } from 'react'
import { motionTokens, springs } from '../lib/motion'

type Tone = 'primary' | 'action' | 'secondary' | 'quiet'

const tones: Record<Tone, string> = {
  primary: 'bg-khet-900 text-white shadow-[0_5px_0_-1px_var(--color-khet-950)]',
  action: 'bg-sarson-400 text-khet-950 shadow-[0_5px_0_-1px_var(--color-sarson-500)]',
  secondary: 'bg-white text-khet-900 ring-2 ring-inset ring-khet-900/80',
  quiet: 'bg-transparent text-khet-700 underline decoration-2 underline-offset-4',
}

export function Button({ tone = 'primary', className = '', children, ...rest }: HTMLMotionProps<'button'> & { tone?: Tone }) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: motionTokens.scale.press, y: 2 }}
      transition={springs.snappy}
      className={`inline-flex min-h-14 w-full items-center justify-center gap-3 rounded-2xl px-5 py-3 text-lg font-bold disabled:opacity-50 ${tones[tone]} ${className}`}
      {...rest}
    >
      {children}
    </motion.button>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-[22px] bg-white p-5 ring-1 ring-khet-900/8 ${className}`}>{children}</div>
}

export function Section({ title, icon, children }: { title: string; icon?: ReactNode; children: ReactNode }) {
  return (
    <section className="space-y-2.5">
      <h3 className="flex items-center gap-2 text-lg font-bold text-khet-900">
        {icon}
        {title}
      </h3>
      {children}
    </section>
  )
}

/** Bullet points marked with a small leaf instead of a dot. */
export function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li key={item} className="flex gap-2.5">
          <svg aria-hidden viewBox="0 0 12 12" className="mt-[0.45em] h-3 w-3 shrink-0 text-dhaan-500">
            <path d="M1 11C1 5 5 1 11 1C11 7 7 11 1 11Z" fill="currentColor" />
          </svg>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  )
}

export function Pill({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-semibold ${className}`}>{children}</span>
}

/** A link that looks and moves like a button (for phone numbers). */
export function LinkButton({ href, children, className = '' }: { href: string; children: ReactNode; className?: string }) {
  return (
    <motion.a
      href={href}
      whileTap={{ scale: motionTokens.scale.press, y: 2 }}
      transition={springs.snappy}
      className={`flex min-h-14 items-center justify-center gap-3 rounded-2xl bg-white px-5 text-lg font-bold text-khet-900 ring-2 ring-inset ring-khet-900/80 ${className}`}
    >
      {children}
    </motion.a>
  )
}
