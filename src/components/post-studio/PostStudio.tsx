'use client'

import { useState, useCallback, useEffect, useMemo, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { StudioEditorPanel } from './StudioEditorPanel'
import { StudioAssignmentPanel } from './StudioAssignmentPanel'
import { StudioPreviewPanel } from './StudioPreviewPanel'
import { StudioActionBar } from './StudioActionBar'
import { MediaBrowser } from '@/components/MediaBrowser'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { useToast } from '@/components/ui/Toast'
import { useAutosave } from '@/hooks/useAutosave'
import type { WorkspaceRole } from '@/types/roles'
import { updateContent, softDeleteContent } from '@/lib/actions/content'
import { submitContentForReview, approveContent } from '@/lib/actions/content-workflow'
import { wsPath } from '@/lib/workspace-paths'
import { MAX_IMAGES } from './StudioEditorPanel'
import type { Content } from '@/types'
import type { MemberWithProfile } from '@/lib/actions/members'
import { useI18n } from '@/components/I18nProvider'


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
  const { t } = useI18n()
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
  const [activePlatform, setActivePlatform] = useState<string>(
    content?.platforms?.[0] ?? content?.platform ?? 'instagram',
  )
  const [mediaUrls, setMediaUrls] = useState<string[]>(content?.media_urls ?? [])
  const [status, setStatus] = useState<Content['status']>(content?.status ?? 'draft')
  const [assignedTo, setAssignedTo] = useState<string | null>(content?.assigned_to ?? null)
  const [reviewerId, setReviewerId] = useState<string | null>(content?.reviewer_id ?? null)
  const [plannedAt, setPlannedAt] = useState<string | null>(content?.planned_at ?? null)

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

  const handlePlatformsChange = useCallback((next: Content['platforms']) => {
    setPlatforms(next)
    if (!next.includes(activePlatform as Content['platform'])) {
      setActivePlatform(next[0] ?? 'instagram')
    }
  }, [activePlatform])

  const handleActivePlatform = useCallback((value: string) => {
    setActivePlatform(value)
  }, [])

  const [showMediaBrowser, setShowMediaBrowser] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [busy, setBusy] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [approving, setApproving] = useState(false)
  const [approvalState, setApprovalState] = useState<{ name: string | null; at: string | null } | null>(null)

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
    setApproving(true)
    try {
      await approveContent(content.id)
      setStatus('approved')
      const me = members.find((m) => m.user_id === currentUserId)
      setApprovalState({ name: me?.display_name ?? null, at: new Date().toISOString() })
      toast('success', 'Content approved')
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to approve content')
      setApproving(false)
    }
  }, [content, currentUserId, members, toast])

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

  const handlePlannedAtChange = useCallback(
    async (iso: string | null) => {
      if (!content) return
      const previous = plannedAt
      setPlannedAt(iso)
      try {
        await updateContent(content.id, { planned_at: iso })
        toast('success', iso ? 'Planned date saved' : 'Planned date removed')
      } catch (err) {
        setPlannedAt(previous)
        toast('error', err instanceof Error ? err.message : 'Failed to save planned date')
      }
    },
    [content, plannedAt, toast],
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
        <p className="text-sm text-[var(--color-text-muted)]">{t('Create a workspace to get started.')}</p>
      </div>
    )
  }

  if (!content) {
    return (
      <div className="flex items-center justify-center py-16">
        <p className="text-sm text-[var(--color-text-muted)]">{t('Post not found.')}</p>
      </div>
    )
  }

  const canSubmit =
    (status === 'draft' || status === 'changes_requested') && (isManager || isAssigned)

  const canApprove =
    status === 'in_review' && (isManager || reviewerId === currentUserId)

  const approverName = approvalState?.name ?? content.approver_name ?? null
  const approvedAt = approvalState?.at ?? content.approved_at ?? null

  return (
    <div className="flex h-[calc(100dvh-3.5rem)] flex-col">
      <div className="flex min-h-0 flex-1">
        <div
          data-qa="editor-col"
          className="min-w-0 flex-1 overflow-y-auto border-r border-[var(--color-border)] bg-[var(--color-surface)] scrollbar-thin"
        >
          <StudioEditorPanel
            workspaceId={workspaceId}
            title={title}
            onTitleChange={setTitle}
            caption={caption}
            onCaptionChange={setCaption}
            platforms={platforms}
            onPlatformsChange={handlePlatformsChange}
            mediaUrls={mediaUrls}
            onAppendMedia={appendMedia}
            onRemoveMedia={removeMedia}
            onReorderMedia={reorderMedia}
            onOpenMediaBrowser={() => setShowMediaBrowser(true)}
            disabled={readOnly}
            assignmentSlot={
              <StudioAssignmentPanel
                assignedTo={assignedTo}
                onAssignedToChange={handleAssignmentChange}
                reviewerId={reviewerId}
                onReviewerChange={handleReviewerChange}
                plannedAt={plannedAt}
                onPlannedAtChange={handlePlannedAtChange}
                members={members}
                canEdit={isManager}
                disabled={readOnly}
              />
            }
          />
        </div>

        <StudioPreviewPanel
          platform={activePlatform}
          onPlatformChange={handleActivePlatform}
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
        canApprove={canApprove}
        approving={approving}
        status={status}
        approverName={approverName}
        approvedAt={approvedAt}
        onSaveDraft={handleSaveDraft}
        onSubmitForReview={handleSubmitForReview}
        onApprove={handleApprove}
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
        title={t('Delete this post?')}
        message={t('The post will be moved to trash. You can restore it within 30 days.')}
        confirmLabel={t('Delete')}
        loading={deleting}
      />
    </div>
  )
}
