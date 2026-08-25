'use client'

import { Check, Save, Send, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { formatApprovalTimestamp, type ContentStatus } from '@/lib/content/workflow'
import { useI18n } from '@/components/I18nProvider'


interface StudioActionBarProps {
  saveStatus: 'idle' | 'saving' | 'saved' | 'error'
  busy: boolean
  canManage: boolean
  canSubmit: boolean
  submitting: boolean
  canApprove: boolean
  approving: boolean
  status: ContentStatus
  approverName: string | null
  approvedAt: string | null
  onSaveDraft: () => void
  onSubmitForReview: () => void
  onApprove: () => void
  onDelete: () => void
}

export function StudioActionBar({
  saveStatus,
  busy,
  canManage,
  canSubmit,
  submitting,
  canApprove,
  approving,
  status,
  approverName,
  approvedAt,
  onSaveDraft,
  onSubmitForReview,
  onApprove,
  onDelete,
}: StudioActionBarProps) {
  const { t } = useI18n()
  if (status === 'approved') {
    return (
      <div
        data-qa="action-bar"
        className="flex shrink-0 flex-wrap items-center gap-2 border-t border-[var(--color-border)] bg-[var(--color-surface)] px-5 py-2"
      >
        {canManage && (
          <button
            onClick={onDelete}
            disabled={busy}
            className="mr-auto inline-flex h-8 items-center gap-2 rounded-[10px] px-2.5 text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-danger)]/10 hover:text-[var(--color-danger)] disabled:opacity-50 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {t('Delete Draft')}
          </button>
        )}

        <div data-qa="approved-state" className="ml-auto flex flex-col items-end gap-0.5">
          <span className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--color-success)]">
            <Check className="h-4 w-4" strokeWidth={2.5} />
            {t('Approved')}
          </span>
          <span className="text-[11px] text-[var(--color-text-muted)]">
            {approverName ?? t('A team member')} {t('has approved this content')}
            {approvedAt ? ` · ${formatApprovalTimestamp(approvedAt)}` : ''}
          </span>
        </div>
      </div>
    )
  }

  if (!canManage && !canApprove) {
    return (
      <div
        data-qa="action-bar"
        className="shrink-0 border-t border-[var(--color-border)] bg-[var(--color-surface)] px-5 py-2 text-center text-xs text-[var(--color-text-muted)]"
      >
        {t('Read-only view — you can&apos;t edit this post.')}
      </div>
    )
  }

  const saveLabel =
    saveStatus === 'saving'
      ? 'Saving…'
      : saveStatus === 'error'
        ? 'Save failed'
        : saveStatus === 'saved'
          ? 'Saved'
          : null

  return (
    <div
      data-qa="action-bar"
      className="flex shrink-0 flex-wrap items-center gap-2 border-t border-[var(--color-border)] bg-[var(--color-surface)] px-5 py-2"
    >
      {canManage && (
        <button
          onClick={onDelete}
          disabled={busy}
          className="mr-auto inline-flex h-8 items-center gap-2 rounded-[10px] px-2.5 text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-danger)]/10 hover:text-[var(--color-danger)] disabled:opacity-50 cursor-pointer"
        >
          <Trash2 className="h-3.5 w-3.5" />
          {t('Delete Draft')}
        </button>
      )}

      {canManage && saveLabel && (
        <span
          className={`mr-1 text-xs ${
            saveStatus === 'error' ? 'text-[var(--color-danger)]' : 'text-[var(--color-text-muted)]'
          }`}
          aria-live="polite"
        >
          {saveLabel}
        </span>
      )}

      {canManage && (
        <>
          <Button variant="secondary" size="sm" onClick={onSaveDraft} loading={busy}>
            <Save className="h-3.5 w-3.5" />
            {t('Save Draft')}
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={onSubmitForReview}
            loading={submitting}
            disabled={!canSubmit}
          >
            <Send className="h-3.5 w-3.5" />
            {t('Submit for Review')}
          </Button>
        </>
      )}

      {canApprove && (
        <Button variant="success" size="sm" onClick={onApprove} loading={approving}>
          <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
          {t('Approve')}
        </Button>
      )}
    </div>
  )
}
