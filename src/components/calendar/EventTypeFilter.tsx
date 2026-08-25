'use client'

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

  return (
    <div className="flex flex-wrap items-center gap-1.5 lg:flex-col lg:items-stretch" role="group" aria-label={t('Event type filters')}>
      {CALENDAR_EVENT_TYPES.map((type) => {
        const config = EVENT_TYPE_CONFIG[type]
        const active = value.includes(type)
        const Icon = config.icon
        const count = counts[type] ?? 0
        return (
          <button
            key={type}
            type="button"
            onClick={() => toggle(type)}
            aria-pressed={active}
            title={
              count === 0
                ? t(`No ${t(config.label)} events in the current period`)
                : t(`${count} ${t(config.label)} event${count === 1 ? '' : 's'} in the current period`)
            }
            className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-all cursor-pointer lg:w-full lg:justify-start ${
              active
                ? 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-primary)] shadow-[var(--shadow-sm)]'
                : 'border-[var(--color-border)]/60 bg-transparent text-[var(--color-text-muted)] opacity-60 hover:opacity-100'
            }`}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: active ? config.color : undefined }} />
            {t(config.shortLabel)}
            <span
              className={`ml-auto shrink-0 rounded-full px-1.5 py-px text-[10px] font-semibold tabular-nums ${
                active
                  ? count > 0
                    ? 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
                    : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)]'
                  : 'bg-[var(--color-surface-secondary)]/60 text-[var(--color-text-muted)]'
              }`}
            >
              {active ? count : '—'}
            </span>
          </button>
        )
      })}
    </div>
  )
}
