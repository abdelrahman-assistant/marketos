'use client'

import { useState } from 'react'
import { Check, MessageSquare, Save, Send, Trash2, X, AlertCircle } from 'lucide-react'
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
  onRequestChanges?: (notes: string) => Promise<void>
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
  onRequestChanges,
  onDelete,
}: StudioActionBarProps) {
  const { t } = useI18n()
  const [showRequestModal, setShowRequestModal] = useState(false)
  const [requestNotes, setRequestNotes] = useState('')
  const [requestingChanges, setRequestingChanges] = useState(false)

  const handleSendChanges = async () => {
    if (!requestNotes.trim() || !onRequestChanges) return
    setRequestingChanges(true)
    try {
      await onRequestChanges(requestNotes.trim())
      setShowRequestModal(false)
      setRequestNotes('')
    } finally {
      setRequestingChanges(false)
    }
  }

  // Published posts are view-only
  if (status === 'published') {
    return (
      <footer
        data-qa="action-bar"
        className="sticky bottom-0 z-20 flex shrink-0 items-center justify-between gap-3 border-t border-[var(--color-border)] bg-[var(--color-surface)]/95 px-4 py-2.5 text-xs text-[var(--color-text-muted)] backdrop-blur-md"
      >
        <span className="flex items-center gap-1.5">
          <Check className="h-3.5 w-3.5 text-emerald-500" />
          {t('This post is published and cannot be edited.')}
        </span>
        {canManage && (
          <button
            type="button"
            onClick={onDelete}
            disabled={busy}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-red-500/10 hover:text-red-500 disabled:opacity-50 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{t('Delete')}</span>
          </button>
        )}
      </footer>
    )
  }

  // Approved State Bar
  if (status === 'approved') {
    return (
      <footer
        data-qa="action-bar"
        className="sticky bottom-0 z-20 flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border)] bg-[var(--color-surface)]/95 px-4 py-2.5 backdrop-blur-md transition-colors lg:px-8"
      >
        {canManage && (
          <button
            type="button"
            onClick={onDelete}
            disabled={busy}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-red-500/10 hover:text-red-500 disabled:opacity-50 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{t('Delete Draft')}</span>
          </button>
        )}

        <div data-qa="approved-state" className="ml-auto flex items-center gap-3">
          <div className="flex flex-col items-end">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              <Check className="h-4 w-4" strokeWidth={2.5} />
              {t('Approved')}
            </span>
            <span className="text-[11px] text-[var(--color-text-muted)]">
              {approverName ?? t('Team member')}
              {approvedAt ? ` · ${formatApprovalTimestamp(approvedAt)}` : ''}
            </span>
          </div>

          <Button variant="secondary" size="sm" onClick={onSaveDraft} loading={busy}>
            <Save className="h-3.5 w-3.5" />
            <span>{t('Save Changes')}</span>
          </Button>
        </div>
      </footer>
    )
  }

  // Read-only Bar
  if (!canManage && !canApprove) {
    return (
      <footer
        data-qa="action-bar"
        className="sticky bottom-0 z-20 flex shrink-0 items-center justify-between border-t border-[var(--color-border)] bg-[var(--color-surface)]/95 px-6 py-2.5 text-xs text-[var(--color-text-muted)] backdrop-blur-md"
      >
        <span className="flex items-center gap-1.5">
          <AlertCircle className="h-3.5 w-3.5 text-amber-500" />
          {t('Read-only view — you do not have permission to edit this post.')}
        </span>
      </footer>
    )
  }

  const saveLabel =
    saveStatus === 'saving'
      ? t('Saving…')
      : saveStatus === 'error'
        ? t('Save failed')
        : saveStatus === 'saved'
          ? t('Saved')
          : null

  return (
    <>
      <footer
        data-qa="action-bar"
        className="sticky bottom-0 z-20 flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border)] bg-[var(--color-surface)]/95 px-4 py-2.5 backdrop-blur-md transition-colors lg:px-8"
      >
        {/* Left: Delete Draft & Discard */}
        <div className="flex items-center gap-2">
          {canManage && (
            <button
              type="button"
              onClick={onDelete}
              disabled={busy}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-red-500/10 hover:text-red-500 disabled:opacity-50 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t('Discard')}</span>
            </button>
          )}

          {/* Keyboard shortcut tip */}
          <span className="hidden text-[11px] text-[var(--color-text-muted)] lg:inline">
            <kbd className="rounded border border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-1 py-0.5 text-[10px] font-mono">
              Ctrl+S
            </kbd>{' '}
            {t('to quick save')}
          </span>
        </div>

        {/* Center/Right: Save status & Actions */}
        <div className="flex items-center gap-2.5">
          {saveLabel && (
            <span
              className={`text-xs mr-1 ${
                saveStatus === 'error'
                  ? 'text-red-500 font-medium'
                  : 'text-[var(--color-text-muted)]'
              }`}
              aria-live="polite"
            >
              {saveLabel}
            </span>
          )}

          {canManage && (
            <Button
              variant="secondary"
              size="sm"
              onClick={onSaveDraft}
              loading={busy}
              className="h-9 px-3.5 text-xs font-medium"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{t('Save Draft')}</span>
            </Button>
          )}

          {/* If In Review & Reviewer: Request Changes & Approve buttons */}
          {canApprove && (
            <>
              {onRequestChanges && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowRequestModal(true)}
                  className="h-9 px-3 text-xs text-amber-600 dark:text-amber-400 hover:bg-amber-500/10"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  <span>{t('Request Changes')}</span>
                </Button>
              )}

              <Button
                variant="success"
                size="sm"
                onClick={onApprove}
                loading={approving}
                className="h-9 px-4 text-xs font-semibold"
              >
                <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                <span>{t('Approve Post')}</span>
              </Button>
            </>
          )}

          {/* Submit for Review */}
          {canManage && canSubmit && (
            <Button
              variant="primary"
              size="sm"
              onClick={onSubmitForReview}
              loading={submitting}
              className="h-9 px-4 text-xs font-semibold shadow-xs"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{t('Submit for Review')}</span>
            </Button>
          )}
        </div>
      </footer>

      {/* Modal for Requesting Changes */}
      {showRequestModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-[var(--color-text-primary)]">
                {t('Request Changes')}
              </h3>
              <button
                type="button"
                onClick={() => setShowRequestModal(false)}
                className="rounded-lg p-1 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-[var(--color-text-secondary)] mb-3">
              {t('Explain what changes or improvements are needed before this post can be approved.')}
            </p>

            <textarea
              value={requestNotes}
              onChange={(e) => setRequestNotes(e.target.value)}
              placeholder={t('Add your review notes here…')}
              className="h-28 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-xs text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
            />

            <div className="mt-4 flex items-center justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowRequestModal(false)}
                disabled={requestingChanges}
              >
                {t('Cancel')}
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleSendChanges}
                loading={requestingChanges}
                disabled={!requestNotes.trim()}
                className="bg-amber-600 hover:bg-amber-700 text-white"
              >
                {t('Send Notes')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
