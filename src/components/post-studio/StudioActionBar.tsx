'use client'

import { Save, CalendarClock, Send, Trash2, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/Button'

interface StudioActionBarProps {
  saveStatus: 'idle' | 'saving' | 'saved' | 'error'
  busy: boolean
  canManage: boolean
  canPublish: boolean
  publishingNow: boolean
  publishHint?: string | null
  publishHintHref?: string
  onSaveDraft: () => void
  onSchedule: () => void
  onPublishNow: () => void
  onDelete: () => void
}

export function StudioActionBar({
  saveStatus,
  busy,
  canManage,
  canPublish,
  publishingNow,
  publishHint,
  publishHintHref,
  onSaveDraft,
  onSchedule,
  onPublishNow,
  onDelete,
}: StudioActionBarProps) {
  if (!canManage) {
    return (
      <div className="shrink-0 border-t border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2.5 text-center text-xs text-[var(--color-text-muted)] sm:px-6 lg:px-8">
        Read-only view — you can&apos;t edit or publish this post.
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

      {publishHint && (
        <a
          href={publishHintHref || '#'}
          className="inline-flex items-center gap-1 text-xs text-[var(--color-warning)] hover:underline"
        >
          {publishHint}
          <ExternalLink className="h-3 w-3" />
        </a>
      )}

      <Button variant="secondary" onClick={onSaveDraft} loading={busy}>
        <Save className="h-4 w-4" />
        Save Draft
      </Button>

      <Button variant="secondary" onClick={onSchedule} loading={busy}>
        <CalendarClock className="h-4 w-4" />
        Schedule
      </Button>

      <Button variant="primary" onClick={onPublishNow} loading={publishingNow} disabled={!canPublish}>
        <Send className="h-4 w-4" />
        Publish Now
      </Button>

      {saveStatus === 'saved' && (
        <span className="text-xs text-[var(--color-success)] sr-only" aria-live="polite">
          Saved
        </span>
      )}
    </div>
  )
}
