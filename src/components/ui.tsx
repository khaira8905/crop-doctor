import type { ButtonHTMLAttributes, ReactNode } from 'react'

type Tone = 'primary' | 'secondary' | 'quiet'

const tones: Record<Tone, string> = {
  primary: 'bg-leaf-800 text-white active:bg-leaf-900 shadow-sm',
  secondary: 'bg-white text-leaf-900 border-2 border-leaf-800 active:bg-leaf-50',
  quiet: 'bg-transparent text-leaf-800 underline underline-offset-4',
}

export function Button({ tone = 'primary', className = '', children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: Tone }) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-14 w-full items-center justify-center gap-3 rounded-2xl px-5 py-3 text-lg font-semibold transition disabled:opacity-50 ${tones[tone]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5 ${className}`}>{children}</div>
}

export function Section({ title, icon, children }: { title: string; icon?: ReactNode; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h3 className="flex items-center gap-2 text-base font-bold text-leaf-900">
        {icon}
        {title}
      </h3>
      {children}
    </section>
  )
}

export function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="space-y-1.5">
      {items.map((item) => (
        <li key={item} className="flex gap-2">
          <span aria-hidden className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-leaf-700" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  )
}

export function Pill({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-semibold ${className}`}>{children}</span>
}
