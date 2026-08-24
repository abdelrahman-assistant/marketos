'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'

interface StaggerProps {
  children: ReactNode
  className?: string
}

/**
 * Container that reveals its direct children with a stagger once it scrolls
 * into view. Uses IntersectionObserver + CSS transitions (nth-child delays)
 * for reliability across SSR and hydration.
 */
export function Stagger({ children, className = '' }: StaggerProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    if (typeof IntersectionObserver === 'undefined') {
      const frame = requestAnimationFrame(() => setShown(true))
      return () => cancelAnimationFrame(frame)
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setShown(true)
            observer.unobserve(entry.target)
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -8% 0px' },
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={ref} className={`stagger ${shown ? 'stagger-shown' : ''} ${className}`}>
      {children}
    </div>
  )
}

export function StaggerItem({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`stagger-item h-full ${className}`}>{children}</div>
}
