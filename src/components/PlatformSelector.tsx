'use client'

import { useState, useRef, useEffect } from 'react'

const platforms = [
  { value: 'instagram', label: 'Instagram', color: '#E4405F' },
  { value: 'facebook', label: 'Facebook', color: '#1877F2' },
  { value: 'linkedin', label: 'LinkedIn', color: '#0A66C2' },
  { value: 'tiktok', label: 'TikTok', color: '#000000' },
  { value: 'x', label: 'X', color: '#000000' },
  { value: 'threads', label: 'Threads', color: '#000000' },
]

interface PlatformSelectorProps {
  value: string
  onChange: (value: string) => void
  disabled?: boolean
}

export function PlatformSelector({ value, onChange, disabled }: PlatformSelectorProps) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const selected = platforms.find((p) => p.value === value) || platforms[0]

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => !disabled && setOpen(!open)}
        className={`flex w-full items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-sm text-left text-[var(--color-text-primary)] transition-colors ${
          disabled ? 'cursor-default opacity-60' : 'cursor-pointer hover:bg-[var(--color-surface-hover)]'
        }`}
      >
        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: selected.color }} />
        {selected.label}
      </button>

      {open && (
        <div className="absolute z-20 mt-1 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] py-1 shadow-[var(--shadow-md)]">
          {platforms.map((p) => (
            <button
              key={p.value}
              type="button"
              onClick={() => {
                onChange(p.value)
                setOpen(false)
              }}
              className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-left text-[var(--color-text-primary)] hover:bg-[var(--color-surface-secondary)] cursor-pointer transition-colors"
            >
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: p.color }} />
              {p.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export function getPlatformLabel(value: string): string {
  return platforms.find((p) => p.value === value)?.label || value
}

export function getPlatformColor(value: string): string {
  return platforms.find((p) => p.value === value)?.color || '#8C867D'
}
