'use client'

import { Calendar, Check } from 'lucide-react'
import { PlatformTile } from '@/components/platform-icons'
import { useI18n } from '@/components/I18nProvider'

/** Pseudo-platform keys used by the calendar filter. */
export const HOLIDAY_FILTER_KEY = 'holiday'
export const NO_PLATFORM_FILTER_KEY = 'none'

const STORAGE_KEY = 'marketos:calendar:hidden-platforms'

/** Keys the user has switched off. Stored as hidden keys so a new platform shows up by default. */
export function loadHiddenPlatforms(): string[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((k) => typeof k === 'string') : []
  } catch {
    return []
  }
}

export function saveHiddenPlatforms(hidden: string[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(hidden))
  } catch {
    // storage unavailable — the filter still applies for this session
  }
}

export interface PlatformFilterOption {
  key: string
  label: string
  count: number
  color?: string
}

interface PlatformFilterProps {
  options: PlatformFilterOption[]
  hidden: string[]
  onChange: (hidden: string[]) => void
}

export function PlatformFilter({ options, hidden, onChange }: PlatformFilterProps) {
  const { t } = useI18n()

  const setHidden = (next: string[]) => {
    onChange(next)
    saveHiddenPlatforms(next)
  }

  const toggle = (key: string) => {
    setHidden(hidden.includes(key) ? hidden.filter((k) => k !== key) : [...hidden, key])
  }

  const allKeys = options.map((o) => o.key)
  const allShown = allKeys.every((k) => !hidden.includes(k))

  return (
    <div className="flex flex-col gap-1" role="group" aria-label={t('Platform filters')}>
      <div className="flex items-center justify-between pb-1 px-1 text-[11px] text-[var(--color-text-muted)]">
        <span className="font-semibold uppercase tracking-wider">{t('Platforms')}</span>
        <button
          type="button"
          onClick={() => setHidden(allShown ? allKeys : [])}
          className="text-[11px] font-medium text-[var(--color-primary)] hover:underline cursor-pointer"
        >
          {allShown ? t('Hide all') : t('Show all')}
        </button>
      </div>

      {options.length === 0 ? (
        <p className="px-2 py-1 text-[11px] text-[var(--color-text-muted)]">{t('No posts in this period')}</p>
      ) : (
        <div className="space-y-1">
          {options.map((option) => {
            const active = !hidden.includes(option.key)
            const isHoliday = option.key === HOLIDAY_FILTER_KEY
            return (
              <label
                key={option.key}
                className={`flex items-center gap-2.5 px-2 py-1.5 rounded-[var(--radius-md)] text-xs transition-colors cursor-pointer select-none group ${
                  active
                    ? 'text-[var(--color-text-primary)] hover:bg-[var(--color-surface-hover)]/70'
                    : 'text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)]/40 opacity-70'
                }`}
              >
                <div
                  role="checkbox"
                  aria-checked={active}
                  tabIndex={0}
                  onClick={(e) => {
                    e.preventDefault()
                    toggle(option.key)
                  }}
                  onKeyDown={(e) => {
                    if (e.key === ' ' || e.key === 'Enter') {
                      e.preventDefault()
                      toggle(option.key)
                    }
                  }}
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border transition-all ${
                    active
                      ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white shadow-xs'
                      : 'border-[var(--color-border)] bg-[var(--color-surface)] group-hover:border-[var(--color-text-muted)]'
                  }`}
                >
                  {active && <Check className="h-3 w-3 stroke-[3]" />}
                </div>

                {isHoliday ? (
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] bg-[#f59e0b] text-white">
                    <Calendar className="h-2.5 w-2.5" />
                  </span>
                ) : option.key === NO_PLATFORM_FILTER_KEY ? (
                  <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--color-text-muted)]" aria-hidden />
                ) : (
                  <PlatformTile platform={option.key} className="h-4 w-4 rounded-[4px] text-[8px]" />
                )}

                <span className="min-w-0 flex-1 truncate font-medium">{option.label}</span>

                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums ${
                    active
                      ? option.count > 0
                        ? 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)]'
                        : 'bg-transparent text-[var(--color-text-muted)]/60'
                      : 'bg-transparent text-[var(--color-text-muted)]/50'
                  }`}
                >
                  {option.count}
                </span>
              </label>
            )
          })}
        </div>
      )}
    </div>
  )
}
