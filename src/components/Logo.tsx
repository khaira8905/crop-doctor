import { motion, useReducedMotion } from 'motion/react'

/**
 * The Fasal Saathi mark: a wheat ear in front of the rising sun, over field rows.
 * Same drawing as public/icon.svg. With `animated`, the sun rises and the ear sways once it is up.
 */
export function Logo({ size = 40, animated = false, shape = 'squircle', className = '' }: {
  size?: number
  animated?: boolean
  shape?: 'squircle' | 'circle'
  className?: string
}) {
  const reduce = useReducedMotion()
  const move = animated && !reduce
  const clip = shape === 'circle' ? <circle cx="256" cy="256" r="256" /> : <rect width="512" height="512" rx="118" />
  return (
    <svg viewBox="0 0 512 512" width={size} height={size} className={className} aria-hidden focusable="false">
      <defs><clipPath id={`logo-${shape}`}>{clip}</clipPath></defs>
      <g clipPath={`url(#logo-${shape})`}>
        <rect x="-10" y="-10" width="532" height="532" fill="#0F3B2C" />
        <motion.g
          initial={move ? { y: 140, opacity: 0.4 } : false}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
        >
          <circle cx="322" cy="206" r="100" fill="#F2B321"/>
        </motion.g>
        <g fill="none" strokeLinecap="round">
  <path d="M-20 446 Q256 362 532 446" stroke="#2E7D4F" strokeWidth="28"/>
  <path d="M-20 506 Q256 420 532 506" stroke="#1F5E3E" strokeWidth="28"/>
 </g>
        <motion.g
          style={{ transformOrigin: '244px 470px', transformBox: 'view-box' }}
          initial={move ? { rotate: -14, opacity: 0 } : false}
          animate={move ? { rotate: [-14, 3, -2, 0], opacity: 1 } : { rotate: 0, opacity: 1 }}
          transition={{ duration: 1.6, ease: 'easeOut', delay: 0.35 }}
        >
          <path d="M240 476 C 176 430, 132 372, 112 298 C 162 342, 214 392, 250 458 Z" fill="#7CC576"/>
          <polyline points="244.0,470.0 245.0,461.0 245.9,452.0 246.9,443.0 247.9,434.0 248.9,425.0 249.8,416.0 250.8,407.0 251.7,398.0 252.7,389.0 253.6,380.0 254.5,371.0 255.4,362.0 256.3,353.0 257.2,344.0 258.1,335.0 258.9,326.0 259.7,317.0 260.6,308.0 261.4,299.0 262.2,290.0 262.9,281.0 263.7,272.0 264.4,263.0 265.1,254.0 265.8,245.0 266.4,236.0 267.1,227.0 267.7,218.0 268.3,209.0 268.8,200.0 269.4,191.0 269.9,182.0 270.4,173.0 270.8,164.0 271.2,155.0 271.6,146.0 272.0,137.0 272.3,128.0" fill="none" stroke="#FFF1C9" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round"/>
 <g stroke="#FFF1C9" strokeWidth="3.5" strokeLinecap="round"><line x1="241.9" y1="281.5" x2="221.9" y2="229.5"/><line x1="283.1" y1="282.9" x2="303.1" y2="230.9"/><line x1="243.8" y1="259.2" x2="223.8" y2="207.2"/><line x1="285.0" y1="260.6" x2="305.0" y2="208.6"/><line x1="245.5" y1="236.9" x2="225.5" y2="184.9"/><line x1="286.7" y1="238.2" x2="306.7" y2="186.2"/><line x1="247.0" y1="214.6" x2="227.0" y2="162.6"/><line x1="288.3" y1="215.8" x2="308.3" y2="163.8"/><line x1="248.4" y1="192.4" x2="228.4" y2="140.4"/><line x1="289.7" y1="193.4" x2="309.7" y2="141.4"/><line x1="249.7" y1="170.1" x2="229.7" y2="118.1"/><line x1="290.9" y1="171.0" x2="310.9" y2="119.0"/><line x1="250.8" y1="147.8" x2="230.8" y2="95.8"/><line x1="292.0" y1="148.6" x2="312.0" y2="96.6"/><line x1="251.7" y1="125.6" x2="231.7" y2="73.6"/><line x1="292.9" y1="126.3" x2="312.9" y2="74.3"/><line x1="272.4" y1="103.8" x2="275.4" y2="45.8"/></g>
 <g fill="#FFF1C9" stroke="#0F3B2C" strokeWidth="2.5"><ellipse cx="248.4" cy="300.4" rx="11" ry="23" transform="rotate(-18.9 248.4 300.4)"/><ellipse cx="273.4" cy="300.4" rx="11" ry="23" transform="rotate(29.1 273.4 300.4)"/><ellipse cx="250.3" cy="278.1" rx="11" ry="23" transform="rotate(-19.2 250.3 278.1)"/><ellipse cx="275.3" cy="278.1" rx="11" ry="23" transform="rotate(28.8 275.3 278.1)"/><ellipse cx="252.2" cy="255.8" rx="11" ry="23" transform="rotate(-19.5 252.2 255.8)"/><ellipse cx="277.2" cy="255.8" rx="11" ry="23" transform="rotate(28.5 277.2 255.8)"/><ellipse cx="253.8" cy="233.4" rx="11" ry="23" transform="rotate(-19.9 253.8 233.4)"/><ellipse cx="278.8" cy="233.4" rx="11" ry="23" transform="rotate(28.1 278.8 233.4)"/><ellipse cx="255.4" cy="211.1" rx="11" ry="23" transform="rotate(-20.3 255.4 211.1)"/><ellipse cx="280.4" cy="211.1" rx="11" ry="23" transform="rotate(27.7 280.4 211.1)"/><ellipse cx="256.8" cy="188.8" rx="11" ry="23" transform="rotate(-20.7 256.8 188.8)"/><ellipse cx="281.8" cy="188.8" rx="11" ry="23" transform="rotate(27.3 281.8 188.8)"/><ellipse cx="258.0" cy="166.5" rx="11" ry="23" transform="rotate(-21.1 258.0 166.5)"/><ellipse cx="283.0" cy="166.5" rx="11" ry="23" transform="rotate(26.9 283.0 166.5)"/><ellipse cx="259.0" cy="144.2" rx="11" ry="23" transform="rotate(-21.6 259.0 144.2)"/><ellipse cx="284.0" cy="144.2" rx="11" ry="23" transform="rotate(26.4 284.0 144.2)"/><ellipse cx="272.4" cy="123.8" rx="9" ry="22" transform="rotate(2.0 272.4 123.8)"/></g>
        </motion.g>
      </g>
    </svg>
  )
}
