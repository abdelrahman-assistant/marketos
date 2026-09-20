'use client'

import { motion, useReducedMotion } from 'framer-motion'
import type { ReactNode } from 'react'

const DURATION = 0.45
const VIEWPORT = { once: true, amount: 0.15 } as const

interface AnimateProps {
  children: ReactNode
  className?: string
  /** Delay in milliseconds before the animation starts. */
  delay?: number
}

function Static({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={className}>{children}</div>
}

/** Fade in + slide up on scroll into view. */
export function FadeUp({
  children,
  className = '',
  delay = 0,
  y = 24,
  scale = 1,
}: AnimateProps & { y?: number; scale?: number }) {
  const reduce = useReducedMotion()
  if (reduce) return <Static className={className}>{children}</Static>
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y, scale }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={VIEWPORT}
      transition={{ duration: DURATION, delay: delay / 1000, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  )
}

/** Fade in only on scroll into view. */
export function FadeIn({ children, className = '', delay = 0 }: AnimateProps) {
  const reduce = useReducedMotion()
  if (reduce) return <Static className={className}>{children}</Static>
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={VIEWPORT}
      transition={{ duration: DURATION, delay: delay / 1000, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  )
}

/** Slide in from the left or right on scroll into view. */
export function SlideIn({
  children,
  className = '',
  delay = 0,
  direction = 'right',
  distance = 30,
}: AnimateProps & { direction?: 'left' | 'right'; distance?: number }) {
  const reduce = useReducedMotion()
  if (reduce) return <Static className={className}>{children}</Static>
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, x: direction === 'left' ? -distance : distance }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={VIEWPORT}
      transition={{ duration: DURATION, delay: delay / 1000, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  )
}
