'use client'

import { AiImproveButton, VersionHistoryButton, useAiAvailable } from './AiAssist'
import { useState, useRef, useMemo } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  Check,
  Clock,
  Hash,
  ImagePlus,
  Layers,
  Library,
  Lightbulb,
  Maximize2,
  PenSquare,
  Pencil,
  Crop,
  Plus,
  Smile,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react'
import { MediaUpload } from '@/components/MediaUpload'
import { PlatformTile, PLATFORM_BRANDS, PLATFORM_ORDER } from '@/components/platform-icons'
import { validateContentLength } from '@/lib/utils/content'
import type { Content } from '@/types'
import { useI18n } from '@/components/I18nProvider'
import Link from 'next/link'
import { fmtBytes, fmtDuration } from './useMediaInfo'

export const captionLimits: Record<string, number> = {
  facebook: 63206,
  instagram: 2200,
  x: 280,
  linkedin: 3000,
  linkedin_page: 3000,
  telegram: 4096,
  threads: 500,
  tiktok: 2200,
  mastodon: 500,
  discord: 2000,
  slack: 4000,
}

export const MAX_IMAGES = 10

const QUICK_EMOJIS = ['🚀', '🔥', '✨', '💡', '📈', '👇', '🎯', '🧵', '👏', '🙌', '💬', '⚡', '🏆', '❤️']

const POPULAR_TAGS = ['#marketing', '#growth', '#saas', '#tech', '#ai', '#startup', '#productivity', '#buildinpublic']

const VIRAL_HOOKS = [
  '5 lessons I learned while building our product:',
  'The biggest mistake most founders make with [topic]:',
  'Unpopular opinion: [concept] is completely broken.',
  'Steal this 3-step framework to [achieve goal] in 30 days:',
  'How we increased our [metric] by [result] without spending on ads:',
  'Behind the scenes: here is how we launched [feature] from scratch:',
]

export function isVideoUrl(url: string): boolean {
  return /\.(mp4|webm|mov|m4v|avi|mkv)(\?|$)/i.test(url)
}

interface StudioEditorPanelProps {
  workspaceId: string
  availablePlatforms: string[]
  accounts: { id: string; network: string; handle: string; status: string; publishBlock?: string | null }[]
  blockedPlatforms?: string[]
  title: string
  onTitleChange: (value: string) => void
  caption: string
  onCaptionChange: (value: string) => void
  customized?: boolean
  onCustomizedChange?: (on: boolean) => void
  captionOf?: (platform: string) => string
  customPlatforms?: string[]
  platforms: Content['platforms']
  onPlatformsChange: (platforms: Content['platforms']) => void
  activePreviewPlatform?: string
  onActivePreviewPlatformChange?: (platform: string) => void
  mediaUrls: string[]
  onAppendMedia: (urls: string[]) => void
  onRemoveMedia: (url: string) => void
  onReorderMedia: (from: number, to: number) => void
  onOpenMediaBrowser: () => void
  onPreviewMedia?: (url: string) => void
  assignmentSlot?: React.ReactNode
  settingsSlot?: React.ReactNode
  mediaInfo?: Record<string, import('./useMediaInfo').MediaInfo>
  onCropMedia?: (url: string) => void
  checkSlot?: React.ReactNode
  reviewNotes?: string | null
  contentId?: string
  disabled: boolean
}

export function StudioEditorPanel({
  workspaceId,
  availablePlatforms,
  accounts,
  blockedPlatforms = [],
  title,
  onTitleChange,
  caption,
  onCaptionChange,
  customized = false,
  onCustomizedChange,
  captionOf,
  customPlatforms = [],
  platforms,
  onPlatformsChange,
  activePreviewPlatform,
  onActivePreviewPlatformChange,
  mediaUrls,
  onAppendMedia,
  onRemoveMedia,
  onReorderMedia,
  onOpenMediaBrowser,
  onPreviewMedia,
  assignmentSlot,
  settingsSlot,
  mediaInfo = {},
  onCropMedia,
  checkSlot,
  reviewNotes,
  contentId,
  disabled,
}: StudioEditorPanelProps) {
  const { t } = useI18n()
  const aiOn = useAiAvailable(workspaceId)
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const [showHooksDrawer, setShowHooksDrawer] = useState(false)
  const [customTag, setCustomTag] = useState('')
  const [showTagInput, setShowTagInput] = useState(false)

  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const activePlatform = activePreviewPlatform || platforms[0] || 'instagram'
  const limit = captionLimits[activePlatform]
  const overLimit = limit ? caption.length > limit : false
  const remaining = limit ? limit - caption.length : null
  const lengthError = validateContentLength(activePlatform, caption, title)
  const atCap = mediaUrls.length >= MAX_IMAGES

  // Cross-platform limit check for all selected platforms
  const platformWarnings = useMemo(() => {
    return platforms
      .map((p) => {
        const lim = captionLimits[p]
        const len = (captionOf ? captionOf(p) : caption).length
        if (lim && len > lim) {
          return { platform: p, limit: lim, over: len - lim }
        }
        return null
      })
      .filter((w): w is { platform: Content['platform']; limit: number; over: number } => w !== null)
  }, [platforms, caption, captionOf])

  // Word count & read time
  const wordCount = useMemo(() => {
    const trimmed = caption.trim()
    return trimmed ? trimmed.split(/\s+/).length : 0
  }, [caption])

  const readTimeSeconds = Math.max(1, Math.round((wordCount / 200) * 60))

  // Platform selection toggles
  const togglePlatform = (p: Content['platform']) => {
    const next = platforms.includes(p)
      ? platforms.filter((x) => x !== p)
      : [...platforms, p]
    if (next.length) {
      onPlatformsChange(next)
      if (onActivePreviewPlatformChange && !next.includes(activePlatform as Content['platform'])) {
        onActivePreviewPlatformChange(next[0] ?? 'instagram')
      }
    }
  }

  const selectAllPlatforms = () => {
    onPlatformsChange(PLATFORM_ORDER.filter((x) => availablePlatforms.includes(x) && !blockedPlatforms.includes(x)))
  }

  const clearPlatforms = () => {
    onPlatformsChange(['instagram'])
    if (onActivePreviewPlatformChange) onActivePreviewPlatformChange('instagram')
  }

  // Insert text at cursor in caption textarea
  const insertTextAtCursor = (textToInsert: string) => {
    if (disabled) return
    const textarea = textareaRef.current
    if (!textarea) {
      onCaptionChange(caption + textToInsert)
      return
    }

    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const nextCaption = caption.substring(0, start) + textToInsert + caption.substring(end)
    onCaptionChange(nextCaption)

    setTimeout(() => {
      textarea.focus()
      const nextPos = start + textToInsert.length
      textarea.setSelectionRange(nextPos, nextPos)
    }, 10)
  }

  // Append a hashtag
  const handleAddHashtag = (tag: string) => {
    const formatted = tag.startsWith('#') ? tag : `#${tag}`
    const spacePrefix = caption.endsWith(' ') || caption.endsWith('\n') || caption.length === 0 ? '' : ' '
    insertTextAtCursor(`${spacePrefix}${formatted} `)
  }

  // Insert a viral hook
  const handleInsertHook = (hook: string) => {
    if (disabled) return
    const spaceSuffix = caption.trim().length > 0 ? '\n\n' : '\n'
    onCaptionChange(hook + spaceSuffix + caption)
    setShowHooksDrawer(false)
  }

  // Formatting helper
  const handleCleanWhitespace = () => {
    if (disabled) return
    const cleaned = caption
      .split('\n')
      .map((line) => line.replace(/\s+/g, ' ').trim())
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
    onCaptionChange(cleaned)
  }

  // Circular progress calculation
  const progressPercent = limit ? Math.min(100, Math.round((caption.length / limit) * 100)) : 0
  const circleRadius = 12
  const circumference = 2 * Math.PI * circleRadius
  const strokeDashoffset = circumference - (progressPercent / 100) * circumference

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 px-4 py-5 sm:px-6">
      {/* Review Notes Alert (if changes requested) */}
      {reviewNotes && (
        <div className="rounded-[var(--radius-lg)] border border-amber-500/30 bg-amber-500/10 p-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 shrink-0 text-amber-500 mt-0.5" />
            <div className="min-w-0 flex-1">
              <h4 className="text-xs font-bold text-amber-600 dark:text-amber-400">
                {t('Reviewer Feedback — Changes Requested')}
              </h4>
              <p className="mt-1 text-xs text-[var(--color-text-primary)] leading-relaxed whitespace-pre-line">
                {reviewNotes}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ──────────────── 1. POST TITLE CARD ──────────────── */}
      <section
        data-qa="editor-section"
        className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-xs transition-colors"
      >
        <div className="flex items-center justify-between gap-2 mb-2">
          <label htmlFor="post-title-input" className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)] flex items-center gap-1.5">
            <PenSquare className="h-3.5 w-3.5 text-[var(--color-primary)]" />
            <span>{t('Post Title')}</span>
          </label>
          <span className="flex items-center gap-2 text-[11px] tabular-nums text-[var(--color-text-muted)]">
            {contentId && !disabled && aiOn && (
              <AiImproveButton contentId={contentId} field="title" text={title} current={title} onApply={onTitleChange} />
            )}
            {title.length} {t('chars')}
          </span>
        </div>

        <div className="relative">
          <input
            id="post-title-input"
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            placeholder={t('Enter post title (e.g. Q3 Product Announcement)…')}
            readOnly={disabled}
            className="h-10 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/30 px-3.5 text-sm font-medium text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-primary)] focus:bg-[var(--color-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20 transition-all"
          />
          {title && !disabled && (
            <button
              type="button"
              onClick={() => onTitleChange('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] cursor-pointer"
              aria-label={t('Clear title')}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </section>

      {/* ──────────────── 2. PUBLISHING CHANNELS CARD ──────────────── */}
      <section
        data-qa="editor-section"
        className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-xs transition-colors"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)] flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-[var(--color-primary)]" />
              <span>{t('Publishing Channels')}</span>
            </h2>
            <span className="rounded-full bg-[var(--color-surface-secondary)] px-2 py-0.5 text-[10px] font-bold text-[var(--color-text-secondary)]">
              {platforms.filter((x) => availablePlatforms.includes(x)).length} {t('selected')}
            </span>
          </div>

          {!disabled && (
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={selectAllPlatforms}
                className="text-[11px] font-semibold text-[var(--color-primary)] hover:underline cursor-pointer"
              >
                {t('Select all')}
              </button>
              <span className="text-[var(--color-border)]">·</span>
              <button
                type="button"
                onClick={clearPlatforms}
                className="text-[11px] font-semibold text-[var(--color-text-muted)] hover:underline cursor-pointer"
              >
                {t('Reset')}
              </button>
            </div>
          )}
        </div>

        {/* Platform selection grid */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6" data-qa="platform-grid">
          {PLATFORM_ORDER.filter((x) => availablePlatforms.includes(x)).map((p) => {
            const selected = platforms.includes(p)
            const isPreviewActive = activePlatform === p
            const brand = PLATFORM_BRANDS[p]
            const accent = brand.accent
            const blockReason = blockedPlatforms.includes(p)
              ? (accounts.find((a) => a.network === p && a.publishBlock)?.publishBlock ?? t('Renew this channel to publish.'))
              : null

            return (
              <button
                key={p}
                type="button"
                data-qa="platform-card"
                disabled={disabled || !!blockReason}
                onClick={() => {
                  if (blockReason) return
                  togglePlatform(p)
                  if (onActivePreviewPlatformChange) onActivePreviewPlatformChange(p)
                }}
                aria-pressed={selected}
                title={blockReason ?? `${brand.label} (Click to toggle & focus)`}
                className={`group relative flex h-14 flex-col justify-between rounded-[var(--radius-md)] border p-2.5 text-left transition-all ${
                  blockReason
                    ? 'cursor-not-allowed border-amber-500/40 bg-amber-500/5 opacity-80'
                    : `cursor-pointer disabled:opacity-50 ${
                        selected
                          ? 'border-[var(--color-primary)]/50 bg-[var(--color-primary-light)]/20 shadow-xs ring-1 ring-[var(--color-primary)]/30'
                          : 'border-[var(--color-border)] bg-[var(--color-surface-secondary)]/30 hover:border-[var(--color-border)]/90 hover:bg-[var(--color-surface-secondary)]'
                      }`
                }`}
              >
                <div className="flex items-center justify-between">
                  <PlatformTile platform={p} className="h-4.5 w-4.5 rounded-md" />
                  {selected && (
                    <span
                      className="flex h-3.5 w-3.5 items-center justify-center rounded-full text-white shadow-xs"
                      style={{ backgroundColor: accent.startsWith('#') ? accent : '#10B981' }}
                    >
                      <Check className="h-2.5 w-2.5" strokeWidth={3} />
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--color-text-primary)]">
                    {brand.label}
                  </span>
                  {blockReason ? (
                    <span className="text-[9px] font-bold text-amber-600 dark:text-amber-400">
                      {t('Renew')}
                    </span>
                  ) : (
                    isPreviewActive && (
                      <span className="text-[9px] font-bold text-[var(--color-primary)]">
                        {t('Active')}
                      </span>
                    )
                  )}
                </div>
              </button>
            )
          })}
        </div>

        {/* Cross-Platform Character Warning Alert */}
        {platformWarnings.length > 0 && (
          <div className="mt-3 flex items-start gap-2.5 rounded-[var(--radius-md)] border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-600 dark:text-amber-400">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">
                {t('Caption length exceeds the limit for')}{' '}
                {platformWarnings.map((w) => PLATFORM_BRANDS[w.platform].label).join(', ')}:
              </p>
              <ul className="mt-1 list-disc pl-4 space-y-0.5 text-[11px] text-[var(--color-text-secondary)]">
                {platformWarnings.map((w) => (
                  <li key={w.platform}>
                    <strong className="text-[var(--color-text-primary)]">{PLATFORM_BRANDS[w.platform].label}</strong>:{' '}
                    {caption.length.toLocaleString()} / {w.limit.toLocaleString()} {t('characters')} ({t('exceeds by')}{' '}
                    <span className="font-semibold text-red-500">{w.over}</span>)
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
        {availablePlatforms.length === 0 && (
          <div className="rounded-[var(--radius-md)] border border-dashed border-[var(--color-border)] p-4 text-sm text-[var(--color-text-muted)]">
            {t('No connected accounts yet.')}{' '}
            <Link href={`/workspace/${workspaceId}/connect`} className="font-semibold text-[var(--color-primary)] hover:underline">{t('Connect Accounts')}</Link>
          </div>
        )}
      </section>

      {/* ──────────────── 3. POST CAPTION CARD ──────────────── */}
      <section
        data-qa="editor-section"
        className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-xs transition-colors"
      >
        {/* Card Header & Platform Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)] flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              <span>{t('Post Caption')}</span>
            </h2>
          </div>

          {/* Inline Character Count & Reading Time */}
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-[var(--color-text-muted)]">
              <Clock className="h-3 w-3" />
              {wordCount} {t('words')} · ~{readTimeSeconds}s
            </span>

            {limit && (
              <div className="flex items-center gap-1.5">
                <div className="relative flex h-6 w-6 items-center justify-center">
                  <svg className="h-6 w-6 -rotate-90" viewBox="0 0 32 32">
                    <circle
                      cx="16"
                      cy="16"
                      r={circleRadius}
                      fill="none"
                      className="stroke-[var(--color-surface-secondary)]"
                      strokeWidth="2.5"
                    />
                    <circle
                      cx="16"
                      cy="16"
                      r={circleRadius}
                      fill="none"
                      className={`transition-all duration-300 ${
                        overLimit
                          ? 'stroke-red-500'
                          : progressPercent > 80
                            ? 'stroke-amber-500'
                            : 'stroke-[var(--color-primary)]'
                      }`}
                      strokeWidth="2.5"
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="absolute text-[8px] font-bold tabular-nums text-[var(--color-text-secondary)]">
                    {overLimit ? '!' : `${Math.round(progressPercent)}%`}
                  </span>
                </div>

                <span
                  className={`text-xs tabular-nums font-semibold ${
                    overLimit ? 'text-red-500 font-bold' : 'text-[var(--color-text-muted)]'
                  }`}
                >
                  {caption.length.toLocaleString()} / {limit.toLocaleString()}
                  {remaining !== null && !overLimit && (
                    <span className="hidden sm:inline text-[11px] font-normal text-[var(--color-text-muted)]"> ({remaining} {t('left')})</span>
                  )}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Small Platform Icon Tabs at top of this card */}
        <div className="flex items-center gap-1.5 p-1 rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)]/50 border border-[var(--color-border)] mb-3 overflow-x-auto">
          {PLATFORM_ORDER.filter((x) => availablePlatforms.includes(x)).map((p) => {
            const isSelected = platforms.includes(p)
            const isActive = activePlatform === p
            const brand = PLATFORM_BRANDS[p]

            return (
              <button
                key={p}
                type="button"
                onClick={() => onActivePreviewPlatformChange?.(p)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-sm)] text-xs font-semibold transition-all cursor-pointer shrink-0 ${
                  isActive
                    ? 'bg-[var(--color-surface)] text-[var(--color-text-primary)] shadow-xs font-bold'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-surface)]/50'
                }`}
              >
                <PlatformTile platform={p} className="h-3.5 w-3.5 rounded-[3px]" />
                <span>{brand.label}</span>
                {customPlatforms.includes(p) && <Pencil className="h-3 w-3 shrink-0 text-[var(--color-primary)]" aria-label={t('Custom caption')} />}
                {isSelected && (
                  <span
                    className="h-1.5 w-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: brand.accent }}
                  />
                )}
              </button>
            )
          })}
        </div>

        {/* Shared vs custom caption for the channel being edited */}
        {onCustomizedChange && (
          <div className="mb-3 flex flex-wrap items-center gap-2" data-qa="caption-scope">
            <div className="inline-flex rounded-full border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/50 p-0.5" role="tablist">
              <button type="button" role="tab" aria-selected={!customized} disabled={disabled} onClick={() => customized && onCustomizedChange(false)} data-qa="caption-shared" className={`h-8 cursor-pointer rounded-full px-3.5 text-xs font-semibold transition-colors ${!customized ? 'bg-[var(--color-primary)] text-white' : 'text-[var(--color-text-secondary)]'}`}>{t('Shared caption')}</button>
              <button type="button" role="tab" aria-selected={customized} disabled={disabled} onClick={() => !customized && onCustomizedChange(true)} data-qa="caption-custom" className={`h-8 cursor-pointer rounded-full px-3.5 text-xs font-semibold transition-colors ${customized ? 'bg-[var(--color-primary)] text-white' : 'text-[var(--color-text-secondary)]'}`}>{t('Custom for')} {PLATFORM_BRANDS[activePlatform as Content['platform']]?.label ?? activePlatform}</button>
            </div>
            <span className="text-xs text-[var(--color-text-muted)]">
              {customized ? t('Only this channel uses this text. The other channels keep the shared caption.') : t('All channels without a custom caption use this text.')}
            </span>
          </div>
        )}

        {/* Textarea Container */}
        <div className="relative rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/20 transition-all focus-within:border-[var(--color-primary)] focus-within:ring-2 focus-within:ring-[var(--color-primary)]/20">
          <textarea
            ref={textareaRef}
            data-qa="caption-input"
            value={caption}
            onChange={(e) => onCaptionChange(e.target.value)}
            placeholder={t(
              'Write your post caption. Use line breaks, hooks, emojis, and hashtags to maximize engagement…',
            )}
            readOnly={disabled}
            rows={7}
            className="w-full resize-y rounded-t-[var(--radius-md)] bg-transparent p-3.5 text-sm leading-relaxed text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none"
          />

          {/* Emoji / Hooks / Tags / Format toolbar below textarea */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 rounded-b-[var(--radius-md)]">
            {/* Left Tools */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                className={`flex h-7 items-center gap-1 rounded-[var(--radius-sm)] px-2 text-xs font-medium transition-colors cursor-pointer ${
                  showEmojiPicker
                    ? 'bg-[var(--color-primary-light)] text-[var(--color-primary)]'
                    : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]'
                }`}
                title={t('Quick Emojis')}
              >
                <Smile className="h-3.5 w-3.5" />
                <span>{t('Emoji')}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowHooksDrawer(!showHooksDrawer)}
                className={`flex h-7 items-center gap-1 rounded-[var(--radius-sm)] px-2 text-xs font-medium transition-colors cursor-pointer ${
                  showHooksDrawer
                    ? 'bg-[var(--color-primary-light)] text-[var(--color-primary)]'
                    : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]'
                }`}
                title={t('Viral Hook Templates')}
              >
                <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
                <span>{t('Hooks')}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowTagInput(!showTagInput)}
                className="flex h-7 items-center gap-1 rounded-[var(--radius-sm)] px-2 text-xs font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] transition-colors cursor-pointer"
                title={t('Add Hashtags')}
              >
                <Hash className="h-3.5 w-3.5" />
                <span>{t('Tags')}</span>
              </button>
            </div>

            {/* Right Tools */}
            <div className="flex items-center gap-2">
              {contentId && !disabled && aiOn && (
                <AiImproveButton contentId={contentId} field="caption" text={caption} platform={activePlatform} current={caption} onApply={onCaptionChange} />
              )}
              {contentId && !disabled && (
                <VersionHistoryButton contentId={contentId} onRestore={(v) => { onTitleChange(v.title); onCaptionChange(v.caption) }} />
              )}
              <button
                type="button"
                onClick={handleCleanWhitespace}
                disabled={disabled || !caption.trim()}
                className="flex h-7 items-center gap-1 rounded-[var(--radius-sm)] px-2 text-[11px] font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] transition-colors cursor-pointer disabled:opacity-40"
                title={t('Clean double spaces and normalize line breaks')}
              >
                <Wand2 className="h-3 w-3" />
                <span>{t('Format')}</span>
              </button>

              {caption.trim().length > 0 && !disabled && (
                <button
                  type="button"
                  onClick={() => onCaptionChange('')}
                  className="flex h-7 items-center gap-1 rounded-[var(--radius-sm)] px-2 text-[11px] font-medium text-red-500/80 hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                  title={t('Clear caption')}
                >
                  <Trash2 className="h-3 w-3" />
                  <span>{t('Clear')}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Quick Emoji Bar */}
        {showEmojiPicker && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/40 p-2 animate-in fade-in duration-150">
            <span className="mr-1 text-[11px] font-semibold text-[var(--color-text-muted)]">
              {t('Quick Insert')}:
            </span>
            {QUICK_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => insertTextAtCursor(emoji)}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-sm hover:bg-[var(--color-surface)] hover:scale-115 transition-all cursor-pointer"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}

        {/* Viral Hooks Drawer */}
        {showHooksDrawer && (
          <div className="mt-2.5 rounded-[var(--radius-md)] border border-amber-500/30 bg-amber-500/5 p-3.5 animate-in fade-in duration-150">
            <div className="flex items-center justify-between mb-2">
              <p className="flex items-center gap-1.5 text-xs font-bold text-amber-600 dark:text-amber-400">
                <Lightbulb className="h-3.5 w-3.5" />
                {t('Engaging Opening Hooks — Click to insert at top')}
              </p>
              <button
                type="button"
                onClick={() => setShowHooksDrawer(false)}
                className="text-zinc-400 hover:text-zinc-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {VIRAL_HOOKS.map((hook, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleInsertHook(hook)}
                  className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] p-2 text-left text-xs font-medium text-[var(--color-text-primary)] hover:border-amber-500/60 hover:bg-amber-500/10 transition-colors cursor-pointer"
                >
                  &ldquo;{hook}&rdquo;
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Smart Hashtag Chips */}
        {showTagInput && (
          <div className="mt-2.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/40 p-3 animate-in fade-in duration-150">
            <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
              <span className="text-[11px] font-semibold text-[var(--color-text-muted)]">
                {t('Trending Tags')}:
              </span>
              {POPULAR_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => handleAddHashtag(tag)}
                  className="rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1 text-[11px] font-medium text-[var(--color-text-secondary)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors cursor-pointer"
                >
                  {tag}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Hash className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--color-text-muted)]" />
                <input
                  value={customTag}
                  onChange={(e) => setCustomTag(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && customTag.trim()) {
                      e.preventDefault()
                      handleAddHashtag(customTag.trim())
                      setCustomTag('')
                    }
                  }}
                  placeholder={t('Type custom tag and press enter…')}
                  className="h-8 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] pl-8 pr-3 text-xs text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-primary)] focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  if (customTag.trim()) {
                    handleAddHashtag(customTag.trim())
                    setCustomTag('')
                  }
                }}
                disabled={!customTag.trim()}
                className="flex h-8 items-center gap-1 rounded-lg bg-[var(--color-primary)] px-3 text-xs font-semibold text-white disabled:opacity-40 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{t('Add')}</span>
              </button>
            </div>
          </div>
        )}

        {/* Validation Errors */}
        {lengthError && (
          <p className="mt-2 text-xs font-medium text-red-500">{lengthError}</p>
        )}
      </section>

      {/* ──────────────── 4. MEDIA UPLOAD CARD ──────────────── */}
      <section
        data-qa="editor-section"
        className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-xs transition-colors"
      >
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)] flex items-center gap-1.5">
              <ImagePlus className="h-3.5 w-3.5 text-[var(--color-primary)]" />
              <span>{t('Media Assets')}</span>
            </h2>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                atCap
                  ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                  : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)]'
              }`}
            >
              {mediaUrls.length} / {MAX_IMAGES}
            </span>
          </div>

          <span className="text-[11px] text-[var(--color-text-muted)]">
            {t('Supports PNG, JPG, WEBP, MP4')}
          </span>
        </div>

        {/* Attached Media Grid */}
        {mediaUrls.length > 0 && (
          <div className="mb-3.5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {mediaUrls.map((url, index) => (
              <div
                key={url}
                draggable={!disabled}
                onDragStart={() => setDragIndex(index)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  onReorderMedia(dragIndex ?? index, index)
                  setDragIndex(null)
                }}
                onDragEnd={() => setDragIndex(null)}
                className={`group relative aspect-square overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)] bg-zinc-950 transition-all ${
                  !disabled ? 'cursor-grab active:cursor-grabbing' : ''
                } ${dragIndex === index ? 'opacity-50 ring-2 ring-[var(--color-primary)]' : ''}`}
              >
                {isVideoUrl(url) ? (
                  <video src={url} className="h-full w-full object-cover" muted playsInline />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={url} alt="" className="h-full w-full object-cover" />
                )}

                {mediaInfo[url] && (
                  <span dir="ltr" className="absolute right-2 top-2 left-2 flex flex-wrap justify-end gap-1 text-[10px] font-semibold text-white" data-qa="media-info">
                    {mediaInfo[url].w > 0 && <span className="rounded-md bg-black/75 px-1.5 py-0.5 backdrop-blur-xs">{mediaInfo[url].w}×{mediaInfo[url].h}</span>}
                    {mediaInfo[url].kind === 'video' && mediaInfo[url].duration ? <span className="rounded-md bg-black/75 px-1.5 py-0.5 backdrop-blur-xs">{fmtDuration(mediaInfo[url].duration)}</span> : null}
                    {mediaInfo[url].bytes ? <span className="rounded-md bg-black/75 px-1.5 py-0.5 backdrop-blur-xs">{fmtBytes(mediaInfo[url].bytes)}</span> : null}
                  </span>
                )}

                {/* Badge for Cover or Index */}
                <span className="absolute bottom-2 left-2 rounded-md bg-black/80 px-1.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs">
                  {index === 0 ? t('Cover') : `#${index + 1}`}
                </span>

                {/* Overlay actions on hover */}
                <div className="absolute inset-0 flex items-center justify-center gap-1.5 bg-black/50 opacity-0 backdrop-blur-xs transition-opacity group-hover:opacity-100">
                  {onPreviewMedia && (
                    <button
                      type="button"
                      onClick={() => onPreviewMedia(url)}
                      className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/40 transition-colors cursor-pointer"
                      title={t('Preview Full Size')}
                    >
                      <Maximize2 className="h-3.5 w-3.5" />
                    </button>
                  )}

                  {!disabled && onCropMedia && !isVideoUrl(url) && (
                    <button type="button" onClick={() => onCropMedia(url)} className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/40 transition-colors cursor-pointer" title={t('Crop')} data-qa="media-crop">
                      <Crop className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {!disabled && (
                    <>
                      {index > 0 && (
                        <button
                          type="button"
                          onClick={() => onReorderMedia(index, index - 1)}
                          className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/40 transition-colors cursor-pointer"
                          title={t('Move Left')}
                        >
                          ←
                        </button>
                      )}

                      {index < mediaUrls.length - 1 && (
                        <button
                          type="button"
                          onClick={() => onReorderMedia(index, index + 1)}
                          className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/40 transition-colors cursor-pointer"
                          title={t('Move Right')}
                        >
                          →
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onRemoveMedia(url)}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-red-600 text-white hover:bg-red-700 transition-colors cursor-pointer"
                        title={t('Remove Image')}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Upload & Browse Dropzone */}
        {!disabled && !atCap && (
          <div className="grid gap-3 sm:grid-cols-2" data-qa="media-upload-zone">
            <MediaUpload
              workspaceId={workspaceId}
              compact
              inLibrary={false}
              onUploaded={() => {}}
              onUploadedUrl={(url) => onAppendMedia([url])}
            />

            <button
              type="button"
              onClick={onOpenMediaBrowser}
              className="group flex h-14 items-center justify-center gap-2.5 rounded-[var(--radius-md)] border border-dashed border-[var(--color-border)] bg-[var(--color-surface-secondary)]/30 px-4 text-xs font-semibold text-[var(--color-text-secondary)] hover:border-[var(--color-primary)] hover:bg-[var(--color-primary-light)]/20 hover:text-[var(--color-primary)] transition-all cursor-pointer"
            >
              <Library className="h-4 w-4 transition-transform group-hover:scale-110 text-[var(--color-primary)]" />
              <span>{t('Choose from Media Library')}</span>
            </button>
          </div>
        )}
      </section>

      {settingsSlot}

      {checkSlot}

      {/* ──────────────── 5. SCHEDULE CARD ──────────────── */}
      {assignmentSlot && (
        <section
          data-qa="editor-section"
          className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-xs transition-colors"
        >
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)] flex items-center gap-1.5 mb-3.5">
            <Clock className="h-3.5 w-3.5 text-[var(--color-primary)]" />
            <span>{t('Schedule & Team Assignment')}</span>
          </h2>
          {assignmentSlot}
        </section>
      )}
    </div>
  )
}
