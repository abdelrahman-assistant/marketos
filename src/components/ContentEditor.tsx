'use client'

import { useState, useCallback, useRef, useEffect } from 'react'
import { Save, Trash2, ArrowLeft, AlertCircle, ClipboardList, Image as ImageIcon, X, Eye, Send, CheckCircle, ExternalLink, RefreshCw } from 'lucide-react'
import { PlatformSelector } from './PlatformSelector'
import { StatusBadge } from './StatusBadge'
import { AiToolbar } from './AiToolbar'
import { AiSuggestionDrawer } from './AiSuggestionDrawer'
import { MediaBrowser } from './MediaBrowser'
import { useAutosave } from '@/hooks/useAutosave'
import { useToast } from './ui/Toast'
import { Button } from './ui/Button'
import { updateContent, softDeleteContent } from '@/lib/actions/content'
import { getStrategy } from '@/lib/actions/strategy'
import { getCampaigns } from '@/lib/actions/campaign'
import { generateAiWithLimit } from '@/lib/actions/billing'
import { getPublishLogsForContent, publishSingleItem, getConnectedAccounts } from '@/lib/actions/publishing'
import type { Content, Campaign, PublishLog, ConnectedAccount } from '@/types'
import type { AiActionType } from '@/lib/ai/types'

const statuses = ['idea', 'draft', 'ready', 'scheduled', 'published', 'archived']
const validPlatforms: Content['platform'][] = ['instagram', 'facebook', 'linkedin', 'tiktok', 'x', 'threads']
const validStatuses: Content['status'][] = ['idea', 'draft', 'ready', 'scheduled', 'published', 'archived']

function isPlatform(v: string): v is Content['platform'] {
  return validPlatforms.includes(v as Content['platform'])
}
function isStatus(v: string): v is Content['status'] {
  return validStatuses.includes(v as Content['status'])
}

interface ContentEditorProps {
  content: Content
  workspaceId: string
  readOnly?: boolean
  canPublish?: boolean
  onBack?: () => void
  onDelete: (id: string) => void
  onUpdate: (id: string, updates: Partial<Content>) => void
  onRestore: (id: string) => Promise<void>
}

export function ContentEditor({ content, workspaceId, readOnly = false, canPublish = false, onBack, onDelete, onUpdate, onRestore }: ContentEditorProps) {
  const [title, setTitle] = useState(content.title)
  const [caption, setCaption] = useState(content.caption)
  const [platform, setPlatform] = useState<string>(content.platform)
  const [status, setStatus] = useState<string>(content.status)
  const [scheduledAt, setScheduledAt] = useState(
    content.scheduled_at
      ? new Date(content.scheduled_at).toISOString().slice(0, 16)
      : '',
  )
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [campaignId, setCampaignId] = useState<string>(content.campaign_id || '')
  const [mediaUrls, setMediaUrls] = useState<string[]>(content.media_urls || [])
  const [showMediaBrowser, setShowMediaBrowser] = useState(false)

  const [publishLog, setPublishLog] = useState<PublishLog | null>(null)
  const [publishingNow, setPublishingNow] = useState(false)
  const [connectedAccounts, setConnectedAccounts] = useState<ConnectedAccount[]>([])
  const [aiLoading, setAiLoading] = useState<AiActionType | null>(null)
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([])
  const [aiError, setAiError] = useState<string | null>(null)
  const [aiActionType, setAiActionType] = useState<AiActionType | null>(null)
  const isLoadingRef = useRef(false)
  const brandContextRef = useRef('')

  const { toast } = useToast()

  useEffect(() => {
    getPublishLogsForContent(content.id).then((logs) => {
      if (logs.length > 0) setPublishLog(logs[0])
    }).catch(() => {})
    if (canPublish) {
      getConnectedAccounts(workspaceId).then(setConnectedAccounts).catch(() => {})
    }
  }, [content.id, workspaceId, canPublish])

  useEffect(() => {
    getStrategy(workspaceId).then((strategy) => {
      if (strategy && strategy.is_complete) {
        const goals = strategy.goals as Record<string, string> | null
        const audience = strategy.audience as Record<string, string> | null
        const voice = strategy.brand_voice as Record<string, unknown> | null
        const parts: string[] = []
        if (strategy.brand_name) parts.push(`Brand: ${strategy.brand_name}`)
        if (strategy.industry) parts.push(`Industry: ${strategy.industry}`)
        if (strategy.description) parts.push(`About: ${strategy.description}`)
        if (goals?.primary) parts.push(`Goal: ${goals.primary}`)
        if (audience?.demographics) parts.push(`Audience: ${audience.demographics}`)
        if (audience?.painPoints) parts.push(`Pain Points: ${audience.painPoints}`)
        if (voice?.tone) parts.push(`Tone: ${voice.tone as string}`)
        if (voice?.values && Array.isArray(voice.values)) {
          parts.push(`Values: ${(voice.values as string[]).join(', ')}`)
        }
        brandContextRef.current = parts.join('\n')
      } else {
        brandContextRef.current = ''
      }
    }).catch(() => {
      brandContextRef.current = ''
    })
    if (workspaceId) {
      getCampaigns(workspaceId).then(setCampaigns).catch(() => {})
    }
  }, [workspaceId])

  const currentData = { title, caption, platform, status, scheduledAt: scheduledAt || null, campaignId, mediaUrls }

  const handleSave = useCallback(
    async (data: typeof currentData) => {
      const trimmed: Partial<Content> = {}
      if (data.title !== content.title) trimmed.title = data.title
      if (data.caption !== content.caption) trimmed.caption = data.caption
      if (data.platform !== content.platform && isPlatform(data.platform)) trimmed.platform = data.platform
      if (data.status !== content.status && isStatus(data.status)) trimmed.status = data.status
      const newScheduledAt = data.scheduledAt || null
      if (newScheduledAt !== content.scheduled_at) trimmed.scheduled_at = newScheduledAt
      const newCampaignId = data.campaignId || null
      if (newCampaignId !== content.campaign_id) trimmed.campaign_id = newCampaignId
      if (data.mediaUrls !== content.media_urls) trimmed.media_urls = data.mediaUrls
      if (Object.keys(trimmed).length === 0) return
      await updateContent(content.id, trimmed)
      onUpdate(content.id, trimmed)
    },
    [content.id, content.title, content.caption, content.platform, content.status, content.scheduled_at, content.campaign_id, content.media_urls, onUpdate],
  )

  const { status: saveStatus } = useAutosave({ data: currentData, onSave: handleSave, delay: 2000 })

  const handleAiAction = useCallback(async (actionType: AiActionType) => {
    if (isLoadingRef.current) return
    isLoadingRef.current = true
    setAiLoading(actionType)
    setAiError(null)
    setAiSuggestions([])
    setAiActionType(actionType)

    try {
      const { output, error, quota } = await generateAiWithLimit({
        brandContext: brandContextRef.current,
        contentDraft: caption,
        title,
        platform,
        actionType,
        workspaceId,
      })
      if (error) {
        setAiError(error)
        if (!quota.allowed) {
          toast('error', `AI limit reached (${quota.remaining}/${quota.limit} today). Upgrade at Settings.`)
        }
      } else if (output) {
        setAiSuggestions(output.suggestions)
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI is unavailable. Try again later.')
    } finally {
      isLoadingRef.current = false
      setAiLoading(null)
    }
  }, [caption, title, platform, toast])

  const handleSelectSuggestion = useCallback((text: string) => {
    if (aiActionType === 'hashtags') {
      const existing = caption.trim()
      setCaption(existing + `\n\n${text}`)
    } else if (aiActionType === 'hook') {
      setCaption(`${text}\n\n${caption}`)
    } else {
      setCaption(text)
    }
    setAiActionType(null)
    setAiSuggestions([])
    setAiError(null)
  }, [caption, aiActionType])

  const handleDelete = async () => {
    try {
      setDeleting(true)
      await softDeleteContent(content.id)
      onDelete(content.id)
      toast('success', 'Post deleted', {
        label: 'Undo',
        onClick: () => onRestore(content.id),
      })
    } catch {
      toast('error', 'Failed to delete post')
    } finally {
      setDeleting(false)
    }
  }

  const handleCloseAi = useCallback(() => {
    setAiActionType(null)
    setAiSuggestions([])
    setAiError(null)
    setAiLoading(null)
  }, [])

  const captionId = `caption-${content.id}`

  return (
    <div className="flex flex-col h-full">
      {readOnly && (
        <div className="flex items-center gap-1.5 px-2 py-1 rounded-[var(--radius-md)] bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/20 text-xs text-[var(--color-warning)] font-medium w-fit mb-4">
          <Eye className="h-3.5 w-3.5" />
          Viewing as client
        </div>
      )}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          {onBack && (
            <button
              onClick={onBack}
              className="lg:hidden cursor-pointer text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
          )}
          <StatusBadge status={status} />
          {publishLog && (
            <div className="flex items-center gap-1.5">
              {publishLog.status === 'published' && <CheckCircle className="h-3.5 w-3.5 text-[var(--color-success)]" />}
              {publishLog.status === 'failed' && <AlertCircle className="h-3.5 w-3.5 text-[var(--color-danger)]" />}
              {(publishLog.status === 'queued' || publishLog.status === 'publishing') && <RefreshCw className="h-3.5 w-3.5 text-[var(--color-warning)] animate-spin" />}
              <span className="text-xs text-[var(--color-text-muted)] capitalize">{publishLog.status}</span>
              {publishLog.platform_post_url && (
                <a href={publishLog.platform_post_url} target="_blank" rel="noopener noreferrer"
                  className="text-xs text-[var(--color-primary)] hover:underline flex items-center gap-0.5">
                  View post <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {publishLog.status === 'failed' && publishLog.error_message && (
                <span className="text-xs text-[var(--color-danger)] ml-1" title={publishLog.error_message}>
                  {publishLog.error_message.length > 40 ? publishLog.error_message.slice(0, 40) + '…' : publishLog.error_message}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          {!readOnly && (
            <>
              {(status === 'ready' || status === 'scheduled') && canPublish && connectedAccounts.some((a) => a.status === 'connected') && (
                <Button variant="primary" loading={publishingNow} onClick={async () => {
                  setPublishingNow(true)
                  try {
                    await publishSingleItem(content.id, workspaceId)
                    const log = await getPublishLogsForContent(content.id)
                    if (log.length > 0) setPublishLog(log[0])
                    toast('success', 'Published successfully')
                    setStatus('published')
                  } catch (e) {
                    toast('error', e instanceof Error ? e.message : 'Failed to publish')
                    const log = await getPublishLogsForContent(content.id)
                    if (log.length > 0) setPublishLog(log[0])
                  } finally {
                    setPublishingNow(false)
                  }
                }}>
                  <Send className="h-4 w-4" />
                  Publish now
                </Button>
              )}
              <div className="flex items-center gap-1.5 text-xs">
                {saveStatus === 'saving' && (
                  <span className="text-[var(--color-text-muted)] flex items-center gap-1">
                    <Save className="h-3 w-3 animate-pulse" />
                    Saving...
                  </span>
                )}
                {saveStatus === 'saved' && (
                  <span className="text-[var(--color-success)]">Saved</span>
                )}
                {saveStatus === 'error' && (
                  <span className="text-[var(--color-danger)] flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    Save failed
                  </span>
                )}
              </div>

              {confirmDelete ? (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setConfirmDelete(false)}
                    className="rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-1.5 text-xs text-[var(--color-text-secondary)] cursor-pointer hover:bg-[var(--color-surface-hover)] transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleDelete}
                    disabled={deleting}
                    className="rounded-[var(--radius-md)] bg-[var(--color-danger)] px-3 py-1.5 text-xs text-white cursor-pointer hover:bg-[var(--color-danger)]/90 disabled:opacity-50 transition-colors"
                  >
                    {deleting ? 'Deleting...' : 'Delete'}
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setConfirmDelete(true)}
                  className="cursor-pointer text-[var(--color-text-muted)] hover:text-[var(--color-danger)] transition-colors"
                  title="Delete post"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-5 scrollbar-thin">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Post title..."
          readOnly={readOnly}
          className={`w-full bg-transparent text-xl font-bold text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none border-none p-0 ${
            readOnly ? 'cursor-default' : ''
          }`}
        />

        <div>
          <div className="flex items-center justify-between mb-2">
            <label htmlFor={captionId} className="text-xs font-medium text-[var(--color-text-secondary)]">
              Caption
            </label>
          </div>
          {!readOnly && <AiToolbar onAction={handleAiAction} loadingType={aiLoading} />}
          <textarea
            id={captionId}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Write your caption..."
            readOnly={readOnly}
            rows={8}
            className={`w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] resize-y min-h-[160px] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent ${
              readOnly ? 'mt-0 cursor-default' : 'mt-3'
            }`}
          />
          {aiActionType && (
            <AiSuggestionDrawer
              actionType={aiActionType}
              suggestions={aiSuggestions}
              loading={aiLoading !== null}
              error={aiError}
              onSelect={handleSelectSuggestion}
              onClose={handleCloseAi}
            />
          )}
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-2">
              Platform
            </label>
            <PlatformSelector value={platform} onChange={setPlatform} disabled={readOnly} />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-2">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              disabled={readOnly}
              className={`w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] ${
                readOnly ? 'cursor-default' : 'cursor-pointer'
              }`}
            >
              {statuses.map((s) => (
                <option key={s} value={s}>
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-2">
              Schedule for
            </label>
            <input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              disabled={readOnly}
              className={`w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] ${
                readOnly ? 'cursor-default' : ''
              }`}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-2">
            <ClipboardList className="h-3.5 w-3.5 inline mr-1" />
            Campaign
          </label>
          <select
            value={campaignId}
            onChange={(e) => setCampaignId(e.target.value)}
            disabled={readOnly}
            className={`w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] ${
              readOnly ? 'cursor-default' : 'cursor-pointer'
            }`}
          >
            <option value="">No campaign</option>
            {campaigns.filter((c) => c.status !== 'archived').map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-2">
            <ImageIcon className="h-3.5 w-3.5 inline mr-1" />
            Media
          </label>

          {mediaUrls.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-3">
              {mediaUrls.map((url, i) => (
                <div key={i} className="relative group">
                  <img
                    src={url}
                    alt=""
                    className="h-16 w-16 rounded-[var(--radius-md)] object-cover border border-[var(--color-border)]"
                  />
                  {!readOnly && (
                    <button
                      onClick={() => setMediaUrls((prev) => prev.filter((_, j) => j !== i))}
                      className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-[var(--color-danger)] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer shadow-sm"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {!readOnly && (
            <button
              onClick={() => setShowMediaBrowser(true)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-primary)] hover:underline cursor-pointer"
            >
              <ImageIcon className="h-3.5 w-3.5" />
              {mediaUrls.length > 0 ? 'Add more media' : 'Add media'}
            </button>
          )}
        </div>
      </div>

      {showMediaBrowser && (
        <MediaBrowser
          workspaceId={workspaceId}
          selectedUrls={mediaUrls}
          onAttach={(urls) => setMediaUrls(urls)}
          onClose={() => setShowMediaBrowser(false)}
        />
      )}
    </div>
  )
}
