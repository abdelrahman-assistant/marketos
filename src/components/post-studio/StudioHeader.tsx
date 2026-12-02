'use client'

import { useState } from 'react'
import {
  ArrowLeft, Check, Copy, Eye, Loader2,
  PenLine, RefreshCw, SplitSquareVertical,
  Trash2, Send, MessageSquare, X,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import type { ContentStatus } from '@/lib/content/workflow'
import { useI18n } from '@/components/I18nProvider'

interface StudioHeaderProps {
  title: string
  onTitleChange: (value: string) => void
  status: ContentStatus
  saveStatus: 'idle' | 'saving' | 'saved' | 'error'
  viewMode: 'editor' | 'preview' | 'split'
  onViewModeChange: (mode: 'editor' | 'preview' | 'split') => void
  onBack: () => void
  onSaveDraft?: () => void
  onSubmitForReview?: () => void
  onPublish?: () => void
  publishing?: boolean
  publishLabel?: string
  canPublish?: boolean
  publishDisabledReason?: string | null
  onApprove?: () => void
  onRequestChanges?: (notes: string) => Promise<void>
  onDuplicate?: () => void
  onDelete?: () => void
  canManage: boolean
  canSubmit?: boolean
  canApprove?: boolean
  submitting?: boolean
  approving?: boolean
  busy?: boolean
  duplicating?: boolean
}

const STATUS_CONFIG: Record<ContentStatus, { label: string; bg: string; text: string; dot: string }> = {
  draft: {
    label: 'Draft',
    bg: 'bg-zinc-500/10 dark:bg-zinc-400/10',
    text: 'text-zinc-600 dark:text-zinc-400',
    dot: 'bg-zinc-400',
  },
  in_review: {
    label: 'In Review',
    bg: 'bg-blue-500/10',
    text: 'text-blue-600 dark:text-blue-400',
    dot: 'bg-blue-500',
  },
  changes_requested: {
    label: 'Changes Requested',
    bg: 'bg-amber-500/10',
    text: 'text-amber-600 dark:text-amber-400',
    dot: 'bg-amber-500',
  },
  approved: {
    label: 'Approved',
    bg: 'bg-emerald-500/10',
    text: 'text-emerald-600 dark:text-emerald-400',
    dot: 'bg-emerald-500',
  },
  ready: {
    label: 'Ready',
    bg: 'bg-purple-500/10',
    text: 'text-purple-600 dark:text-purple-400',
    dot: 'bg-purple-500',
  },
  scheduled: {
    label: 'Scheduled',
    bg: 'bg-blue-500/10',
    text: 'text-blue-600 dark:text-blue-400',
    dot: 'bg-blue-500',
  },
  published: {
    label: 'Published',
    bg: 'bg-emerald-500/10',
    text: 'text-emerald-600 dark:text-emerald-400',
    dot: 'bg-emerald-500',
  },
  failed: {
    label: 'Failed',
    bg: 'bg-red-500/10',
    text: 'text-red-600 dark:text-red-400',
    dot: 'bg-red-500',
  },
}

export function StudioHeader({
  title,
  onTitleChange,
  status,
  saveStatus,
  viewMode,
  onViewModeChange,
  onBack,
  onSaveDraft,
  onSubmitForReview,
  onPublish,
  publishing,
  publishLabel,
  canPublish = true,
  publishDisabledReason,
  onApprove,
  onRequestChanges,
  onDuplicate,
  onDelete,
  canManage,
  canSubmit = false,
  canApprove = false,
  submitting = false,
  approving = false,
  busy = false,
  duplicating = false,
}: StudioHeaderProps) {
  const { t } = useI18n()
  const [showRequestModal, setShowRequestModal] = useState(false)
  const [requestNotes, setRequestNotes] = useState('')
  const [requestingChanges, setRequestingChanges] = useState(false)

  const statusCfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.draft
  const locked = status === 'published'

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

  return (
    <>
      <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-surface)] px-3 sm:px-4 lg:px-6 transition-colors">
        {/* ────────── Left: Back + Editable Title + Status Badge ────────── */}
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          {/* Back button */}
          <button
            type="button"
            onClick={onBack}
            className="flex h-8 items-center gap-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2 sm:px-2.5 text-xs font-semibold text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)] transition-colors cursor-pointer shrink-0"
            title={t('Return to Content Library')}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t('Back')}</span>
          </button>

          <div className="h-4 w-px bg-[var(--color-border)] shrink-0 hidden xs:block" />

          {/* Post title (editable inline) */}
          <div className="flex min-w-0 flex-1 items-center gap-2">
            {canManage && !locked ? (
              <input
                type="text"
                value={title}
                onChange={(e) => onTitleChange(e.target.value)}
                placeholder={t('Untitled Post')}
                aria-label={t('Post title')}
                className="h-8 w-full min-w-0 max-w-[130px] sm:max-w-[200px] md:max-w-[260px] lg:max-w-[300px] rounded-[var(--radius-sm)] border border-transparent bg-transparent px-1.5 text-xs sm:text-sm font-bold text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] hover:border-[var(--color-border)] focus:border-[var(--color-primary)] focus:bg-[var(--color-surface)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)]/30 transition-all truncate"
              />
            ) : (
              <span className="max-w-[140px] sm:max-w-[220px] truncate text-xs sm:text-sm font-bold text-[var(--color-text-primary)]">
                {title.trim() ? title : t('Untitled Post')}
              </span>
            )}

            {/* Status badge */}
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider shrink-0 ${statusCfg.bg} ${statusCfg.text}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${statusCfg.dot}`} />
              <span>{t(statusCfg.label)}</span>
            </span>
          </div>
        </div>

        {/* ────────── Center: Editor | Preview | Split Toggle (Pill Style) ────────── */}
        <div className="hidden md:flex items-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface-secondary)] p-0.5 text-xs font-medium shrink-0">
          <button
            type="button"
            onClick={() => onViewModeChange('editor')}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold transition-all cursor-pointer ${
              viewMode === 'editor'
                ? 'bg-[var(--color-surface)] text-[var(--color-text-primary)] shadow-xs'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            <PenLine className="h-3.5 w-3.5" />
            <span>{t('Editor')}</span>
          </button>

          <button
            type="button"
            onClick={() => onViewModeChange('preview')}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold transition-all cursor-pointer ${
              viewMode === 'preview'
                ? 'bg-[var(--color-surface)] text-[var(--color-text-primary)] shadow-xs'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>{t('Preview')}</span>
          </button>

          <button
            type="button"
            onClick={() => onViewModeChange('split')}
            className={`hidden lg:flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold transition-all cursor-pointer ${
              viewMode === 'split'
                ? 'bg-[var(--color-surface)] text-[var(--color-text-primary)] shadow-xs'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
            }`}
            title={t('Side-by-side Editor & Live Preview')}
          >
            <SplitSquareVertical className="h-3.5 w-3.5" />
            <span>{t('Split')}</span>
          </button>
        </div>

        {/* ────────── Right: Autosave + Actions ────────── */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Cloud autosave indicator */}
          <div className={`${locked ? 'hidden' : 'hidden xl:flex'} items-center gap-1.5 text-xs text-[var(--color-text-muted)] px-1`}>
            {saveStatus === 'saving' && (
              <>
                <RefreshCw className="h-3.5 w-3.5 animate-spin text-[var(--color-primary)]" />
                <span className="text-[11px] font-medium">{t('Saving…')}</span>
              </>
            )}
            {saveStatus === 'saved' && (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-500" strokeWidth={2.5} />
                <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">{t('Saved')}</span>
              </>
            )}
            {saveStatus === 'error' && (
              <>
                <span className="h-2 w-2 rounded-full bg-red-500" />
                <span className="text-[11px] font-medium text-red-500">{t('Sync error')}</span>
              </>
            )}
            {saveStatus === 'idle' && (
              <span className="text-[11px] text-[var(--color-text-muted)]/70">{t('Autosave on')}</span>
            )}
          </div>

          {/* Duplicate Button */}
          {onDuplicate && canManage && (
            <button
              type="button"
              onClick={onDuplicate}
              disabled={duplicating}
              className="flex h-8 w-8 sm:w-auto items-center justify-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] sm:px-2.5 text-xs font-semibold text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)] transition-colors cursor-pointer disabled:opacity-50"
              title={t('Duplicate post')}
              aria-label={t('Duplicate post')}
            >
              {duplicating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Copy className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{t('Duplicate')}</span>
            </button>
          )}

          {/* Delete Button */}
          {onDelete && canManage && (
            <button
              type="button"
              onClick={onDelete}
              className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-500 transition-colors cursor-pointer"
              title={t('Delete post')}
              aria-label={t('Delete post')}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}

          {/* Save Draft Button */}
          {onSaveDraft && canManage && !locked && (
            <span className="hidden sm:inline-flex">
              <Button
                variant="secondary"
                size="sm"
                onClick={onSaveDraft}
                loading={busy}
                className="h-8 px-2.5 sm:px-3 text-xs font-semibold"
              >
                <span>{t('Save Draft')}</span>
              </Button>
            </span>
          )}

          {/* Publish Button */}
          {onPublish && canManage && canPublish && (
            <span title={publishDisabledReason ?? t('Publish')}>
              <Button
                variant="primary"
                size="sm"
                onClick={onPublish}
                loading={publishing}
                disabled={!!publishDisabledReason}
                className="h-8 px-3 sm:px-3.5 text-xs font-semibold shadow-xs flex items-center gap-1.5"
              >
                <Send className="h-3 w-3" />
                <span>{publishLabel ?? t('Publish')}</span>
              </Button>
            </span>
          )}

          {/* Submit for Review Button */}
          {onSubmitForReview && canManage && canSubmit && !locked && (
            <span className="hidden sm:inline-flex">
              <Button
                variant="primary"
                size="sm"
                onClick={onSubmitForReview}
                loading={submitting}
                className="h-8 px-3 sm:px-3.5 text-xs font-semibold shadow-xs flex items-center gap-1.5"
              >
                <Send className="h-3 w-3" />
                <span>{t('Submit for Review')}</span>
              </Button>
            </span>
          )}

          {/* In-Review: Request Changes & Approve Buttons */}
          {canApprove && (
            <>
              {onRequestChanges && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowRequestModal(true)}
                  className="h-8 px-2.5 text-xs text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 font-semibold"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{t('Request Changes')}</span>
                </Button>
              )}

              {onApprove && (
                <Button
                  variant="success"
                  size="sm"
                  onClick={onApprove}
                  loading={approving}
                  className="h-8 px-3 text-xs font-semibold"
                >
                  <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                  <span>{t('Approve')}</span>
                </Button>
              )}
            </>
          )}
        </div>
      </header>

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
