'use client'

import { useState, useCallback, useEffect, useMemo, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { StudioHeader } from './StudioHeader'
import { getSocialState, retrySocialJob, scheduleSocialPost } from '@/lib/actions/social'
import { must } from '@/lib/action-result'
import { StudioEditorPanel } from './StudioEditorPanel'
import { StudioAssignmentPanel } from './StudioAssignmentPanel'
import { StudioPreviewPanel } from './StudioPreviewPanel'
import { StudioActionBar } from './StudioActionBar'
import { useMediaInfo } from './useMediaInfo'
import { ImageCropper } from './ImageCropper'
import { uploadToCloudinary } from '@/lib/cloudinary'
import { PrePublishCheck } from './PrePublishCheck'
import { checkChannel } from '@/lib/publish-check'
import { PlatformSettingsCard } from './PlatformSettingsCard'
import { PublishOptions, type PublishOpts } from './PublishOptions'
import { MediaBrowser } from '@/components/MediaBrowser'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { useToast } from '@/components/ui/Toast'
import { useAutosave } from '@/hooks/useAutosave'
import type { WorkspaceRole } from '@/types/roles'
import { useWorkspaceCaps } from '@/components/workspace/WorkspaceCaps'
import { updateContent, softDeleteContent, duplicateContent } from '@/lib/actions/content'
import { submitContentForReview, approveContent, requestContentChanges } from '@/lib/actions/content-workflow'
import { wsContentPath, wsPath } from '@/lib/workspace-paths'
import { MAX_IMAGES, isVideoUrl } from './StudioEditorPanel'
import type { Content, PlatformOption, PlatformOptions } from '@/types'
import type { MemberWithProfile } from '@/lib/actions/members'
import { useI18n } from '@/components/I18nProvider'
import { X, Loader2 } from 'lucide-react'
import { PlatformTile } from '@/components/platform-icons'
import { browserZone } from '@/lib/timezone'

function wsContentListPath(workspaceId: string | null | undefined) {
  return wsPath(workspaceId, 'content')
}

type ChannelRow = { network: string; jobId: string; status: 'queued' | 'working' | 'published' | 'failed'; error: string | null; at: string }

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
  currentUserId,
  members = [],
}: PostStudioProps) {
  const { t } = useI18n()
  const { can } = useWorkspaceCaps()
  const router = useRouter()
  const { toast } = useToast()

  const content = initialContent

  // Permissions drive the controls; the role only names them.
  const isManager = can('content_edit')
  const canApproveContent = can('content_approve')
  const canPublishContent = can('publish')
  const isAssigned = !!content && !!currentUserId && content.assigned_to === currentUserId
  const canEditPerm = isManager || isAssigned

  // Main post states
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
  const [publishingNow, setPublishingNow] = useState(false)
  const [publishBanner, setPublishBanner] = useState<{ kind: 'info' | 'success' | 'error'; text: string } | null>(null)
  /** Zone the schedule times are read in. Picked once and remembered on this device. */
  const [timezone, setTimezone] = useState(() => {
    try {
      return (typeof window !== 'undefined' && localStorage.getItem('marketos-tz')) || browserZone()
    } catch {
      return 'Africa/Cairo'
    }
  })
  const pickTimezone = useCallback((tz: string) => {
    setTimezone(tz)
    try { localStorage.setItem('marketos-tz', tz) } catch {}
  }, [])
  /** One row per channel after a publish or schedule, so each channel shows its own result. */
  const [channelRows, setChannelRows] = useState<ChannelRow[]>([])
  const [socialAccounts, setSocialAccounts] = useState<{ id: string; network: string; handle: string; status: string; publishBlock?: string | null }[]>([])
  useEffect(() => {
    if (!workspaceId) return
    getSocialState(workspaceId).then((r) => { if (r.ok) setSocialAccounts(r.data.accounts) }).catch(() => {})
  }, [workspaceId])
  const availablePlatforms = [...new Set(socialAccounts.filter((a) => a.status === 'active').map((a) => a.network))]
  const blockedPlatforms = [...new Set(socialAccounts.filter((a) => a.status === 'active' && a.publishBlock).map((a) => a.network))]
  const [platformOptions, setPlatformOptions] = useState<PlatformOptions>(content?.platform_options ?? {})
  /** The caption a channel will really get: its own text when customized, else the shared one. */
  const captionFor = useCallback((p: string) => { const c = platformOptions[p]?.caption; return typeof c === 'string' ? c : caption }, [platformOptions, caption])
  const isCustom = useCallback((p: string) => typeof platformOptions[p]?.caption === 'string', [platformOptions])
  const setCustom = useCallback((p: string, on: boolean) => {
    setPlatformOptions((prev) => {
      const next = { ...prev }
      const cur = { ...(next[p] ?? {}) }
      if (on) cur.caption = typeof cur.caption === 'string' ? cur.caption : caption
      else delete cur.caption
      if (Object.keys(cur).length) next[p] = cur; else delete next[p]
      return next
    })
  }, [caption])
  const setCaptionFor = useCallback((p: string, v: string) => {
    if (typeof platformOptions[p]?.caption === 'string') setPlatformOptions((prev) => ({ ...prev, [p]: { ...prev[p], caption: v } }))
    else setCaption(v)
  }, [platformOptions])
  const patchOption = useCallback((p: string, fn: (o: PlatformOption) => PlatformOption) => {
    setPlatformOptions((prev) => {
      const cur = fn({ ...(prev[p] ?? {}) })
      const next = { ...prev }
      if (cur.settings && !Object.keys(cur.settings).length) delete cur.settings
      if (!cur.firstComment) delete cur.firstComment
      if (Object.keys(cur).length) next[p] = cur; else delete next[p]
      return next
    })
  }, [])
  const [cropUrl, setCropUrl] = useState<string | null>(null)
  const [pubOpts, setPubOpts] = useState<PublishOpts>({ firstComment: '', story: false })
  const [mediaUrls, setMediaUrls] = useState<string[]>(content?.media_urls ?? [])
  const [status, setStatus] = useState<Content['status']>(content?.status ?? 'draft')
  const locked = status === 'published'
  const readOnly = !canEditPerm || locked
  const [assignedTo, setAssignedTo] = useState<string | null>(content?.assigned_to ?? null)
  const [reviewerId, setReviewerId] = useState<string | null>(content?.reviewer_id ?? null)
  const [plannedAt, setPlannedAt] = useState<string | null>(content?.planned_at ?? null)

  // View mode: 'editor' | 'preview' | 'split'
  const [viewMode, setViewMode] = useState<'editor' | 'preview' | 'split'>('split')
  // Preview theme: 'light' | 'dark'
  const [previewTheme, setPreviewTheme] = useState<'light' | 'dark'>('dark')

  // Lightbox Modal state
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null)

  // Media management ref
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
        toast('error', `You can add up to ${MAX_IMAGES} media items to a post`)
      }
      if (merged.length !== current.length) setMediaUrls(merged)
    },
    [toast],
  )

  const mediaInfo = useMediaInfo(mediaUrls)
  const replaceMedia = useCallback((from: string, to: string) => {
    setMediaUrls((prev) => prev.map((u) => (u === from ? to : u)))
  }, [])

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

  const handlePlatformsChange = useCallback(
    (next: Content['platforms']) => {
      setPlatforms(next)
      if (!next.includes(activePlatform as Content['platform'])) {
        setActivePlatform(next[0] ?? 'instagram')
      }
    },
    [activePlatform],
  )

  const handleActivePlatform = useCallback((value: string) => {
    setActivePlatform(value)
  }, [])

  // Modals & UI flags
  const [showMediaBrowser, setShowMediaBrowser] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [busy, setBusy] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [approving, setApproving] = useState(false)
  const [duplicating, setDuplicating] = useState(false)
  const [approvalState, setApprovalState] = useState<{ name: string | null; at: string | null } | null>(null)

  const currentData = useMemo(
    () => ({ title, caption, platforms, mediaUrls, platformOptions }),
    [title, caption, platforms, mediaUrls, platformOptions],
  )

  // Cloud Autosave
  const handleSave = useCallback(
    async (data: typeof currentData) => {
      if (!content || locked) return
      const trimmed: Partial<Content> = {}
      if (data.title !== content.title) trimmed.title = data.title
      if (data.caption !== content.caption) trimmed.caption = data.caption
      if (JSON.stringify(data.platforms) !== JSON.stringify(content.platforms ?? [])) {
        trimmed.platforms = data.platforms.length ? data.platforms : content.platform ? [content.platform] : []
      }
      if (JSON.stringify(data.mediaUrls) !== JSON.stringify(content.media_urls)) {
        trimmed.media_urls = data.mediaUrls
      }
      if (JSON.stringify(data.platformOptions) !== JSON.stringify(content.platform_options ?? {})) trimmed.platform_options = data.platformOptions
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
      toast('error', t('Failed to save'))
      setBusy(false)
      return false
    }
    return true
  }, [content, currentData, handleSave, t, toast])

  const handleSaveDraft = useCallback(async () => {
    if (!content) return
    setBusy(true)
    try {
      await handleSave(currentData)
      if (isManager && content.status !== 'draft' && content.status !== 'published') {
        await updateContent(content.id, { status: 'draft' })
        setStatus('draft')
      }
      toast('success', t('Draft saved successfully'))
      router.push(wsContentListPath(workspaceId))
    } catch {
      toast('error', t('Failed to save'))
      setBusy(false)
    }
  }, [content, currentData, handleSave, isManager, router, t, toast, workspaceId])

  // Keyboard shortcut: Ctrl+S / Cmd+S to save draft
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault()
        saveFields().then((ok) => {
          if (ok) toast('success', t('Changes saved'))
        })
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [saveFields, t, toast])

  const handleSubmitForReview = useCallback(async () => {
    if (!content) return
    const ok = await saveFields()
    if (!ok) return
    setSubmitting(true)
    try {
      await submitContentForReview(content.id)
      setStatus('in_review')
      toast('success', t('Submitted for review'))
      router.push(wsContentListPath(workspaceId))
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('Failed to submit for review'))
      setSubmitting(false)
    }
  }, [content, saveFields, router, t, toast, workspaceId])

  const handleApprove = useCallback(async () => {
    if (!content) return
    setApproving(true)
    try {
      await approveContent(content.id)
      setStatus('approved')
      const me = members.find((m) => m.user_id === currentUserId)
      setApprovalState({ name: me?.display_name ?? null, at: new Date().toISOString() })
      toast('success', t('Content approved'))
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('Failed to approve content'))
      setApproving(false)
    }
  }, [content, currentUserId, members, t, toast])

  const handleRequestChanges = useCallback(
    async (notes: string) => {
      if (!content) return
      try {
        await requestContentChanges(content.id, notes)
        setStatus('changes_requested')
        toast('success', t('Changes requested'))
        router.push(wsContentListPath(workspaceId))
      } catch (err) {
        toast('error', err instanceof Error ? err.message : t('Failed to request changes'))
      }
    },
    [content, router, t, toast, workspaceId],
  )

  const handleDuplicate = useCallback(async () => {
    if (!content || !workspaceId) return
    setDuplicating(true)
    try {
      const copy = must(await duplicateContent(content.id))
      toast('success', t('Post duplicated'))
      router.push(wsContentPath(workspaceId, copy.id))
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('Failed to duplicate post'))
      setDuplicating(false)
    }
  }, [content, router, t, toast, workspaceId])

  const handleAssignmentChange = useCallback(
    async (userId: string | null) => {
      if (!content) return
      setAssignedTo(userId)
      try {
        await updateContent(content.id, { assigned_to: userId })
        toast('success', userId ? t('Post assigned') : t('Post unassigned'))
      } catch (err) {
        setAssignedTo(content.assigned_to)
        toast('error', err instanceof Error ? err.message : t('Failed to update assignment'))
      }
    },
    [content, t, toast],
  )

  const handleReviewerChange = useCallback(
    async (userId: string | null) => {
      if (!content) return
      setReviewerId(userId)
      try {
        await updateContent(content.id, { reviewer_id: userId })
        toast('success', userId ? t('Reviewer assigned') : t('Reviewer removed'))
      } catch (err) {
        setReviewerId(content.reviewer_id)
        toast('error', err instanceof Error ? err.message : t('Failed to update reviewer'))
      }
    },
    [content, t, toast],
  )

  const handlePlannedAtChange = useCallback(
    async (iso: string | null) => {
      if (!content) return
      const previous = plannedAt
      setPlannedAt(iso)
      try {
        await updateContent(content.id, { planned_at: iso })
        toast('success', iso ? t('Planned date saved') : t('Planned date removed'))
      } catch (err) {
        setPlannedAt(previous)
        toast('error', err instanceof Error ? err.message : t('Failed to save planned date'))
      }
    },
    [content, plannedAt, t, toast],
  )

  const handleDelete = useCallback(async () => {
    if (!content) return
    try {
      setDeleting(true)
      await softDeleteContent(content.id)
      toast('success', t('Post deleted'), {
        label: t('Undo'),
        onClick: () => router.push(wsContentListPath(workspaceId)),
      })
      router.push(wsContentListPath(workspaceId))
    } catch {
      toast('error', t('Failed to delete post'))
      setDeleting(false)
    }
  }, [content, router, t, toast, workspaceId])

  if (!workspaceId) {
    return (
      <div className="flex items-center justify-center py-24">
        <p className="text-sm text-[var(--color-text-muted)]">{t('Create a workspace to get started.')}</p>
      </div>
    )
  }

  if (!content) {
    return (
      <div className="flex items-center justify-center py-24">
        <p className="text-sm text-[var(--color-text-muted)]">{t('Post not found.')}</p>
      </div>
    )
  }

  const canSubmit =
    (status === 'draft' || status === 'changes_requested') && (isManager || isAssigned)

  const canApprove =
    status === 'in_review' && (canApproveContent || reviewerId === currentUserId)

  const approverName = approvalState?.name ?? content.approver_name ?? null
  const approvedAt = approvalState?.at ?? content.approved_at ?? null

  // Brand name from user / workspace
  const me = members.find((m) => m.user_id === currentUserId)
  const publishAccounts = platforms
    .map((p) => socialAccounts.find((a) => a.network === p && a.status === 'active'))
    .filter((a): a is NonNullable<typeof a> => !!a)
  const channelChecks = platforms.map((p) => {
    const acc = socialAccounts.find((a) => a.network === p && a.status === 'active')
    return checkChannel({
      platform: p, caption: captionFor(p), videos: mediaUrls.filter(isVideoUrl).length, images: mediaUrls.filter((u) => !isVideoUrl(u)).length,
      files: mediaUrls.map((u) => mediaInfo[u]).filter((m): m is NonNullable<typeof m> => !!m),
      option: platformOptions[p], connected: !!acc, blockReason: acc?.publishBlock ?? null, sharedFirstComment: pubOpts.firstComment,
    })
  })
  const badChannels = channelChecks.filter((c) => !c.ready)
  const publishDisabledReason = socialAccounts.every((a) => a.status !== 'active')
    ? t('Connect an account first')
    : publishAccounts.length === 0
      ? t('Select a connected channel first')
      : badChannels.length > 0
        ? t('Fix the channels marked Needs attention first')
        : null
  const handlePublish = async () => {
    if (publishAccounts.length === 0 || badChannels.length > 0 || publishingNow) return
    const netNames = publishAccounts.map((a) => a.network.charAt(0).toUpperCase() + a.network.slice(1)).join(', ')
    setPublishingNow(true)
    setPublishBanner({ kind: 'info', text: `${t('Publishing to')} ${netNames}…` })
    try {
      const rows: ChannelRow[] = []
      for (const acc of publishAccounts) {
        const own = typeof platformOptions[acc.network]?.scheduledAt === 'string' ? (platformOptions[acc.network]!.scheduledAt as string) : null
        const target = own || plannedAt
        const later = !!target && new Date(target).getTime() > Date.now() + 2 * 60_000
        const scheduledFor = later ? (target as string) : new Date().toISOString()
        const scheduled = await scheduleSocialPost(workspaceId, { accountId: acc.id, text: captionFor(acc.network), scheduledFor, mediaUrls: mediaUrls.filter((u) => u.startsWith('/uploads/')), contentId: content?.id, options: { firstComment: (platformOptions[acc.network]?.firstComment || pubOpts.firstComment).trim() || undefined, story: pubOpts.story || undefined, settings: platformOptions[acc.network]?.settings } })
        if (!scheduled.ok) {
          toast('error', scheduled.error)
          setPublishBanner({ kind: 'error', text: scheduled.error || t('Publishing failed') })
          setChannelRows([...rows])
          // The connection may have changed since this editor loaded (e.g. disconnected in another tab): resync so stale channels disappear.
          getSocialState(workspaceId).then((r) => { if (r.ok) setSocialAccounts(r.data.accounts) }).catch(() => {})
          return
        }
        rows.push({ network: acc.network, jobId: scheduled.data.id, status: later ? 'queued' : 'working', error: null, at: scheduledFor })
      }
      setChannelRows([...rows])
      if (!rows.some((r) => r.status === 'working')) {
        setStatus('scheduled')
        toast('success', t('Post scheduled'))
        setPublishBanner({ kind: 'success', text: t('Post scheduled') })
        router.refresh()
        return
      }
      for (let i = 0; i < 24 && rows.some((r) => r.status === 'working'); i++) {
        await new Promise((r) => setTimeout(r, 5000))
        const str = await getSocialState(workspaceId)
        if (!str.ok) continue
        for (const row of rows) {
          if (row.status !== 'working') continue
          const job = str.data.jobs.find((x) => x.id === row.jobId)
          if (!job) continue
          if (job.status === 'published') row.status = 'published'
          else if (job.status === 'failed') { row.status = 'failed'; row.error = job.error || t('Publishing failed') }
        }
        setChannelRows([...rows])
      }
      const failed = rows.filter((r) => r.status === 'failed')
      const done = rows.filter((r) => r.status === 'published')
      if (failed.length) {
        setStatus(done.length ? 'published' : 'failed')
        setPublishBanner({ kind: 'error', text: `${t('Failed on')} ${failed.map((r) => r.network).join(', ')}` })
        toast('error', failed[0].error || t('Publishing failed'))
      } else if (done.length === rows.length) {
        setStatus('published')
        toast('success', t('Published'))
        setPublishBanner({ kind: 'success', text: `${t('Published to')} ${netNames}` })
      } else {
        setPublishBanner({ kind: 'info', text: t('Still publishing. Watch the channel status below.') })
      }
      router.refresh()
    } catch (e) {
      const msg = e instanceof Error ? e.message : t('Publishing failed')
      toast('error', msg)
      setPublishBanner({ kind: 'error', text: msg })
    } finally {
      setPublishingNow(false)
      setTimeout(() => setPublishBanner((b) => (b && b.kind !== 'error' ? null : b)), 10000)
    }
  }
  /** Retry one failed channel. The job is reused, so nothing is published twice. */
  const retryChannel = async (row: ChannelRow) => {
    if (!workspaceId) return
    setChannelRows((prev) => prev.map((r) => (r.network === row.network ? { ...r, status: 'working', error: null } : r)))
    const res = await retrySocialJob(workspaceId, row.jobId)
    if (!res.ok) {
      toast('error', res.error)
      setChannelRows((prev) => prev.map((r) => (r.network === row.network ? { ...r, status: 'failed', error: res.error } : r)))
      return
    }
    for (let i = 0; i < 24; i++) {
      await new Promise((r) => setTimeout(r, 5000))
      const str = await getSocialState(workspaceId)
      if (!str.ok) continue
      const job = str.data.jobs.find((x) => x.id === row.jobId)
      if (!job) continue
      if (job.status === 'published') {
        setChannelRows((prev) => prev.map((r) => (r.network === row.network ? { ...r, status: 'published', error: null } : r)))
        toast('success', t('Published'))
        return
      }
      if (job.status === 'failed') {
        setChannelRows((prev) => prev.map((r) => (r.network === row.network ? { ...r, status: 'failed', error: job.error || t('Publishing failed') } : r)))
        return
      }
    }
  }
  const brandName = me?.display_name || 'MarketOS'
  const brandHandle = brandName.toLowerCase().replace(/[^a-z0-9_]/g, '')

  return (
    <div className="flex h-[calc(100dvh-3.5rem)] flex-col bg-[var(--color-page)]">
      {/* Studio Header */}
      <StudioHeader
        title={title}
        onTitleChange={setTitle}
        status={status}
        saveStatus={saveStatus}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onBack={() => router.push(wsContentListPath(workspaceId))}
        onSaveDraft={handleSaveDraft}
        onSubmitForReview={handleSubmitForReview}
        onPublish={handlePublish}
        publishing={publishingNow}
        canPublish={canPublishContent && status !== 'published'}
        publishLabel={publishingNow ? t('Publishing…') : plannedAt && status !== 'published' ? t('Schedule') : undefined}
        publishDisabledReason={publishDisabledReason}
        onApprove={handleApprove}
        onRequestChanges={handleRequestChanges}
        onDuplicate={handleDuplicate}
        onDelete={() => setConfirmDelete(true)}
        canManage={canEditPerm}
        canSubmit={canSubmit}
        canApprove={canApprove}
        submitting={submitting}
        approving={approving}
        busy={busy}
        duplicating={duplicating}
      />

      {publishBanner && (
        <div
          role={publishBanner.kind === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          className={`flex shrink-0 items-center justify-center gap-2 border-b px-4 py-2 text-xs font-semibold ${
            publishBanner.kind === 'error'
              ? 'border-[var(--color-danger)]/40 bg-[var(--color-danger)]/10 text-[var(--color-danger)]'
              : publishBanner.kind === 'success'
                ? 'border-[var(--color-success)]/40 bg-[var(--color-success)]/10 text-[var(--color-success)]'
                : 'border-[var(--color-primary)]/30 bg-[var(--color-primary-light)] text-[var(--color-primary)]'
          }`}
        >
          {publishBanner.kind === 'info' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          <span>{publishBanner.text}</span>
          <button
            type="button"
            onClick={() => setPublishBanner(null)}
            aria-label={t('Dismiss')}
            className="ms-2 rounded-md p-0.5 opacity-70 transition-opacity hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {channelRows.length > 0 && (
        <div data-qa="channel-status" className="flex shrink-0 flex-wrap items-center gap-2 border-b border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2">
          {channelRows.map((r) => {
            const label = r.status === 'queued' ? t('Scheduled') : r.status === 'working' ? t('Publishing…') : r.status === 'published' ? t('Published') : t('Failed')
            const tone = r.status === 'published' ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : r.status === 'failed' ? 'bg-[var(--color-danger)]/15 text-[var(--color-danger)]' : r.status === 'queued' ? 'bg-[var(--color-primary)]/15 text-[var(--color-primary)]' : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)]'
            return (
              <div key={r.network} data-qa={`channel-status-${r.network}`} className="flex items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-page)] px-2.5 py-1 text-[11px]">
                <PlatformTile platform={r.network as Content['platform']} className="h-3.5 w-3.5 rounded-[3px]" />
                <span className="font-semibold capitalize text-[var(--color-text-primary)]">{r.network}</span>
                <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${tone}`}>{label}</span>
                {r.error && <span className="max-w-[16rem] truncate text-[var(--color-danger)]" title={r.error}>{r.error}</span>}
                {r.status === 'failed' && (
                  <button type="button" onClick={() => void retryChannel(r)} data-qa={`channel-retry-${r.network}`} className="rounded-full bg-[var(--color-primary)] px-2 py-0.5 text-[10px] font-semibold text-white">{t('Retry')}</button>
                )}
              </div>
            )
          })}
          <button type="button" onClick={() => setChannelRows([])} className="ms-auto rounded-md px-1 text-[11px] text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]">{t('Dismiss')}</button>
        </div>
      )}

      {/* Studio Body: Split, Editor only, or Preview only */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Editor Column: ~50% width in split mode, scrollable */}
        <div
          data-qa="editor-col"
          className={`min-w-0 flex-1 overflow-y-auto scrollbar-thin transition-all ${
            viewMode === 'preview' ? 'hidden' : 'block'
          } ${
            viewMode === 'split'
              ? 'lg:w-1/2 lg:flex-none'
              : 'w-full'
          }`}
        >
          <div className="px-4 pt-3"><PublishOptions value={pubOpts} onChange={setPubOpts} platforms={platforms} hasMedia={mediaUrls.length > 0} disabled={readOnly} /></div>
          <StudioEditorPanel
            workspaceId={workspaceId}
            availablePlatforms={availablePlatforms}
            blockedPlatforms={blockedPlatforms}
            accounts={socialAccounts}
            title={title}
            onTitleChange={setTitle}
            caption={captionFor(activePlatform)}
            onCaptionChange={(v) => setCaptionFor(activePlatform, v)}
            customized={isCustom(activePlatform)}
            onCustomizedChange={(on) => setCustom(activePlatform, on)}
            captionOf={captionFor}
            customPlatforms={Object.keys(platformOptions).filter((p) => typeof platformOptions[p]?.caption === 'string')}
            platforms={platforms}
            onPlatformsChange={handlePlatformsChange}
            activePreviewPlatform={availablePlatforms.includes(activePlatform) ? activePlatform : (availablePlatforms[0] ?? activePlatform)}
            onActivePreviewPlatformChange={handleActivePlatform}
            mediaUrls={mediaUrls}
            onAppendMedia={appendMedia}
            onRemoveMedia={removeMedia}
            onReorderMedia={reorderMedia}
            mediaInfo={mediaInfo}
            onCropMedia={setCropUrl}
            onOpenMediaBrowser={() => setShowMediaBrowser(true)}
            onPreviewMedia={(url) => setLightboxUrl(url)}
            reviewNotes={content.status === 'changes_requested' ? content.review_notes : null}
            contentId={content.id}
            disabled={readOnly}
            settingsSlot={
              platforms.includes(activePlatform as Content['platform']) ? (
                <PlatformSettingsCard
                  platform={activePlatform}
                  option={platformOptions[activePlatform]}
                  hasVideo={mediaUrls.some(isVideoUrl)}
                  hasMedia={mediaUrls.length > 0}
                  videoUrl={mediaUrls.find(isVideoUrl)}
                  videoInfo={mediaInfo[mediaUrls.find(isVideoUrl) ?? '']}
                  disabled={readOnly}
                  onSetting={(k, v) => patchOption(activePlatform, (o) => { const st = { ...(o.settings ?? {}) }; if (v === null) delete st[k]; else st[k] = v; return { ...o, settings: st } })}
                  onFirstComment={(v) => patchOption(activePlatform, (o) => ({ ...o, firstComment: v }))}
                  timezone={timezone}
                  onScheduledAt={(iso) => patchOption(activePlatform, (o) => ({ ...o, scheduledAt: iso }))}
                />
              ) : null
            }
            checkSlot={<PrePublishCheck checks={channelChecks} active={activePlatform} onPick={handleActivePlatform} />}
            assignmentSlot={
              <StudioAssignmentPanel
                assignedTo={assignedTo}
                onAssignedToChange={handleAssignmentChange}
                reviewerId={reviewerId}
                onReviewerChange={handleReviewerChange}
                plannedAt={plannedAt}
                proposedDate={!canPublishContent}
                onPlannedAtChange={handlePlannedAtChange}
                timezone={timezone}
                onTimezoneChange={pickTimezone}
                members={members}
                canEdit={canPublishContent}
                disabled={readOnly}
              />
            }
          />
        </div>

        {/* Live Simulation Preview Column: ~50% width in split mode, sticky */}
        <div
          className={`min-w-0 flex-1 overflow-hidden transition-all ${
            viewMode === 'editor' ? 'hidden' : 'block'
          } ${
            viewMode === 'split'
              ? 'hidden lg:block lg:w-1/2 lg:flex-none sticky top-0 h-full'
              : 'w-full'
          }`}
        >
          <StudioPreviewPanel
            availablePlatforms={availablePlatforms}
            platform={availablePlatforms.includes(activePlatform) ? activePlatform : (availablePlatforms[0] ?? activePlatform)}
            onPlatformChange={handleActivePlatform}
            title={title}
            caption={captionFor(availablePlatforms.includes(activePlatform) ? activePlatform : (availablePlatforms[0] ?? activePlatform))}
            mediaUrls={mediaUrls}
            selectedPlatforms={platforms}
            previewTheme={previewTheme}
            onToggleTheme={() => setPreviewTheme(previewTheme === 'dark' ? 'light' : 'dark')}
            brandName={brandName}
            brandHandle={brandHandle}
          />
        </div>
      </div>

      {/* Docked Action Bar (visible on mobile / small screens where top bar is compact) */}
      <div className="lg:hidden">
        <StudioActionBar
          saveStatus={saveStatus}
          busy={busy}
          canManage={canEditPerm}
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
          onRequestChanges={handleRequestChanges}
          onDelete={() => setConfirmDelete(true)}
        />
      </div>

      {cropUrl && (
        <ImageCropper
          url={cropUrl}
          onClose={() => setCropUrl(null)}
          onApply={async (file) => {
            const r = await uploadToCloudinary(file, 'post')
            replaceMedia(cropUrl, r.url)
            setCropUrl(null)
            toast('success', t('Image cropped'))
          }}
        />
      )}

      {/* Media Browser Modal */}
      {showMediaBrowser && (
        <MediaBrowser
          workspaceId={workspaceId}
          selectedUrls={mediaUrls}
          onAttach={appendMedia}
          onClose={() => setShowMediaBrowser(false)}
        />
      )}

      {/* Lightbox Modal */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-md"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer"
            aria-label={t('Close')}
          >
            <X className="h-5 w-5" />
          </button>
          <div
            className="relative max-h-[90vh] max-w-[90vw] overflow-hidden rounded-2xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={lightboxUrl} alt="" className="max-h-[85vh] max-w-[85vw] object-contain" />
          </div>
        </div>
      )}

      {/* Confirm Deletion Dialog */}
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
