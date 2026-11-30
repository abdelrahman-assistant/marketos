'use client'

import { CONTENT_STATUS_LABELS, type ContentStatus } from '@/lib/content/workflow'
import { useI18n } from '@/components/I18nProvider'

const statusColors: Record<ContentStatus, string> = {
  draft: 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] border-[var(--color-border)]',
  in_review: 'bg-[var(--color-info)]/10 text-[var(--color-info)] border-[var(--color-info)]/20',
  changes_requested: 'bg-[var(--color-danger)]/10 text-[var(--color-danger)] border-[var(--color-danger)]/20',
  approved: 'bg-[var(--color-success)]/10 text-[var(--color-success)] border-[var(--color-success)]/20',
  ready: 'bg-[var(--color-primary)]/10 text-[var(--color-primary)] border-[var(--color-primary)]/20',
  scheduled: 'bg-[var(--color-warning)]/10 text-[var(--color-warning)] border-[var(--color-warning)]/20',
  published: 'bg-[var(--color-success)]/10 text-[var(--color-success)] border-[var(--color-success)]/20',
  failed: 'bg-[var(--color-danger)]/10 text-[var(--color-danger)] border-[var(--color-danger)]/20',
}

interface ContentStatusBadgeProps {
  status: string
  className?: string
}

export function ContentStatusBadge({ status, className = '' }: ContentStatusBadgeProps) {
  const { t } = useI18n()
  const key = status in CONTENT_STATUS_LABELS ? (status as ContentStatus) : 'draft'
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${statusColors[key]} ${className}`}
    >
      {t(CONTENT_STATUS_LABELS[key])}
    </span>
  )
}
