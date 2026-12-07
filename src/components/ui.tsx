import { motion, useReducedMotion, type HTMLMotionProps } from 'motion/react'
import { useState, type ReactNode } from 'react'
import { motionTokens, springs } from '../lib/motion'

type Tone = 'primary' | 'action' | 'secondary' | 'quiet'

const tones: Record<Tone, string> = {
  primary: 'bg-khet-900 text-white shadow-[0_5px_0_-1px_var(--color-khet-950)]',
  action: 'bg-sarson-400 text-khet-950 shadow-[0_5px_0_-1px_var(--color-sarson-500)]',
  secondary: 'bg-white text-khet-900 ring-2 ring-inset ring-khet-900/80',
  quiet: 'bg-transparent text-khet-700 underline decoration-2 underline-offset-4',
}

interface Ripple { id: number; x: number; y: number; size: number }

/** A soft circle that spreads from where the finger touched, then fades. */
function useRipples() {
  const reduce = useReducedMotion()
  const [ripples, setRipples] = useState<Ripple[]>([])
  const start = (e: React.PointerEvent<HTMLElement>) => {
    if (reduce) return
    const r = e.currentTarget.getBoundingClientRect()
    const size = Math.max(r.width, r.height) * 2.2
    setRipples((list) => [...list, { id: performance.now() + Math.random(), x: e.clientX - r.left, y: e.clientY - r.top, size }])
  }
  const layer = ripples.map((rp) => (
    <motion.span
      key={rp.id}
      aria-hidden
      className="pointer-events-none absolute rounded-full bg-current"
      style={{ left: rp.x - rp.size / 2, top: rp.y - rp.size / 2, width: rp.size, height: rp.size }}
      initial={{ scale: 0, opacity: 0.22 }}
      animate={{ scale: 1, opacity: 0 }}
      transition={{ duration: 0.65, ease: 'easeOut' }}
      onAnimationComplete={() => setRipples((list) => list.filter((x) => x.id !== rp.id))}
    />
  ))
  return { start, layer }
}

export function Button({ tone = 'primary', className = '', children, onPointerDown, ...rest }: HTMLMotionProps<'button'> & { tone?: Tone }) {
  const ripple = useRipples()
  return (
    <motion.button
      type="button"
      whileTap={{ scale: motionTokens.scale.press, y: 2 }}
      transition={springs.snappy}
      className={`relative inline-flex min-h-14 w-full items-center justify-center gap-3 overflow-hidden rounded-2xl px-5 py-3 text-lg font-bold disabled:opacity-50 ${tones[tone]} ${className}`}
      onPointerDown={(e) => { ripple.start(e); onPointerDown?.(e) }}
      {...rest}
    >
      {ripple.layer}
      {children as ReactNode}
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
  const ripple = useRipples()
  return (
    <motion.a
      href={href}
      whileTap={{ scale: motionTokens.scale.press, y: 2 }}
      transition={springs.snappy}
      onPointerDown={ripple.start}
      className={`relative flex min-h-14 items-center justify-center gap-3 overflow-hidden rounded-2xl bg-white px-5 text-lg font-bold text-khet-900 ring-2 ring-inset ring-khet-900/80 ${className}`}
    >
      {ripple.layer}
      {children}
    </motion.a>
  )
}
