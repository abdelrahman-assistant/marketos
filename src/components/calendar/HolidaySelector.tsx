'use client'

import { useEffect, useRef, useState } from 'react'
import { Calendar, Check, ChevronDown, X } from 'lucide-react'
import { getHolidayCountries, getHolidayCountry } from '@/lib/calendar/holidays'
import { useI18n } from '@/components/I18nProvider'


const STORAGE_KEY = 'marketos:calendar:holiday-country'

export function loadHolidayCountry(): string | null {
  if (typeof window === 'undefined') return null
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

interface HolidaySelectorProps {
  country: string | null
  onChange: (country: string | null) => void
}

export function HolidaySelector({ country, onChange }: HolidaySelectorProps) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const countries = getHolidayCountries()
  const selected = country ? getHolidayCountry(country) : null

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const pick = (code: string) => {
    const next = country === code ? null : code
    onChange(next)
    try {
      if (next) localStorage.setItem(STORAGE_KEY, next)
      else localStorage.removeItem(STORAGE_KEY)
    } catch {
      // storage unavailable — selection still applies for this session
    }
    setOpen(false)
  }

  return (
    <div className="relative" ref={ref}>
      {/* Div with role="button" because the selected state embeds a real
          clear <button> — nested buttons are invalid HTML. */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            setOpen((v) => !v)
          }
        }}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`flex h-9 w-full cursor-pointer items-center gap-2 rounded-[var(--radius-md)] border px-3 text-sm font-medium transition-all ${
          selected
            ? 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-primary)] shadow-[var(--shadow-sm)]'
            : 'border-[var(--color-border)]/60 bg-transparent text-[var(--color-text-muted)] hover:border-[var(--color-border)] hover:text-[var(--color-text-secondary)]'
        }`}
      >
        {selected ? (
          <>
            <span className="text-base leading-none">{selected.flag}</span>
            <span className="flex-1 truncate text-left">{selected.name}</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                pick(country!)
              }}
              aria-label={t('Disable holidays')}
              className="ml-0.5 rounded p-0.5 text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </>
        ) : (
          <>
            <Calendar className="h-4 w-4" />
            {t('Holidays')}
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
          </>
        )}
      </div>

      {open && (
        <div
          role="listbox"
          aria-label={t('Holiday country')}
          className="absolute end-0 max-w-[calc(100vw-1rem)] top-11 z-50 w-64 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-1.5 shadow-[var(--shadow-xl)] animate-in fade-in-0 zoom-in-95 duration-150"
        >
          <p className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
            {t('Public holidays')}
          </p>
          <div className="max-h-64 overflow-y-auto">
            {countries.map((c) => (
              <button
                key={c.code}
                type="button"
                role="option"
                aria-selected={country === c.code}
                onClick={() => pick(c.code)}
                className="flex w-full items-center gap-2.5 rounded-[var(--radius-sm)] px-2.5 py-2 text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-colors cursor-pointer"
              >
                <span className="text-base leading-none">{c.flag}</span>
                <span className="flex-1 text-left">{c.name}</span>
                {country === c.code && <Check className="h-4 w-4 text-[var(--color-primary)]" />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
