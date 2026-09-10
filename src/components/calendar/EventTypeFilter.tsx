'use client'

import { Check } from 'lucide-react'
import {
  CALENDAR_EVENT_TYPES,
  DEFAULT_VISIBLE_TYPES,
  EVENT_TYPE_CONFIG,
  type CalendarEventType,
} from '@/lib/calendar/types'
import { useI18n } from '@/components/I18nProvider'

const STORAGE_KEY = 'marketos:calendar:visible-types'

export function loadSavedVisibleTypes(): CalendarEventType[] {
  if (typeof window === 'undefined') return DEFAULT_VISIBLE_TYPES
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_VISIBLE_TYPES
    const parsed = JSON.parse(raw) as CalendarEventType[]
    if (!Array.isArray(parsed)) return DEFAULT_VISIBLE_TYPES
    const valid = parsed.filter((t) => CALENDAR_EVENT_TYPES.includes(t))
    return valid.length > 0 ? valid : DEFAULT_VISIBLE_TYPES
  } catch {
    return DEFAULT_VISIBLE_TYPES
  }
}

interface EventTypeFilterProps {
  value: CalendarEventType[]
  onChange: (types: CalendarEventType[]) => void
  /** Event counts in the currently displayed period (dynamic legend counts). */
  counts?: Partial<Record<CalendarEventType, number>>
}

export function EventTypeFilter({ value, onChange, counts = {} }: EventTypeFilterProps) {
  const { t } = useI18n()

  const toggle = (type: CalendarEventType) => {
    const next = value.includes(type)
      ? value.filter((t) => t !== type)
      : [...value, type]
    onChange(next)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // storage unavailable — filter still applies for this session
    }
  }

  const selectAll = () => {
    onChange([...CALENDAR_EVENT_TYPES])
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(CALENDAR_EVENT_TYPES))
    } catch {
      // storage unavailable
    }
  }

  const deselectAll = () => {
    onChange([])
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([]))
    } catch {
      // storage unavailable
    }
  }

  const allSelected = value.length === CALENDAR_EVENT_TYPES.length

  return (
    <div className="flex flex-col gap-1" role="group" aria-label={t('Event type filters')}>
      <div className="flex items-center justify-between pb-1 px-1 text-[11px] text-[var(--color-text-muted)]">
        <span className="font-semibold uppercase tracking-wider">{t('Filter by')}</span>
        <button
          type="button"
          onClick={allSelected ? deselectAll : selectAll}
          className="text-[11px] font-medium text-[var(--color-primary)] hover:underline cursor-pointer"
        >
          {allSelected ? t('Clear all') : t('Select all')}
        </button>
      </div>

      <div className="space-y-1">
        {CALENDAR_EVENT_TYPES.map((type) => {
          const config = EVENT_TYPE_CONFIG[type]
          const active = value.includes(type)
          const count = counts[type] ?? 0

          return (
            <label
              key={type}
              className={`flex items-center gap-2.5 px-2 py-1.5 rounded-[var(--radius-md)] text-xs transition-colors cursor-pointer select-none group ${
                active
                  ? 'text-[var(--color-text-primary)] hover:bg-[var(--color-surface-hover)]/70'
                  : 'text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)]/40 opacity-70'
              }`}
            >
              {/* Checkbox */}
              <div
                role="checkbox"
                aria-checked={active}
                tabIndex={0}
                onClick={(e) => {
                  e.preventDefault()
                  toggle(type)
                }}
                onKeyDown={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    e.preventDefault()
                    toggle(type)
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

              {/* Colored Dot */}
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: config.color }}
                aria-hidden
              />

              {/* Label */}
              <span className="min-w-0 flex-1 truncate font-medium">
                {t(config.label)}
              </span>

              {/* Count badge */}
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums ${
                  active
                    ? count > 0
                      ? 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)]'
                      : 'bg-transparent text-[var(--color-text-muted)]/60'
                    : 'bg-transparent text-[var(--color-text-muted)]/50'
                }`}
              >
                {count}
              </span>
            </label>
          )
        })}
      </div>
    </div>
  )
}
