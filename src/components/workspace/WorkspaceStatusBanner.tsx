'use client'

import { ShieldAlert, Archive } from 'lucide-react'
import { useI18n } from '@/components/I18nProvider'

/**
 * Shown at the top of every workspace page when the platform has suspended
 * the workspace (frozen: no edits, scheduling or publishing) or the owner
 * archived it (read-only).
 */
export function WorkspaceStatusBanner({ status }: { status: 'active' | 'paused' | 'archived' | 'suspended' }) {
  const { t } = useI18n()
  if (status === 'active' || status === 'paused') return null

  const suspended = status === 'suspended'
  return (
    <div
      role="alert"
      className={`flex items-center gap-2.5 border-b px-4 py-2.5 text-xs font-medium sm:text-sm ${
        suspended
          ? 'border-[var(--color-danger)]/30 bg-[var(--color-danger)]/10 text-[var(--color-danger)]'
          : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)]'
      }`}
    >
      {suspended ? <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" /> : <Archive className="h-4 w-4 shrink-0" aria-hidden="true" />}
      <span>
        {suspended
          ? t('This workspace has been suspended by the platform. Editing, scheduling and publishing are frozen. Contact support to resolve this.')
          : t('This workspace is archived and read-only. Restore it from your workspace list to make changes.')}
      </span>
    </div>
  )
}
