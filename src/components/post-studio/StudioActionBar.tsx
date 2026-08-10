'use client'

import { Save, Send, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'

interface StudioActionBarProps {
  saveStatus: 'idle' | 'saving' | 'saved' | 'error'
  busy: boolean
  canManage: boolean
  canSubmit: boolean
  submitting: boolean
  onSaveDraft: () => void
  onSubmitForReview: () => void
  onDelete: () => void
}

export function StudioActionBar({
  saveStatus,
  busy,
  canManage,
  canSubmit,
  submitting,
  onSaveDraft,
  onSubmitForReview,
  onDelete,
}: StudioActionBarProps) {
  if (!canManage) {
    return (
      <div className="shrink-0 border-t border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2.5 text-center text-xs text-[var(--color-text-muted)] sm:px-6 lg:px-8">
        Read-only view — you can&apos;t edit this post.
      </div>
    )
  }

  return (
    <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 sm:px-6 lg:px-8">
      <button
        onClick={onDelete}
        disabled={busy}
        className="mr-auto inline-flex items-center gap-1.5 rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium text-[var(--color-text-muted)] hover:text-[var(--color-danger)] hover:bg-[var(--color-danger)]/5 disabled:opacity-50 cursor-pointer transition-colors"
      >
        <Trash2 className="h-4 w-4" />
        Delete
      </button>

      <Button variant="secondary" onClick={onSaveDraft} loading={busy}>
        <Save className="h-4 w-4" />
        Save Draft
      </Button>

      <Button variant="primary" onClick={onSubmitForReview} loading={submitting} disabled={!canSubmit}>
        <Send className="h-4 w-4" />
        Submit for Review
      </Button>

      {saveStatus === 'saved' && (
        <span className="text-xs text-[var(--color-success)] sr-only" aria-live="polite">
          Saved
        </span>
      )}
    </div>
  )
}
