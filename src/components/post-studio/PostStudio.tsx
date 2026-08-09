'use client'

import { useState, useCallback, useEffect, useMemo, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, AlertCircle, CheckCircle, RefreshCw, ExternalLink, Eye } from 'lucide-react'
import { StudioSettingsPanel } from './StudioSettingsPanel'
import { StudioEditorPanel } from './StudioEditorPanel'
import { StudioPreviewPanel } from './StudioPreviewPanel'
import { StudioActionBar } from './StudioActionBar'
import { MediaBrowser } from '@/components/MediaBrowser'
import { StatusBadge } from '@/components/StatusBadge'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { useToast } from '@/components/ui/Toast'
import { useAutosave } from '@/hooks/useAutosave'
import type { WorkspaceRole } from '@/types/roles'
import { updateContent, softDeleteContent } from '@/lib/actions/content'
import { getPublishLogsForContent, publishSingleItem, getConnectedAccounts } from '@/lib/actions/publishing'
import { validateContentLength } from '@/lib/meta/client'
import { getPlatformLabel } from '@/components/PlatformSelector'
import { wsPath } from '@/lib/workspace-paths'
import { MAX_IMAGES } from './StudioEditorPanel'
import type { Content, PublishLog, ConnectedAccount } from '@/types'

const validPlatforms: Content['platform'][] = ['instagram', 'facebook', 'x', 'tiktok']
const validStatuses: Content['status'][] = ['draft', 'scheduled', 'published']

function wsContentListPath(workspaceId: string | null | undefined) {
  return wsPath(workspaceId, 'content')
}

function isPlatform(v: string): v is Content['platform'] {
  return validPlatforms.includes(v as Content['platform'])
}
function isStatus(v: string): v is Content['status'] {
  return validStatuses.includes(v as Content['status'])
}

const X_TWEET_LIMIT = 280
const TIKTOK_VIDEO_EXT_REGEX = /\.(mp4|webm|mov|m4v)(\?|$)/i

function getPublishGate(
  platform: string,
  caption: string,
  mediaUrls: string[],
  action: 'publish' | 'schedule',
): string | null {
  const verb = action === 'publish' ? 'publish' : 'schedule'

  if (platform === 'x') {
    if (!caption.trim()) {
      return `Write a tweet before ${verb === 'publish' ? 'publishing' : 'scheduling'} to X.`
    }
    if (caption.length > X_TWEET_LIMIT) {
      return `Tweets are limited to ${X_TWEET_LIMIT} characters. Remove ${caption.length - X_TWEET_LIMIT} more to ${verb}.`
    }
    return null
  }

  if (platform === 'tiktok') {
    if (!mediaUrls || mediaUrls.length === 0 || !mediaUrls.some((u) => TIKTOK_VIDEO_EXT_REGEX.test(u))) {
      return `TikTok requires a video (MP4, WebM, MOV, or M4V) to ${verb}.`
    }
  }

  return null
}

interface PostStudioProps {
  workspaceId: string | null
  initialContent: Content | null
  role?: WorkspaceRole | null
  canPublish?: boolean
}

export function PostStudio({ workspaceId, initialContent, role, canPublish = false }: PostStudioProps) {
  const router = useRouter()
  const { toast } = useToast()
  const readOnly = role === 'employee'

  const content = initialContent

  const [title, setTitle] = useState(content?.title ?? '')
  const [caption, setCaption] = useState(content?.caption ?? '')
  const [platform, setPlatform] = useState<string>(content?.platform ?? 'instagram')
  const [status, setStatus] = useState<string>(content?.status ?? 'draft')
  const [scheduledAt, setScheduledAt] = useState(
    content?.scheduled_at ? new Date(content.scheduled_at).toISOString().slice(0, 16) : '',
  )
  const [mediaUrls, setMediaUrls] = useState<string[]>(content?.media_urls ?? [])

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

  const [publishLog, setPublishLog] = useState<PublishLog | null>(null)
  const [publishingNow, setPublishingNow] = useState(false)
  const [connectedAccounts, setConnectedAccounts] = useState<ConnectedAccount[]>([])
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!content) return
    getPublishLogsForContent(content.id).then((logs) => {
      if (logs.length > 0) setPublishLog(logs[0])
    }).catch(() => {})
  }, [content])

  useEffect(() => {
    if (!workspaceId || !canPublish) return
    getConnectedAccounts(workspaceId).then(setConnectedAccounts).catch(() => {})
  }, [workspaceId, canPublish])

  const currentData = useMemo(
    () => ({
      title,
      caption,
      platform,
      status,
      scheduledAt: scheduledAt || null,
      mediaUrls,
    }),
    [title, caption, platform, status, scheduledAt, mediaUrls],
  )

  const handleSave = useCallback(
    async (data: typeof currentData) => {
      if (!content) return
      const trimmed: Partial<Content> = {}
      if (data.title !== content.title) trimmed.title = data.title
      if (data.caption !== content.caption) trimmed.caption = data.caption
      if (data.platform !== content.platform && isPlatform(data.platform)) trimmed.platform = data.platform
      if (data.status !== content.status && isStatus(data.status)) trimmed.status = data.status
      const newScheduledAt = data.scheduledAt || null
      if (newScheduledAt !== content.scheduled_at) trimmed.scheduled_at = newScheduledAt
      if (JSON.stringify(data.mediaUrls) !== JSON.stringify(content.media_urls)) {
        trimmed.media_urls = data.mediaUrls
      }
      if (Object.keys(trimmed).length === 0) return
      await updateContent(content.id, trimmed)
    },
    [content],
  )

  const { status: saveStatus } = useAutosave({ data: currentData, onSave: handleSave, delay: 2000 })

  const saveWithStatus = useCallback(
    async (nextStatus: string) => {
      if (!content) return
      setBusy(true)
      try {
        await updateContent(content.id, { status: nextStatus as Content['status'] })
        setStatus(nextStatus)
        toast('success', nextStatus === 'scheduled' ? 'Post scheduled successfully' : 'Draft saved successfully')
        router.push(wsContentListPath(workspaceId))
      } catch {
        toast('error', 'Failed to save')
        setBusy(false)
      }
    },
    [
    content, router, toast, workspaceId,
  ],
  )

  const handleSchedule = useCallback(async () => {
    if (!scheduledAt) {
      toast('error', 'Pick a schedule time first')
      return
    }
    const xError = getPublishGate(platform, caption, mediaUrls, 'schedule')
    if (xError) {
      toast('error', xError)
      return
    }
    await saveWithStatus('scheduled')
  }, [scheduledAt, saveWithStatus, toast, platform, caption, mediaUrls])

  const handlePublishNow = useCallback(async () => {
    if (!content || !workspaceId) return
    const xError = getPublishGate(platform, caption, mediaUrls, 'publish')
    if (xError) {
      toast('error', xError)
      return
    }
    const lengthError = validateContentLength(platform, caption, title)
    if (lengthError) {
      toast('error', lengthError)
      return
    }
    setPublishingNow(true)
    try {
      await handleSave(currentData)
      await publishSingleItem(content.id, workspaceId)
      const log = await getPublishLogsForContent(content.id)
      if (log.length > 0) setPublishLog(log[0])
      setStatus('published')
      toast('success', 'Post published successfully')
      router.push(wsContentListPath(workspaceId))
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Failed to publish')
      const log = await getPublishLogsForContent(content.id)
      if (log.length > 0) setPublishLog(log[0])
    } finally {
      setPublishingNow(false)
    }
  }, [content, workspaceId, platform, caption, title, currentData, handleSave, router, toast, mediaUrls])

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
  }, [
    content, router, toast, workspaceId,
  ])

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

  const hasConnected = connectedAccounts.some((a) => a.status === 'connected')
  const canRunPublish = canPublish && hasConnected && (status === 'draft' || status === 'scheduled')

  const platformLabel = getPlatformLabel(platform)
  const publishHint = !canPublish
    ? 'Your plan does not include publishing. Upgrade to publish posts.'
    : !hasConnected
      ? `No connected ${platformLabel} account. Connect one in Settings to publish to ${platformLabel}.`
      : null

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

        <StatusBadge status={status} />

        {readOnly && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/20 px-2.5 py-0.5 text-xs font-medium text-[var(--color-warning)]">
            <Eye className="h-3 w-3" />
            Viewing as client
          </span>
        )}

        {publishLog && (
          <div className="flex items-center gap-1.5">
            {publishLog.status === 'published' && <CheckCircle className="h-3.5 w-3.5 text-[var(--color-success)]" />}
            {publishLog.status === 'failed' && <AlertCircle className="h-3.5 w-3.5 text-[var(--color-danger)]" />}
            {(publishLog.status === 'queued' || publishLog.status === 'publishing') && (
              <RefreshCw className="h-3.5 w-3.5 text-[var(--color-warning)] animate-spin" />
            )}
            <span className="text-xs text-[var(--color-text-muted)] capitalize">{publishLog.status}</span>
            {publishLog.platform_post_url && (
              <a
                href={publishLog.platform_post_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-0.5 text-xs text-[var(--color-primary)] hover:underline"
              >
                View post <ExternalLink className="h-3 w-3" />
              </a>
            )}
            {publishLog.status === 'failed' && publishLog.error_message && (
              <span className="text-xs text-[var(--color-danger)] ml-1" title={publishLog.error_message}>
                {publishLog.error_message.length > 40
                  ? publishLog.error_message.slice(0, 40) + '…'
                  : publishLog.error_message}
              </span>
            )}
          </div>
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
        <StudioSettingsPanel
          scheduledAt={scheduledAt}
          onScheduledAtChange={setScheduledAt}
          disabled={readOnly}
        />

        <main className="flex-1 overflow-y-auto border-r border-[var(--color-border)] scrollbar-thin">
          <StudioEditorPanel
            workspaceId={workspaceId}
            title={title}
            onTitleChange={setTitle}
            caption={caption}
            onCaptionChange={setCaption}
            platform={platform}
            mediaUrls={mediaUrls}
            onAppendMedia={appendMedia}
            onRemoveMedia={removeMedia}
            onReorderMedia={reorderMedia}
            onOpenMediaBrowser={() => setShowMediaBrowser(true)}
            disabled={readOnly}
          />
        </main>

        <StudioPreviewPanel
          platform={platform}
          onPlatformChange={setPlatform}
          title={title}
          caption={caption}
          mediaUrls={mediaUrls}
        />
      </div>

      <StudioActionBar
        saveStatus={saveStatus}
        busy={busy}
        canManage={!readOnly}
        canPublish={canRunPublish}
        publishingNow={publishingNow}
        publishHint={publishHint}
        publishHintHref={canPublish ? '/settings' : '/plans'}
        onSaveDraft={() => saveWithStatus('draft')}
        onSchedule={handleSchedule}
        onPublishNow={handlePublishNow}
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
