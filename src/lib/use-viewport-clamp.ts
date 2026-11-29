'use client'

import { useLayoutEffect, type RefObject } from 'react'

/** Shifts an absolutely positioned popover horizontally so it stays inside the viewport (any dir, any width). */
export function useViewportClamp(ref: RefObject<HTMLElement | null>, open: boolean, margin = 8) {
  useLayoutEffect(() => {
    const el = ref.current
    if (!open || !el) return
    const apply = () => {
      el.style.transform = ''
      const r = el.getBoundingClientRect()
      const vw = document.documentElement.clientWidth
      let dx = 0
      if (r.right > vw - margin) dx = vw - margin - r.right
      if (r.left + dx < margin) dx = margin - r.left
      if (dx) el.style.transform = `translateX(${Math.round(dx)}px)`
    }
    apply()
    window.addEventListener('resize', apply)
    return () => window.removeEventListener('resize', apply)
  }, [ref, open, margin])
}
