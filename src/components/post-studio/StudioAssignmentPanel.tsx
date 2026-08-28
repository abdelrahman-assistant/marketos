'use client'

import { ChevronDown, User, UserCheck } from 'lucide-react'
import { PlannedDateField } from './PlannedDateField'
import type { MemberWithProfile } from '@/lib/actions/members'
import { useI18n } from '@/components/I18nProvider'


interface StudioAssignmentPanelProps {
  assignedTo: string | null
  onAssignedToChange: (userId: string | null) => void
  reviewerId: string | null
  onReviewerChange: (userId: string | null) => void
  plannedAt?: string | null
  onPlannedAtChange?: (iso: string | null) => void
  members: MemberWithProfile[]
  canEdit: boolean
  disabled: boolean
}

const selectClass =
  'mt-1.5 h-[38px] w-full appearance-none rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface)] pl-9 pr-8 text-[13px] text-[var(--color-text-primary)] focus:border-[var(--color-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)] disabled:opacity-60 cursor-pointer'

export function StudioAssignmentPanel({
  assignedTo,
  onAssignedToChange,
  reviewerId,
  onReviewerChange,
  plannedAt,
  onPlannedAtChange,
  members,
  canEdit,
  disabled,
}: StudioAssignmentPanelProps) {
  const { t } = useI18n()
  const options = members.filter((m) => m.user_id)

  return (
    <div className="grid grid-cols-3 gap-2.5 xl:flex xl:flex-col xl:gap-3.5">
      <div>
        <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--color-text-muted)]">
          <User className="h-3.5 w-3.5" />
          {t('Assignee')}
        </label>
        <div className="relative">
          <User className="pointer-events-none absolute bottom-2.5 left-3 h-3.5 w-3.5 text-[var(--color-text-muted)]" />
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
                {m.display_name || m.email}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute bottom-3 right-3 h-3.5 w-3.5 text-[var(--color-text-muted)]" />
        </div>
      </div>

      <div>
        <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--color-text-muted)]">
          <UserCheck className="h-3.5 w-3.5" />
          {t('Reviewer')}
        </label>
        <div className="relative">
          <UserCheck className="pointer-events-none absolute bottom-2.5 left-3 h-3.5 w-3.5 text-[var(--color-text-muted)]" />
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
                {m.display_name || m.email}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute bottom-3 right-3 h-3.5 w-3.5 text-[var(--color-text-muted)]" />
        </div>
      </div>

      {plannedAt !== undefined && onPlannedAtChange && (
        <PlannedDateField value={plannedAt} onChange={onPlannedAtChange} disabled={disabled || !canEdit} />
      )}
    </div>
  )
}