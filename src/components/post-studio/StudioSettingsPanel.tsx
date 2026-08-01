'use client'

import { CalendarClock, ChevronDown } from 'lucide-react'

const labelClass = 'block text-xs font-medium text-[var(--color-text-secondary)] mb-1.5'
const inputClass =
  'w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2.5 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent disabled:opacity-60'

interface StudioSettingsPanelProps {
  scheduledAt: string
  onScheduledAtChange: (value: string) => void
  disabled: boolean
}

export function StudioSettingsPanel({ scheduledAt, onScheduledAtChange, disabled }: StudioSettingsPanelProps) {
  return (
    <aside className="hidden w-56 shrink-0 overflow-y-auto border-r border-[var(--color-border)] bg-[var(--color-surface-secondary)]/40 scrollbar-thin md:block">
      <section className="border-b border-[var(--color-border)]">
        <button
          className="flex w-full items-center gap-2 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-secondary)] cursor-default"
          tabIndex={-1}
        >
          <span className="text-[var(--color-primary)]">
            <CalendarClock className="h-3.5 w-3.5" />
          </span>
          Schedule
          <ChevronDown className="ml-auto h-3.5 w-3.5 text-[var(--color-text-muted)] -rotate-90" />
        </button>
        <div className="px-4 pb-4 space-y-4">
          <div>
            <label className={labelClass}>Publish time</label>
            <input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => onScheduledAtChange(e.target.value)}
              disabled={disabled}
              className={inputClass}
            />
            {!scheduledAt && (
              <p className="mt-1.5 text-[11px] text-[var(--color-text-muted)]">
                Leave empty to publish manually.
              </p>
            )}
          </div>
        </div>
      </section>
    </aside>
  )
}
