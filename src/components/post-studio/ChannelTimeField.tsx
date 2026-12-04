'use client'

import { Clock, X } from 'lucide-react'
import { useI18n } from '@/components/I18nProvider'
import { partsInZone, zonedToIso, zoneShort } from '@/lib/timezone'

const box = 'h-9 rounded-lg border border-[var(--color-border)] bg-[var(--color-page)] px-2 text-xs text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)] disabled:opacity-60 [color-scheme:dark]'

/** Optional per-channel time. Empty means the channel uses the shared schedule. */
export function ChannelTimeField({ value, onChange, timezone, disabled }: {
  value?: string | null
  onChange: (iso: string | null) => void
  timezone: string
  disabled?: boolean
}) {
  const { t } = useI18n()
  /** Shown straight from the saved value: no local copy, so the field always matches the post. */
  const shown = value ? partsInZone(value, timezone) : { date: '', time: '' }

  const commit = (d: string, tm: string) => {
    if (!d) { onChange(null); return }
    const iso = zonedToIso(d, tm || '09:00', timezone)
    if (iso) onChange(iso)
  }

  return (
    <div data-qa="channel-time" className="mb-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/40 p-2.5">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--color-text-secondary)]">
          <Clock className="h-3.5 w-3.5" />
          {t('Publish this channel at a different time')}
        </span>
        {value && !disabled && (
          <button type="button" onClick={() => commit('', '')} aria-label={t('Clear')} className="rounded-md p-0.5 text-[var(--color-text-muted)] hover:text-[var(--color-danger)]">
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      <div className="flex items-center gap-2">
        <input type="date" value={shown.date} disabled={disabled} onChange={(e) => commit(e.target.value, shown.time)} aria-label={t('Date')} className={`${box} min-w-0 flex-1`} data-qa="channel-time-date" />
        <input type="time" value={shown.time} disabled={disabled} onChange={(e) => commit(shown.date, e.target.value)} aria-label={t('Time')} className={`${box} w-24 shrink-0`} data-qa="channel-time-time" />
      </div>
      <p className="mt-1 text-[10.5px] text-[var(--color-text-muted)]">
        {value ? `${zoneShort(timezone)} · ${t('Only this channel uses this time')}` : t('Leave empty to use the shared schedule time')}
      </p>
    </div>
  )
}
