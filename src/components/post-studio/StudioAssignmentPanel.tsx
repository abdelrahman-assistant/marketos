'use client'

import { ChevronDown, User, UserCheck, Globe2 } from 'lucide-react'
import { PlannedDateField } from './PlannedDateField'
import type { MemberWithProfile } from '@/lib/actions/members'
import { useI18n } from '@/components/I18nProvider'
import { COMMON_ZONES } from '@/lib/timezone'

interface StudioAssignmentPanelProps {
  assignedTo: string | null
  onAssignedToChange: (userId: string | null) => void
  reviewerId: string | null
  onReviewerChange: (userId: string | null) => void
  plannedAt?: string | null
  proposedDate?: boolean
  timezone?: string
  onTimezoneChange?: (tz: string) => void
  onPlannedAtChange?: (iso: string | null) => void
  members: MemberWithProfile[]
  canEdit: boolean
  disabled: boolean
}

const selectClass =
  'h-10 w-full appearance-none rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface)] pl-9 pr-8 text-xs text-[var(--color-text-primary)] focus:border-[var(--color-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)] disabled:opacity-60 cursor-pointer transition-colors hover:border-[var(--color-border)]/80'

export function StudioAssignmentPanel({
  assignedTo,
  onAssignedToChange,
  reviewerId,
  onReviewerChange,
  plannedAt,
  proposedDate,
  timezone,
  onTimezoneChange,
  onPlannedAtChange,
  members,
  canEdit,
  disabled,
}: StudioAssignmentPanelProps) {
  const { t } = useI18n()
  const options = members.filter((m) => m.user_id)

  return (
    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
      {/* Assignee */}
      <div>
        <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--color-text-muted)]">
          <User className="h-3.5 w-3.5" />
          {t('Assignee')}
        </label>
        <div className="relative mt-1.5">
          <User className="pointer-events-none absolute bottom-3 left-3 h-3.5 w-3.5 text-[var(--color-text-muted)]" />
          <select
            value={assignedTo ?? ''}
            onChange={(e) => onAssignedToChange(e.target.value || null)}
            disabled={disabled || !canEdit}
            className={selectClass}
            aria-label={t('Assignee')}
          >
            <option value="">{t('Unassigned')}</option>
            {options.map((m) => (
              <option key={m.user_id ?? ''} value={m.user_id ?? ''}>
                {m.display_name || m.email} ({m.role})
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute bottom-3.5 right-3 h-3.5 w-3.5 text-[var(--color-text-muted)]" />
        </div>
      </div>

      {/* Reviewer */}
      <div>
        <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--color-text-muted)]">
          <UserCheck className="h-3.5 w-3.5" />
          {t('Reviewer')}
        </label>
        <div className="relative mt-1.5">
          <UserCheck className="pointer-events-none absolute bottom-3 left-3 h-3.5 w-3.5 text-[var(--color-text-muted)]" />
          <select
            value={reviewerId ?? ''}
            onChange={(e) => onReviewerChange(e.target.value || null)}
            disabled={disabled || !canEdit}
            className={selectClass}
            aria-label={t('Reviewer')}
          >
            <option value="">{t('No reviewer')}</option>
            {options.map((m) => (
              <option key={m.user_id ?? ''} value={m.user_id ?? ''}>
                {m.display_name || m.email} ({m.role})
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute bottom-3.5 right-3 h-3.5 w-3.5 text-[var(--color-text-muted)]" />
        </div>
      </div>

      {/* Timezone the schedule times are read in */}
      {timezone && onTimezoneChange && (
        <div>
          <label htmlFor="studio-timezone" className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--color-text-muted)]">
            <Globe2 className="h-3.5 w-3.5" />
            {t('Timezone')}
          </label>
          <div className="relative mt-1.5">
            <select id="studio-timezone" data-qa="timezone-select" value={timezone} onChange={(e) => onTimezoneChange(e.target.value)} disabled={disabled || !canEdit}
              className="h-10 w-full cursor-pointer appearance-none rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 pe-8 text-xs text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)] disabled:opacity-60">
              {(COMMON_ZONES.some(([z]) => z === timezone) ? COMMON_ZONES : [...COMMON_ZONES, [timezone, timezone] as [string, string]]).map(([z, label]) => (
                <option key={z} value={z}>{z === timezone ? `${label} · ${z}` : z}</option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute bottom-3.5 right-3 h-3.5 w-3.5 text-[var(--color-text-muted)]" />
          </div>
        </div>
      )}

      {/* Planned Date */}
      {plannedAt !== undefined && onPlannedAtChange && (
        <PlannedDateField
          value={plannedAt}
          timezone={timezone}
          onChange={onPlannedAtChange}
          disabled={disabled || !canEdit}
          proposed={proposedDate}
        />
      )}
    </div>
  )
}
