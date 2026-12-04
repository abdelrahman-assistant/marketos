'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  X, Clock, User, PenLine, Copy, Move, Trash2, Image as ImageIcon,
  Check, ChevronLeft, ChevronRight, Layers, Sparkles,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { ConfirmDialog } from './ui/ConfirmDialog'
import { PlatformIcon } from './PlatformIcon'
import { useToast } from '@/components/ui/Toast'
import { getPlatformLabel } from './PlatformSelector'
import { updateContent } from '@/lib/actions/content'
import { getUnpublishInfo, unpublishContent } from '@/lib/actions/postops'
import type { Content } from '@/types'
import { useI18n } from '@/components/I18nProvider'
import { fmtDate } from '@/lib/format-localized'

const statusPill: Record<string, string> = {
  draft: 'bg-[var(--color-warning)]/10 text-[var(--color-warning)] border-[var(--color-warning)]/20',
  in_review: 'bg-[var(--color-info)]/10 text-[var(--color-info)] border-[var(--color-info)]/20',
  changes_requested: 'bg-[var(--color-danger)]/10 text-[var(--color-danger)] border-[var(--color-danger)]/20',
  approved: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
  ready: 'bg-[var(--color-primary)]/10 text-[var(--color-primary)] border-[var(--color-primary)]/20',
  scheduled: 'bg-[var(--color-primary)]/10 text-[var(--color-primary)] border-[var(--color-primary)]/20',
  published: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
}

const statusLabels: Record<string, string> = {
  draft: 'Draft',
  in_review: 'In Review',
  changes_requested: 'Changes Requested',
  approved: 'Approved',
  ready: 'Ready',
  scheduled: 'Scheduled',
  published: 'Published',
}

export interface CalendarPostDrawerActions {
  onEdit: () => void
  onDuplicate: () => void
  duplicating: boolean
  onDelete: () => void
}

interface CalendarPostDrawerProps {
  content: Content
  onClose: () => void
  readOnly?: boolean
  workspaceName?: string | null
  onMoved?: (content: Content) => void
  actions?: CalendarPostDrawerActions
}

export function CalendarPostDrawer({
  content,
  onClose,
  readOnly = false,
  workspaceName,
  onMoved,
  actions,
}: CalendarPostDrawerProps) {
  const { t } = useI18n()
  const { toast } = useToast()
  const [activeMediaIndex, setActiveMediaIndex] = useState(0)
  const [copiedCaption, setCopiedCaption] = useState(false)
  const [moving, setMoving] = useState(false)
  const [savingMove, setSavingMove] = useState(false)
  const [moveDate, setMoveDate] = useState('')
  const [moveTime, setMoveTime] = useState('09:00')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [takedown, setTakedown] = useState<{ available: boolean; reason: string | null; platform?: string } | null>(null)
  const [confirmTakedown, setConfirmTakedown] = useState(false)
  const [takingDown, setTakingDown] = useState(false)

  const platforms = content.platforms?.length ? content.platforms : content.platform ? [content.platform] : []
  const mediaUrls = content.media_urls || []

   
  useEffect(() => {
    // Reset local state when the edited content changes (keyed-by-prop pattern).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setActiveMediaIndex(0)
  }, [content.id])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  const handleCopyCaption = useCallback(async () => {
    const textToCopy = [content.title, content.caption].filter(Boolean).join('\n\n')
    if (!textToCopy) return
    try {
      await navigator.clipboard.writeText(textToCopy)
      setCopiedCaption(true)
      toast('success', t('Caption copied!'))
      setTimeout(() => setCopiedCaption(false), 2000)
    } catch {
      toast('error', t('Failed to copy'))
    }
  }, [content.title, content.caption, t, toast])

  const openMove = useCallback(() => {
    const date = content.planned_at ? new Date(content.planned_at) : new Date()
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    setMoveDate(`${y}-${m}-${d}`)
    setMoveTime(
      `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`,
    )
    setMoving(true)
  }, [content.planned_at])

  const handleMove = useCallback(async () => {
    if (!moveDate) return
    setSavingMove(true)
    try {
      const newDate = new Date(`${moveDate}T${moveTime || '09:00'}`)
      if (isNaN(newDate.getTime())) throw new Error('Invalid date')
      await updateContent(content.id, { planned_at: newDate.toISOString() })
      const updated = { ...content, planned_at: newDate.toISOString() }
      setMoving(false)
      onMoved?.(updated)
      toast('success', `Post moved to ${fmtDate(newDate, { month: 'short', day: 'numeric', time: true })}`)
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to move post')
    } finally {
      setSavingMove(false)
    }
  }, [content, moveDate, moveTime, onMoved, toast])

  useEffect(() => {
    let live = true
    if (readOnly || !actions || content.status !== 'published') {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTakedown(null)
      return
    }
    getUnpublishInfo(content.workspace_id, content.id).then((r) => { if (live) setTakedown(r) }).catch(() => { if (live) setTakedown(null) })
    return () => { live = false }
  }, [content.id, content.status, content.workspace_id, readOnly, actions])

  const handleTakedown = useCallback(async () => {
    setTakingDown(true)
    try {
      await unpublishContent(content.workspace_id, content.id)
      toast('success', t('The post was removed from the platform and is a draft again.'))
      setConfirmTakedown(false)
      onClose()
    } catch (err) {
      toast('error', err instanceof Error && err.message ? err.message : t('Could not remove the post.'))
    } finally {
      setTakingDown(false)
    }
  }, [content.id, content.workspace_id, onClose, t, toast])

  const handleConfirmDelete = useCallback(async () => {
    if (!actions) return
    setDeleting(true)
    try {
      await actions.onDelete()
      setConfirmDelete(false)
    } finally {
      setDeleting(false)
    }
  }, [actions])

  const formattedDate = content.planned_at
    ? fmtDate(new Date(content.planned_at), { month: 'short', day: 'numeric', time: true })
    : 'Not planned'

  return (
    <div className="fixed inset-0 z-50 overflow-hidden" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200" aria-hidden />
      <div
        onClick={(e) => e.stopPropagation()}
        className="absolute inset-y-0 right-0 rtl:right-auto rtl:left-0 w-full max-w-md bg-[var(--color-surface)] shadow-[var(--shadow-xl)] overflow-y-auto animate-in slide-in-from-right rtl:slide-in-from-left duration-300 flex flex-col justify-between border-s border-[var(--color-border)]"
      >
        <div className="p-6">
          {/* Header row: Status + Close button */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold border ${statusPill[content.status] || statusPill.draft}`}
              >
                {t(statusLabels[content.status] || content.status)}
              </span>
              {platforms.length > 1 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-surface-secondary)] border border-[var(--color-border)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-text-secondary)]">
                  <Layers className="h-3 w-3" />
                  {t('{n} platforms', { n: platforms.length })}
                </span>
              )}
            </div>

            <button
              onClick={onClose}
              className="cursor-pointer p-1.5 rounded-[var(--radius-md)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
              aria-label={t('Close preview')}
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Media Preview (Gallery / Single Image / Placeholder) */}
          {mediaUrls.length > 0 ? (
            <div className="mt-5 space-y-2">
              <div className="relative aspect-video rounded-2xl overflow-hidden bg-[var(--color-surface-secondary)] border border-[var(--color-border)] group">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={mediaUrls[activeMediaIndex] || mediaUrls[0]}
                  alt=""
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />

                {mediaUrls.length > 1 && (
                  <>
                    <button
                      onClick={() => setActiveMediaIndex((prev) => (prev > 0 ? prev - 1 : mediaUrls.length - 1))}
                      aria-label={t('Previous')}
                      className="absolute left-2 top-1/2 -translate-y-1/2 h-7 w-7 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80 transition-colors cursor-pointer backdrop-blur-xs"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setActiveMediaIndex((prev) => (prev < mediaUrls.length - 1 ? prev + 1 : 0))}
                      aria-label={t('Next')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80 transition-colors cursor-pointer backdrop-blur-xs"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                    <div className="absolute bottom-2 right-2 rounded-md bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs">
                      {activeMediaIndex + 1} / {mediaUrls.length}
                    </div>
                  </>
                )}
              </div>

              {/* Thumbnail Strip if multiple images */}
              {mediaUrls.length > 1 && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {mediaUrls.map((url, idx) => (
                    <button
                      key={url}
                      onClick={() => setActiveMediaIndex(idx)}
                      className={`relative h-12 w-12 rounded-lg overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                        activeMediaIndex === idx
                          ? 'border-[var(--color-primary)] ring-2 ring-[var(--color-primary)]/20'
                          : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={url} alt="" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="mt-5 aspect-video rounded-2xl bg-[var(--color-surface-secondary)]/50 border border-dashed border-[var(--color-border)] flex flex-col items-center justify-center gap-2">
              <ImageIcon className="h-8 w-8 text-[var(--color-text-muted)] opacity-50" />
              <span className="text-xs text-[var(--color-text-muted)]">{t('No media attached')}</span>
            </div>
          )}

          {/* Title */}
          <h3 className="mt-5 text-lg font-bold text-[var(--color-text-primary)] break-words leading-snug">
            {content.title || content.caption || t('Untitled')}
          </h3>

          {/* Caption Box with Copy Button */}
          {content.caption && (
            <div className="mt-3 relative rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/40 p-3.5 group">
              <div className="flex items-center justify-between mb-1.5 pb-1.5 border-b border-[var(--color-border)]/50">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                  {t('Caption / Content')}
                </span>
                <button
                  onClick={handleCopyCaption}
                  className="inline-flex items-center gap-1 text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition-colors cursor-pointer"
                  title={t('Copy text')}
                >
                  {copiedCaption ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{t('Copied')}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>{t('Copy text')}</span>
                    </>
                  )}
                </button>
              </div>
              <p className="text-xs sm:text-sm text-[var(--color-text-primary)] whitespace-pre-wrap leading-relaxed">
                {content.caption}
              </p>
            </div>
          )}

          {/* Meta Information Cards */}
          <div className="mt-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xs p-4 space-y-3">
            {/* Platforms row */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-[var(--color-text-muted)]">{t('Platform')}</span>
              <div className="flex items-center gap-1.5 flex-wrap justify-end">
                {platforms.map((plat) => (
                  <span
                    key={plat}
                    className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[var(--color-surface-secondary)] border border-[var(--color-border)] text-xs font-medium text-[var(--color-text-primary)]"
                  >
                    <PlatformIcon platform={plat} className="h-3.5 w-3.5" />
                    <span>{getPlatformLabel(plat)}</span>
                  </span>
                ))}
              </div>
            </div>

            {/* Planned date & time */}
            <div className="flex items-center justify-between">
              <span className="text-xs text-[var(--color-text-muted)]">{t('Planned')}</span>
              <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-primary)]">
                <Clock className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                {formattedDate}
              </span>
            </div>

            {/* Workspace / Brand */}
            {workspaceName && (
              <div className="flex items-center justify-between">
                <span className="text-xs text-[var(--color-text-muted)]">
                  {readOnly ? t('Workspace') : t('Author')}
                </span>
                <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-primary)]">
                  <User className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
                  {workspaceName}
                </span>
              </div>
            )}
          </div>

          {!readOnly && actions && (
            <>
              <div className="mt-6">
                <Button
                  variant="primary"
                  className="w-full h-11"
                  onClick={actions.onEdit}
                >
                  <PenLine className="h-4 w-4" />
                  {t('Edit Post')}
                </Button>
              </div>

              <div className="mt-2.5 flex items-center gap-2">
                <Button
                  variant="secondary"
                  className="flex-1 h-10"
                  loading={actions.duplicating}
                  onClick={actions.onDuplicate}
                >
                  <Copy className="h-4 w-4" />
                  {t('Duplicate')}
                </Button>
                <Button
                  variant="secondary"
                  className="flex-1 h-10"
                  onClick={openMove}
                >
                  <Move className="h-4 w-4" />
                  {t('Move')}
                </Button>
                <Button
                  variant="ghost"
                  className="flex-1 h-10 border border-[var(--color-danger)]/25 text-[var(--color-danger)] hover:bg-[var(--color-danger)]/10 hover:text-[var(--color-danger)]"
                  onClick={() => setConfirmDelete(true)}
                >
                  <Trash2 className="h-4 w-4" />
                  {t('Delete')}
                </Button>
              </div>

              {takedown && (
                takedown.available ? (
                  <Button variant="ghost" className="mt-2.5 w-full h-10 border border-[var(--color-border)]" onClick={() => setConfirmTakedown(true)} data-qa="unpublish-open">
                    <Trash2 className="h-4 w-4" />
                    {t('Remove from the platform')}
                  </Button>
                ) : takedown.reason === 'unsupported' ? (
                  <p className="mt-2.5 text-[11px] text-[var(--color-text-muted)]" data-qa="unpublish-unsupported">{t('This platform does not let apps delete a published post. Delete it in the app itself.')}</p>
                ) : null
              )}
              <ConfirmDialog
                open={confirmTakedown}
                onClose={() => setConfirmTakedown(false)}
                onConfirm={handleTakedown}
                title={t('Remove from the platform?')}
                message={t('The post is deleted on the channel and turns back into a draft here. Likes and comments on it are lost.')}
                confirmLabel={t('Remove')}
                loading={takingDown}
              />

              {moving && (
                <div className="mt-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)] p-4 space-y-3">
                  <p className="text-[13px] font-medium text-[var(--color-text-primary)]">{t('Move to a new date')}</p>                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      label={t('Date')}
                      type="date"
                      value={moveDate}
                      onChange={(e) => setMoveDate(e.target.value)}
                    />
                    <Input
                      label={t('Time')}
                      type="time"
                      value={moveTime}
                      onChange={(e) => setMoveTime(e.target.value)}
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" className="flex-1 h-10" onClick={() => setMoving(false)} disabled={savingMove}>
                      {t('Cancel')}
                    </Button>
                    <Button variant="secondary" className="flex-1 h-10" loading={savingMove} onClick={handleMove}>
                      <Move className="h-4 w-4" />
                      {t('Move post')}
                    </Button>
                  </div>
                </div>
              )}

              <ConfirmDialog
                open={confirmDelete}
                onClose={() => setConfirmDelete(false)}
                onConfirm={handleConfirmDelete}
                title={t('Delete post?')}
                message="This will move the post to trash. You can restore it later from the content library."
                confirmLabel="Delete"
                loading={deleting}
              />
            </>
          )}
          {readOnly && (
            <div className="mt-8 rounded-2xl border border-[var(--color-border)] bg-gradient-to-br from-[var(--color-surface-secondary)]/80 to-[var(--color-surface)] p-4 text-center">
              <Sparkles className="h-4 w-4 text-[var(--color-primary)] mx-auto mb-1.5" />
              <p className="text-xs font-semibold text-[var(--color-text-primary)]">
                {t('Public View')}
              </p>
              <p className="text-[11px] text-[var(--color-text-muted)] mt-1">
                {t('This post is part of the shared content calendar.')}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
