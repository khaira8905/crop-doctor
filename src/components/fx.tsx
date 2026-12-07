import { animate, motion, useInView, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { springs } from '../lib/motion'

/* ------------------------------------------------------------------ */
/* Contour map: the lines of a survey map of a field, drawn once.      */
/* ------------------------------------------------------------------ */

/** Small deterministic random numbers, so the map looks the same on every visit. */
function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

/** A closed, smooth, wobbly ring (Catmull-Rom through points, as cubic Béziers). */
function ring(cx: number, cy: number, r: number, wobble: number[], phase: number[], squash: number) {
  const n = 28
  const pts: [number, number][] = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    let d = r
    wobble.forEach((w, k) => { d += w * Math.sin(a * (k + 2) + phase[k]) })
    pts.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d * squash])
  }
  let path = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n]
    const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6
    const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6
    path += `C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`
  }
  return path + 'Z'
}

function contourPaths(): string[] {
  const rnd = seeded(20261207)
  const hills = [
    { cx: 260, cy: 220, rings: 9 }, { cx: 980, cy: 160, rings: 7 }, { cx: 760, cy: 700, rings: 10 }, { cx: 120, cy: 820, rings: 6 },
  ]
  const out: string[] = []
  for (const h of hills) {
    const wobble = [0, 1, 2].map(() => 6 + rnd() * 14)
    const phase = [0, 1, 2].map(() => rnd() * Math.PI * 2)
    const squash = 0.7 + rnd() * 0.4
    for (let k = 1; k <= h.rings; k++) {
      // Rings widen and grow more uneven away from the top of the hill, as on a real map.
      out.push(ring(h.cx, h.cy, k * 34, wobble.map((w) => w * (0.4 + k / h.rings)), phase.map((p) => p + k * 0.15), squash))
    }
  }
  return out
}

const CONTOURS = contourPaths()

/** Topographic lines in the current text colour. `drift` lets them move very slowly. */
export function Contours({ className = '', drift = false }: { className?: string; drift?: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 1200 900" preserveAspectRatio="xMidYMid slice" className={className}>
      <g fill="none" stroke="currentColor" className={drift ? 'animate-drift' : undefined}>
        {CONTOURS.map((d, i) => <path key={i} d={d} strokeWidth={i % 4 === 0 ? 2.2 : 1.2} />)}
      </g>
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/* Kinetic headline: each word rises out of a slot, one after another. */
/* Words, not letters: splitting Hindi into letters breaks its shapes. */
/* ------------------------------------------------------------------ */

export function KineticText({ text, delay = 0, className = '' }: { text: string; delay?: number; className?: string }) {
  const reduce = useReducedMotion()
  const words = text.split(' ')
  return (
    <span className={className}>
      {words.map((w, i) => (
        <span key={`${w}-${i}`}>
          <span className="inline-block overflow-hidden pb-[0.12em] align-bottom">
            <motion.span
              className="inline-block"
              initial={reduce ? false : { y: '105%', rotate: 6 }}
              animate={{ y: '0%', rotate: 0 }}
              transition={{ ...springs.gentle, delay: delay + i * 0.08 }}
            >
              {w}
            </motion.span>
          </span>
          {i < words.length - 1 && ' '}
        </span>
      ))}
    </span>
  )
}

/* ------------------------------------------------------------------ */
/* A number that counts up when it scrolls into view.                  */
/* ------------------------------------------------------------------ */

export function CountUp({ to, suffix = '', format }: { to: number; suffix?: string; format?: (n: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: '-40px' })
  const reduce = useReducedMotion()
  const [n, setN] = useState(reduce ? to : 0)
  useEffect(() => {
    if (!inView || reduce) return
    const controls = animate(0, to, { duration: 1.4, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => setN(Math.round(v)) })
    return () => controls.stop()
  }, [inView, reduce, to])
  return <span ref={ref}>{format ? format(n) : n}{suffix}</span>
}

/* ------------------------------------------------------------------ */
/* A card that tilts towards the pointer, with a soft glare.           */
/* ------------------------------------------------------------------ */

export function TiltCard({ children, className = '', onClick }: {
  children: ReactNode
  className?: string
  onClick: () => void
}) {
  const reduce = useReducedMotion()
  const px = useMotionValue(0.5)
  const py = useMotionValue(0.5)
  const rx = useSpring(useTransform(py, [0, 1], [7, -7]), { stiffness: 260, damping: 20 })
  const ry = useSpring(useTransform(px, [0, 1], [-9, 9]), { stiffness: 260, damping: 20 })
  const glare = useTransform([px, py], ([x, y]) => `radial-gradient(circle at ${Number(x) * 100}% ${Number(y) * 100}%, rgba(255,255,255,.5), transparent 55%)`)

  const move = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (reduce || e.pointerType === 'touch') return
    const r = e.currentTarget.getBoundingClientRect()
    px.set((e.clientX - r.left) / r.width)
    py.set((e.clientY - r.top) / r.height)
  }
  const leave = () => { px.set(0.5); py.set(0.5) }

  return (
    <motion.button
      type="button"
      onClick={onClick}
      onPointerMove={move}
      onPointerLeave={leave}
      whileHover={reduce ? undefined : 'hover'}
      whileTap={{ scale: 0.95 }}
      transition={springs.snappy}
      style={reduce ? undefined : { rotateX: rx, rotateY: ry, transformPerspective: 700 }}
      className={`group relative overflow-hidden text-left ${className}`}
    >
      {children}
      {!reduce && <motion.span aria-hidden className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100" style={{ background: glare }} />}
    </motion.button>
  )
}

/** Variants for an icon inside a TiltCard: it wiggles while the card is hovered. */
export const wiggle = {
  hover: { rotate: [0, -12, 10, -6, 0], scale: 1.12, transition: { duration: 0.6 } },
}

/* ------------------------------------------------------------------ */
/* Rising pollen: small dots drifting up through the hero.             */
/* ------------------------------------------------------------------ */

const POLLEN = Array.from({ length: 14 }, (_, i) => {
  const r = seeded(77 + i * 131)
  return { left: r() * 100, size: 3 + r() * 5, delay: r() * 8, duration: 7 + r() * 7, gold: r() > 0.35 }
})

export function Pollen({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      {POLLEN.map((p, i) => (
        <span
          key={i}
          className={`absolute bottom-0 animate-pollen rounded-full opacity-0 ${p.gold ? 'bg-sarson-300' : 'bg-white/80'}`}
          style={{ left: `${p.left}%`, width: p.size, height: p.size, animationDelay: `${p.delay}s`, animationDuration: `${p.duration}s` }}
        />
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Grass blades along the bottom of the hero, swaying in the wind.     */
/* ------------------------------------------------------------------ */

const BLADES = Array.from({ length: 34 }, (_, i) => {
  const r = seeded(500 + i * 97)
  const x = (i / 33) * 400 + (r() - 0.5) * 10
  const h = 26 + r() * 46
  const lean = (r() - 0.5) * 22
  const d = `M${(x - 3).toFixed(1)},80 Q${(x + lean / 2).toFixed(1)},${(80 - h / 2).toFixed(1)} ${(x + lean).toFixed(1)},${(80 - h).toFixed(1)} Q${(x + lean / 2 + 2).toFixed(1)},${(80 - h / 2).toFixed(1)} ${(x + 3).toFixed(1)},80Z`
  return { d, delay: r() * 2.5, dark: r() > 0.5, x }
})

export function GrassEdge({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 400 80" preserveAspectRatio="none" className={className}>
      {BLADES.map((b, i) => (
        <path
          key={i}
          d={b.d}
          className={`animate-sway ${b.dark ? 'fill-khet-800' : 'fill-dhaan-500'}`}
          style={{ transformOrigin: `${b.x}px 80px`, transformBox: 'view-box', animationDelay: `-${b.delay}s` }}
        />
      ))}
    </svg>
  )
}
