import type { ReactNode } from 'react'
import type { Pattern, Where } from '../data/catalog'

/** Simple drawings so the nutrient check works for people who prefer pictures to words. */

const LEAF = 'M50 93 C 18 72, 14 36, 50 7 C 86 36, 82 72, 50 93 Z'
const VEINS = ['M50 90 L50 12', 'M50 32 L32 22', 'M50 32 L68 22', 'M50 48 L27 38', 'M50 48 L73 38', 'M50 64 L29 56', 'M50 64 L71 56', 'M50 79 L35 73', 'M50 79 L65 73']

const GREEN = '#3f9142'
const DARK_GREEN = '#24632a'
const YELLOW = '#e9d548'
const PALE = '#f1ea9a'

function Leaf({ fill, vein, veinWidth = 2, edge, edgeWidth = 0, children }: {
  fill: string; vein: string; veinWidth?: number; edge?: string; edgeWidth?: number; children?: ReactNode
}) {
  return (
    <g>
      <path d={LEAF} fill={fill} />
      {children}
      {VEINS.map((d) => <path key={d} d={d} stroke={vein} strokeWidth={veinWidth} strokeLinecap="round" fill="none" />)}
      {edge && <path d={LEAF} fill="none" stroke={edge} strokeWidth={edgeWidth} strokeLinejoin="round" />}
    </g>
  )
}

function PatternArt({ pattern }: { pattern: Pattern }) {
  switch (pattern) {
    case 'old_whole_yellow':
      return (
        <>
          <defs>
            <linearGradient id="tipYellow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={YELLOW} />
              <stop offset="0.75" stopColor="#c9d763" />
              <stop offset="1" stopColor="#9cbf5a" />
            </linearGradient>
          </defs>
          <Leaf fill="url(#tipYellow)" vein="#d8c845" />
        </>
      )
    case 'old_edges_burnt':
      return <Leaf fill={GREEN} vein={DARK_GREEN} edge="#8a5a1e" edgeWidth={9} />
    case 'old_between_veins':
    case 'new_between_veins':
      return <Leaf fill={pattern === 'new_between_veins' ? '#f5f0b8' : YELLOW} vein={GREEN} veinWidth={6} edge={GREEN} edgeWidth={2} />
    case 'old_purple':
      return (
        <Leaf fill={DARK_GREEN} vein="#1b4a20">
          <path d="M50 93 C 30 80, 22 62, 26 48 C 38 58, 44 74, 50 93 Z" fill="#7b3f8c" opacity="0.85" />
          <path d="M50 93 C 70 80, 78 62, 74 48 C 62 58, 56 74, 50 93 Z" fill="#7b3f8c" opacity="0.85" />
        </Leaf>
      )
    case 'new_small_bunched':
      return (
        <g>
          {[-40, -15, 15, 40].map((r) => (
            <g key={r} transform={`rotate(${r} 50 88)`}>
              <path d="M50 88 C 42 72, 43 58, 50 46 C 57 58, 58 72, 50 88 Z" fill="#b8c24a" />
              <path d="M50 86 L50 50" stroke="#7a8a2c" strokeWidth="1.5" />
              <circle cx="48" cy="66" r="2.2" fill="#8a5a1e" />
            </g>
          ))}
        </g>
      )
    case 'new_whole_pale':
      return <Leaf fill={PALE} vein="#e0d77a" />
    case 'tip_fruit_rot':
      return (
        <g>
          <path d="M50 22 C 50 14, 56 10, 60 10" stroke={DARK_GREEN} strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M38 24 L50 20 L62 24 L56 28 L50 26 L44 28 Z" fill={GREEN} />
          <circle cx="50" cy="56" r="32" fill="#d93b2b" />
          <ellipse cx="50" cy="80" rx="16" ry="8" fill="#2b1d14" />
          <ellipse cx="38" cy="44" rx="7" ry="4" fill="#fff" opacity="0.35" />
        </g>
      )
    case 'tip_brittle':
      return (
        <g transform="rotate(12 50 50)">
          <path d="M50 93 C 22 74, 24 46, 44 22 C 58 36, 34 52, 60 60 C 78 66, 72 82, 50 93 Z" fill="#6d9a3e" />
          <path d="M44 22 C 46 14, 52 9, 56 8 C 54 16, 50 20, 44 22 Z" fill="#7a4a1c" />
          <path d="M50 90 C 44 70, 48 50, 44 24" stroke="#46702a" strokeWidth="3" fill="none" />
        </g>
      )
  }
}

function WhereArt({ where }: { where: Where }) {
  const hl = '#f5b400'
  const leaf = (x: number, y: number, r: number, on: boolean) => (
    <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${r})`}>
      <path d="M0 0 C 6 -6, 16 -6, 22 0 C 16 6, 6 6, 0 0 Z" fill={on ? hl : GREEN} stroke={on ? '#a36f00' : 'none'} strokeWidth="1.5" />
    </g>
  )
  return (
    <g>
      <path d="M50 95 L50 14" stroke={DARK_GREEN} strokeWidth="4" strokeLinecap="round" />
      {leaf(50, 78, 20, where === 'old')}
      {leaf(50, 72, 160, where === 'old')}
      {leaf(50, 56, -10, false)}
      {leaf(50, 50, 190, false)}
      {leaf(50, 34, -30, where === 'new')}
      {leaf(50, 28, 210, where === 'new')}
      {where === 'tip' ? (
        <g>
          <circle cx="50" cy="14" r="9" fill={hl} stroke="#a36f00" strokeWidth="1.5" />
          <circle cx="72" cy="48" r="9" fill="#d93b2b" stroke={hl} strokeWidth="3" />
          <path d="M50 52 L66 44" stroke={DARK_GREEN} strokeWidth="2" />
        </g>
      ) : (
        <circle cx="50" cy="14" r="5" fill={GREEN} />
      )}
    </g>
  )
}

export function LeafPicture({ pattern, where, className = 'h-20 w-20' }: { pattern?: Pattern; where?: Where; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      {pattern ? <PatternArt pattern={pattern} /> : where ? <WhereArt where={where} /> : null}
    </svg>
  )
}
