import type { Transition } from 'motion/react'

/** One set of motion values for the whole app, so screens move alike. */
export const motionTokens = {
  duration: { fast: 0.16, normal: 0.28, slow: 0.5, scene: 0.9 },
  easing: {
    smooth: [0.22, 1, 0.36, 1] as const,
    exit: [0.4, 0, 1, 1] as const,
  },
  distance: { sm: 8, md: 16, lg: 28, xl: 48, slide: 64 },
  scale: { press: 0.96, pop: 1.02, subtle: 0.98 },
  stagger: 0.06,
}

export const springs = {
  snappy: { type: 'spring', stiffness: 520, damping: 32, mass: 0.7 } satisfies Transition,
  gentle: { type: 'spring', stiffness: 260, damping: 28 } satisfies Transition,
  bouncy: { type: 'spring', stiffness: 380, damping: 18 } satisfies Transition,
}

/** Children of a list come in one after another. */
export const staggerList = {
  hidden: {},
  visible: { transition: { staggerChildren: motionTokens.stagger, delayChildren: 0.05 } },
}

export const riseItem = {
  hidden: { opacity: 0, y: motionTokens.distance.md },
  visible: { opacity: 1, y: 0, transition: springs.gentle },
}
