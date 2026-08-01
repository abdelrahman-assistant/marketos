'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import {
  X, Clock, User, Zap, PenLine, Copy, Move, Trash2,
  CheckCircle, AlertCircle, RefreshCw, Image as ImageIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { ConfirmDialog } from './ui/ConfirmDialog'
import { PlatformIcon } from './PlatformIcon'
import { useToast } from '@/components/ui/Toast'
import { getPlatformLabel } from './PlatformSelector'
import { updateContent } from '@/lib/actions/content'
import type { Content, PublishLog } from '@/types'

const statusPill: Record<string, string> = {
  draft: 'bg-[var(--color-warning)]/10 text-[var(--color-warning)]',
  scheduled: 'bg-[var(--color-info)]/10 text-[var(--color-info)]',
  published: 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]',
}

export interface CalendarPostDrawerActions {
  canPublish: boolean
  hasConnectedAccount: boolean
  onEdit: () => void
  onPublishNow: (content: Content) => void
  publishingNow: boolean
  onMarkPublished: (content: Content) => void
  markingPublished: boolean
  onDuplicate: () => void
  duplicating: boolean
  onDelete: () => void
}

interface CalendarPostDrawerProps {
  content: Content
  onClose: () => void
  readOnly?: boolean
  workspaceName?: string | null
  publishLog?: PublishLog | null
  onMoved?: (content: Content) => void
  actions?: CalendarPostDrawerActions
}

export function CalendarPostDrawer({
  content,
  onClose,
  readOnly = false,
  workspaceName,
  publishLog,
  onMoved,
  actions,
}: CalendarPostDrawerProps) {
  const router = useRouter()
  const { toast } = useToast()
  const [moving, setMoving] = useState(false)
  const [savingMove, setSavingMove] = useState(false)
  const [moveDate, setMoveDate] = useState('')
  const [moveTime, setMoveTime] = useState('09:00')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  const openMove = useCallback(() => {
    const date = content.scheduled_at ? new Date(content.scheduled_at) : new Date()
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    setMoveDate(`${y}-${m}-${d}`)
    setMoveTime(
      `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`,
    )
    setMoving(true)
  }, [content.scheduled_at])

  const handleMove = useCallback(async () => {
    if (!moveDate) return
    setSavingMove(true)
    try {
      const newDate = new Date(`${moveDate}T${moveTime || '09:00'}`)
      if (isNaN(newDate.getTime())) throw new Error('Invalid date')
      await updateContent(content.id, { scheduled_at: newDate.toISOString() })
      const updated = { ...content, scheduled_at: newDate.toISOString() }
      setMoving(false)
      onMoved?.(updated)
      toast('success', `Post moved to ${newDate.toLocaleDateString('en-US', {
        month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
      })}`)
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to move post')
    } finally {
      setSavingMove(false)
    }
  }, [content, moveDate, moveTime, onMoved, toast])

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

  const formattedDate = content.scheduled_at
    ? new Date(content.scheduled_at).toLocaleDateString('en-US', {
        month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
      })
    : 'Not scheduled'

  return (
    <div className="fixed inset-0 z-50" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" aria-hidden />
      <div
        onClick={(e) => e.stopPropagation()}
        className="absolute inset-y-0 right-0 w-full max-w-md bg-[var(--color-surface)] shadow-[var(--shadow-xl)] overflow-y-auto animate-in slide-in-from-right-10 duration-300"
      >
        <div className="p-6">
          <div className="flex items-center justify-between">
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider ${statusPill[content.status] || statusPill.draft}`}
            >
              {content.status}
            </span>
            <button
              onClick={onClose}
              className="cursor-pointer p-2 rounded-[var(--radius-sm)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
              aria-label="Close preview"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {content.media_urls?.[0] ? (
            <div className="mt-6 aspect-video rounded-2xl overflow-hidden bg-[var(--color-surface-secondary)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={content.media_urls[0]} alt="" className="h-full w-full object-cover" />
            </div>
          ) : (
            <div className="mt-6 aspect-video rounded-2xl bg-[var(--color-surface-secondary)] flex items-center justify-center">
              <ImageIcon className="h-10 w-10 text-[var(--color-text-muted)]" />
            </div>
          )}

          <h3 className="mt-6 text-lg font-semibold text-[var(--color-text-primary)] break-words">
            {content.title || content.caption || 'Untitled'}
          </h3>

          {content.caption && (
            <p className="mt-1.5 text-sm text-[var(--color-text-muted)] line-clamp-3">
              {content.caption}
            </p>
          )}

          <div className="mt-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[13px] text-[var(--color-text-muted)]">Platform</span>
              <span className="flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-text-primary)]">
                <PlatformIcon platform={content.platform} className="h-3.5 w-3.5" />
                {getPlatformLabel(content.platform)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[13px] text-[var(--color-text-muted)]">Scheduled</span>
              <span className="flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-text-primary)]">
                <Clock className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
                {formattedDate}
              </span>
            </div>
            {workspaceName && (
              <div className="flex items-center justify-between">
                <span className="text-[13px] text-[var(--color-text-muted)]">
                  {readOnly ? 'Workspace' : 'Author'}
                </span>
                <span className="flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-text-primary)]">
                  <User className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
                  {workspaceName}
                </span>
              </div>
            )}
          </div>

          {publishLog && !readOnly && (() => {
            if (publishLog.status === 'published') {
              return (
                <div className="mt-6 rounded-2xl border border-[var(--color-success)]/20 bg-[var(--color-success)]/5 p-4">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-[var(--color-success)] shrink-0" />
                    <p className="text-[13px] font-medium text-[var(--color-success)]">Published</p>
                  </div>
                  {publishLog.platform_post_url && (
                    <a href={publishLog.platform_post_url} target="_blank" rel="noopener noreferrer"
                      className="mt-1.5 block text-[13px] font-medium text-[var(--color-primary)] hover:underline truncate">
                      View post →
                    </a>
                  )}
                </div>
              )
            }
            if (publishLog.status === 'failed') {
              return (
                <div className="mt-6 rounded-2xl border border-[var(--color-danger)]/20 bg-[var(--color-danger)]/5 p-4">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-[var(--color-danger)] shrink-0" />
                    <p className="text-[13px] font-medium text-[var(--color-danger)]">Publishing failed</p>
                  </div>
                  {publishLog.error_message && (
                    <p className="mt-1 text-[13px] text-[var(--color-text-muted)] break-words">{publishLog.error_message}</p>
                  )}
                  {actions?.canPublish && (
                    <button onClick={() => actions.onPublishNow(content)}
                      className="mt-2 text-[13px] font-medium text-[var(--color-primary)] hover:underline cursor-pointer">
                      Retry publish →
                    </button>
                  )}
                </div>
              )
            }
            if (publishLog.status === 'queued' || publishLog.status === 'publishing') {
              return (
                <div className="mt-6 rounded-2xl border border-[var(--color-warning)]/20 bg-[var(--color-warning)]/5 p-4">
                  <div className="flex items-center gap-2">
                    <RefreshCw className="h-4 w-4 text-[var(--color-warning)] animate-spin shrink-0" />
                    <p className="text-[13px] font-medium text-[var(--color-warning)] capitalize">{publishLog.status}</p>
                  </div>
                </div>
              )
            }
            return null
          })()}

          {!readOnly && actions && content.status === 'scheduled' && actions.canPublish && actions.hasConnectedAccount && (
            <div className="mt-6 rounded-2xl border border-[var(--color-info)]/20 bg-[var(--color-info)]/5 p-4">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-[var(--color-info)] shrink-0" />
                <p className="text-[13px] font-medium text-[var(--color-text-primary)]">Ready to publish</p>
              </div>
              <p className="mt-1 text-[13px] text-[var(--color-text-muted)]">
                Publish this post to {getPlatformLabel(content.platform)} now.
              </p>
              <button
                onClick={() => actions.onPublishNow(content)}
                disabled={actions.publishingNow}
                className="mt-2 text-[13px] font-medium text-[var(--color-primary)] hover:underline cursor-pointer disabled:opacity-50"
              >
                {actions.publishingNow ? 'Publishing…' : 'Publish now →'}
              </button>
            </div>
          )}

          {!readOnly && actions && content.status === 'scheduled' && actions.canPublish && !actions.hasConnectedAccount && (
            <div className="mt-6 rounded-2xl border border-[var(--color-warning)]/20 bg-[var(--color-warning)]/5 p-4">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-[var(--color-warning)] shrink-0" />
                <p className="text-[13px] font-medium text-[var(--color-text-primary)]">Publishing unavailable</p>
              </div>
              <p className="mt-1 text-[13px] text-[var(--color-text-muted)]">
                No connected {getPlatformLabel(content.platform)} account.
              </p>
              <div className="mt-2 flex items-center gap-4">
                <button
                  onClick={() => router.push('/settings')}
                  className="text-[13px] font-medium text-[var(--color-primary)] hover:underline cursor-pointer"
                >
                  Connect account →
                </button>
                <button
                  onClick={() => actions.onMarkPublished(content)}
                  disabled={actions.markingPublished}
                  className="text-[13px] font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:underline cursor-pointer disabled:opacity-50"
                >
                  {actions.markingPublished ? 'Marking…' : 'Mark as published'}
                </button>
              </div>
            </div>
          )}

          {!readOnly && actions && content.status === 'scheduled' && !actions.canPublish && (
            <div className="mt-6 rounded-2xl border border-[var(--color-warning)]/20 bg-[var(--color-warning)]/5 p-4">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-[var(--color-warning)] shrink-0" />
                <p className="text-[13px] font-medium text-[var(--color-text-primary)]">Publishing unavailable</p>
              </div>
              <p className="mt-1 text-[13px] text-[var(--color-text-muted)]">
                Publishing requires a Starter or Pro plan.
              </p>
              <button
                onClick={() => router.push('/plans')}
                className="mt-2 text-[13px] font-medium text-[var(--color-primary)] hover:underline cursor-pointer"
              >
                View plans →
              </button>
            </div>
          )}

          {!readOnly && actions && (
            <>
              <div className="mt-6">
                <Button
                  variant="primary"
                  className="w-full h-11"
                  onClick={actions.onEdit}
                >
                  <PenLine className="h-4 w-4" />
                  Edit Post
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
                  Duplicate
                </Button>
                <Button
                  variant="secondary"
                  className="flex-1 h-10"
                  onClick={openMove}
                >
                  <Move className="h-4 w-4" />
                  Move
                </Button>
                <Button
                  variant="ghost"
                  className="flex-1 h-10 border border-[var(--color-danger)]/25 text-[var(--color-danger)] hover:bg-[var(--color-danger)]/10 hover:text-[var(--color-danger)]"
                  onClick={() => setConfirmDelete(true)}
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </Button>
              </div>

              {moving && (
                <div className="mt-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)] p-4 space-y-3">
                  <p className="text-[13px] font-medium text-[var(--color-text-primary)]">Move to a new date</p>
                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      label="Date"
                      type="date"
                      value={moveDate}
                      onChange={(e) => setMoveDate(e.target.value)}
                    />
                    <Input
                      label="Time"
                      type="time"
                      value={moveTime}
                      onChange={(e) => setMoveTime(e.target.value)}
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" className="flex-1 h-10" onClick={() => setMoving(false)} disabled={savingMove}>
                      Cancel
                    </Button>
                    <Button variant="secondary" className="flex-1 h-10" loading={savingMove} onClick={handleMove}>
                      <Move className="h-4 w-4" />
                      Move post
                    </Button>
                  </div>
                </div>
              )}

              <ConfirmDialog
                open={confirmDelete}
                onClose={() => setConfirmDelete(false)}
                onConfirm={handleConfirmDelete}
                title="Delete post?"
                message="This will move the post to trash. You can restore it later from the content library."
                confirmLabel="Delete"
                loading={deleting}
              />
            </>
          )}
        </div>
      </div>
    </div>
  )
}
