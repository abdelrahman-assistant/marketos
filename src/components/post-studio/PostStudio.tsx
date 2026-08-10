'use client'

import { useState, useCallback, useEffect, useMemo, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, AlertCircle, Eye } from 'lucide-react'
import { StudioWorkflowPanel } from './StudioWorkflowPanel'
import { StudioEditorPanel } from './StudioEditorPanel'
import { StudioPreviewPanel } from './StudioPreviewPanel'
import { StudioActionBar } from './StudioActionBar'
import { MediaBrowser } from '@/components/MediaBrowser'
import { ContentStatusBadge } from '@/components/content-library/ContentStatusBadge'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { useToast } from '@/components/ui/Toast'
import { useAutosave } from '@/hooks/useAutosave'
import type { WorkspaceRole } from '@/types/roles'
import { updateContent, softDeleteContent } from '@/lib/actions/content'
import {
  submitContentForReview,
  approveContent,
  requestContentChanges,
  markContentReady,
} from '@/lib/actions/content-workflow'
import { wsPath } from '@/lib/workspace-paths'
import { MAX_IMAGES } from './StudioEditorPanel'
import type { Content } from '@/types'
import type { MemberWithProfile } from '@/lib/actions/members'

function wsContentListPath(workspaceId: string | null | undefined) {
  return wsPath(workspaceId, 'content')
}

interface PostStudioProps {
  workspaceId: string | null
  initialContent: Content | null
  role?: WorkspaceRole | null
  currentUserId?: string | null
  members?: MemberWithProfile[]
}

export function PostStudio({
  workspaceId,
  initialContent,
  role,
  currentUserId,
  members = [],
}: PostStudioProps) {
  const router = useRouter()
  const { toast } = useToast()

  const content = initialContent

  const isManager = role === 'admin' || role === 'manager'
  const isAssigned = !!content && !!currentUserId && content.assigned_to === currentUserId
  const readOnly = !isManager && !isAssigned

  const [title, setTitle] = useState(content?.title ?? '')
  const [caption, setCaption] = useState(content?.caption ?? '')
  const [platforms, setPlatforms] = useState<Content['platforms']>(
    content?.platforms?.length
      ? content.platforms
      : content?.platform
        ? [content.platform]
        : [],
  )
  const [mediaUrls, setMediaUrls] = useState<string[]>(content?.media_urls ?? [])
  const [status, setStatus] = useState<Content['status']>(content?.status ?? 'draft')
  const [assignedTo, setAssignedTo] = useState<string | null>(content?.assigned_to ?? null)
  const [reviewerId, setReviewerId] = useState<string | null>(content?.reviewer_id ?? null)

  const mediaUrlsRef = useRef(mediaUrls)
  useEffect(() => {
    mediaUrlsRef.current = mediaUrls
  }, [mediaUrls])

  const appendMedia = useCallback(
    (urls: string[]) => {
      const current = mediaUrlsRef.current
      const merged = [...current]
      let capped = false
      for (const url of urls) {
        if (merged.includes(url)) continue
        if (merged.length >= MAX_IMAGES) {
          capped = true
          break
        }
        merged.push(url)
      }
      if (capped) {
        toast('error', `You can add up to ${MAX_IMAGES} images to a post`)
      }
      if (merged.length !== current.length) setMediaUrls(merged)
    },
    [toast],
  )

  const removeMedia = useCallback((url: string) => {
    setMediaUrls((prev) => prev.filter((u) => u !== url))
  }, [])

  const reorderMedia = useCallback((from: number, to: number) => {
    setMediaUrls((prev) => {
      if (from === to || from < 0 || to < 0 || from >= prev.length || to >= prev.length) return prev
      const next = [...prev]
      const [moved] = next.splice(from, 1)
      next.splice(to, 0, moved)
      return next
    })
  }, [])

  const [showMediaBrowser, setShowMediaBrowser] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [busy, setBusy] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [reviewing, setReviewing] = useState(false)
  const [markingReady, setMarkingReady] = useState(false)

  const currentData = useMemo(
    () => ({ title, caption, platforms, mediaUrls }),
    [title, caption, platforms, mediaUrls],
  )

  const handleSave = useCallback(
    async (data: typeof currentData) => {
      if (!content) return
      const trimmed: Partial<Content> = {}
      if (data.title !== content.title) trimmed.title = data.title
      if (data.caption !== content.caption) trimmed.caption = data.caption
      if (JSON.stringify(data.platforms) !== JSON.stringify(content.platforms ?? [])) {
        trimmed.platforms = data.platforms.length ? data.platforms : [content.platform]
      }
      if (JSON.stringify(data.mediaUrls) !== JSON.stringify(content.media_urls)) {
        trimmed.media_urls = data.mediaUrls
      }
      if (Object.keys(trimmed).length === 0) return
      await updateContent(content.id, trimmed)
    },
    [content],
  )

  const { status: saveStatus } = useAutosave({ data: currentData, onSave: handleSave, delay: 2000 })

  const saveFields = useCallback(async () => {
    if (!content) return
    setBusy(true)
    try {
      await handleSave(currentData)
    } catch {
      toast('error', 'Failed to save')
      setBusy(false)
      return false
    }
    return true
  }, [content, currentData, handleSave, toast])

  const handleSaveDraft = useCallback(async () => {
    if (!content) return
    setBusy(true)
    try {
      await handleSave(currentData)
      if (isManager && content.status !== 'draft') {
        await updateContent(content.id, { status: 'draft' })
        setStatus('draft')
      }
      toast('success', 'Draft saved successfully')
      router.push(wsContentListPath(workspaceId))
    } catch {
      toast('error', 'Failed to save')
      setBusy(false)
    }
  }, [content, currentData, handleSave, isManager, router, toast, workspaceId])

  const handleSubmitForReview = useCallback(async () => {
    if (!content) return
    const ok = await saveFields()
    if (!ok) return
    setSubmitting(true)
    try {
      await submitContentForReview(content.id)
      setStatus('in_review')
      toast('success', 'Submitted for review')
      router.push(wsContentListPath(workspaceId))
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to submit for review')
      setSubmitting(false)
    }
  }, [content, saveFields, router, toast, workspaceId])

  const handleApprove = useCallback(async () => {
    if (!content) return
    setReviewing(true)
    try {
      await approveContent(content.id)
      setStatus('approved')
      toast('success', 'Content approved')
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to approve')
    } finally {
      setReviewing(false)
    }
  }, [content, toast])

  const handleRequestChanges = useCallback(
    async (notes: string) => {
      if (!content) return
      setReviewing(true)
      try {
        await requestContentChanges(content.id, notes)
        setStatus('changes_requested')
        toast('success', 'Changes requested')
      } catch (err) {
        toast('error', err instanceof Error ? err.message : 'Failed to request changes')
      } finally {
        setReviewing(false)
      }
    },
    [content, toast],
  )

  const handleMarkReady = useCallback(async () => {
    if (!content) return
    setMarkingReady(true)
    try {
      await markContentReady(content.id)
      setStatus('ready')
      toast('success', 'Marked as ready')
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to mark as ready')
    } finally {
      setMarkingReady(false)
    }
  }, [content, toast])

  const handleAssignmentChange = useCallback(
    async (userId: string | null) => {
      if (!content) return
      setAssignedTo(userId)
      try {
        await updateContent(content.id, { assigned_to: userId })
        toast('success', userId ? 'Post assigned' : 'Post unassigned')
      } catch (err) {
        setAssignedTo(content.assigned_to)
        toast('error', err instanceof Error ? err.message : 'Failed to update assignment')
      }
    },
    [content, toast],
  )

  const handleReviewerChange = useCallback(
    async (userId: string | null) => {
      if (!content) return
      setReviewerId(userId)
      try {
        await updateContent(content.id, { reviewer_id: userId })
        toast('success', userId ? 'Reviewer assigned' : 'Reviewer removed')
      } catch (err) {
        setReviewerId(content.reviewer_id)
        toast('error', err instanceof Error ? err.message : 'Failed to update reviewer')
      }
    },
    [content, toast],
  )

  const handleDelete = useCallback(async () => {
    if (!content) return
    try {
      setDeleting(true)
      await softDeleteContent(content.id)
      toast('success', 'Post deleted', {
        label: 'Undo',
        onClick: () => router.push(wsContentListPath(workspaceId)),
      })
      router.push(wsContentListPath(workspaceId))
    } catch {
      toast('error', 'Failed to delete post')
      setDeleting(false)
    }
  }, [content, router, toast, workspaceId])

  if (!workspaceId) {
    return (
      <div className="flex items-center justify-center py-16">
        <p className="text-sm text-[var(--color-text-muted)]">Create a workspace to get started.</p>
      </div>
    )
  }

  if (!content) {
    return (
      <div className="flex items-center justify-center py-16">
        <p className="text-sm text-[var(--color-text-muted)]">Post not found.</p>
      </div>
    )
  }

  const canSubmit = (status === 'draft' || status === 'changes_requested') && (isManager || isAssigned)
  const canReview = status === 'in_review' && (isManager || content.reviewer_id === currentUserId)
  const canMarkReady = status === 'approved' && isManager

  return (
    <div className="flex h-[calc(100vh-7rem)] flex-col -mx-4 sm:-mx-6 lg:-mx-8">
      <header className="flex shrink-0 flex-wrap items-center gap-3 border-b border-[var(--color-border)] px-4 py-3 sm:px-6 lg:px-8">
        <button
          onClick={() => router.push(wsContentListPath(workspaceId))}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] cursor-pointer transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Content Library
        </button>

        <div className="mx-1 h-4 w-px bg-[var(--color-border)]" />

        <ContentStatusBadge status={status} />

        {readOnly && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/20 px-2.5 py-0.5 text-xs font-medium text-[var(--color-warning)]">
            <Eye className="h-3 w-3" />
            View only
          </span>
        )}

        <div className="ml-auto flex items-center gap-1.5 text-xs">
          {saveStatus === 'saving' && (
            <span className="flex items-center gap-1 text-[var(--color-text-muted)]">
              <Save className="h-3 w-3 animate-pulse" />
              Saving...
            </span>
          )}
          {saveStatus === 'saved' && <span className="text-[var(--color-success)]">Saved</span>}
          {saveStatus === 'error' && (
            <span className="flex items-center gap-1 text-[var(--color-danger)]">
              <AlertCircle className="h-3 w-3" />
              Save failed
            </span>
          )}
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <StudioWorkflowPanel
          content={content}
          platforms={platforms}
          onPlatformsChange={setPlatforms}
          assignedTo={assignedTo}
          onAssignedToChange={handleAssignmentChange}
          reviewerId={reviewerId}
          onReviewerChange={handleReviewerChange}
          members={members}
          canEditAssignment={isManager}
          canReview={canReview}
          canMarkReady={canMarkReady}
          reviewing={reviewing}
          markingReady={markingReady}
          onApprove={handleApprove}
          onRequestChanges={handleRequestChanges}
          onMarkReady={handleMarkReady}
          disabled={readOnly}
        />

        <main className="flex-1 overflow-y-auto border-r border-[var(--color-border)] scrollbar-thin">
          <StudioEditorPanel
            workspaceId={workspaceId}
            title={title}
            onTitleChange={setTitle}
            caption={caption}
            onCaptionChange={setCaption}
            platform={platforms[0] ?? 'instagram'}
            mediaUrls={mediaUrls}
            onAppendMedia={appendMedia}
            onRemoveMedia={removeMedia}
            onReorderMedia={reorderMedia}
            onOpenMediaBrowser={() => setShowMediaBrowser(true)}
            disabled={readOnly}
          />
        </main>

        <StudioPreviewPanel
          platform={platforms[0] ?? 'instagram'}
          onPlatformChange={(p) => {
            const pl = p as Content['platform']
            setPlatforms((prev) => (prev.includes(pl) ? prev : [...prev, pl]))
          }}
          title={title}
          caption={caption}
          mediaUrls={mediaUrls}
        />
      </div>

      <StudioActionBar
        saveStatus={saveStatus}
        busy={busy}
        canManage={!readOnly}
        canSubmit={canSubmit}
        submitting={submitting}
        onSaveDraft={handleSaveDraft}
        onSubmitForReview={handleSubmitForReview}
        onDelete={() => setConfirmDelete(true)}
      />

      {showMediaBrowser && (
        <MediaBrowser
          workspaceId={workspaceId}
          selectedUrls={mediaUrls}
          onAttach={appendMedia}
          onClose={() => setShowMediaBrowser(false)}
        />
      )}

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={handleDelete}
        title="Delete this post?"
        message="The post will be moved to trash. You can restore it within 30 days."
        confirmLabel="Delete"
        loading={deleting}
      />
    </div>
  )
}
