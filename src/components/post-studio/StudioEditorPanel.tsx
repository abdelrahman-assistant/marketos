'use client'

import { useState } from 'react'
import { Check, GripVertical, ImagePlus, Library, X } from 'lucide-react'
import { MediaUpload } from '@/components/MediaUpload'
import { PlatformTile, PLATFORM_BRANDS, PLATFORM_ORDER } from '@/components/platform-icons'
import { validateContentLength } from '@/lib/meta/client'
import type { Content } from '@/types'
import { useI18n } from '@/components/I18nProvider'


const captionLimits: Record<string, number> = {
  facebook: 63206,
  instagram: 2200,
  x: 280,
  linkedin: 3000,
  threads: 500,
  tiktok: 2200,
}

export const MAX_IMAGES = 10

const sectionLabelClass =
  'text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--color-text-muted)]'

const fieldInputClass =
  'w-full rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)]'

export function isVideoUrl(url: string): boolean {
  return /\.(mp4|webm|mov|m4v|avi|mkv)(\?|$)/i.test(url)
}

interface StudioEditorPanelProps {
  workspaceId: string
  title: string
  onTitleChange: (value: string) => void
  caption: string
  onCaptionChange: (value: string) => void
  platforms: Content['platforms']
  onPlatformsChange: (platforms: Content['platforms']) => void
  mediaUrls: string[]
  onAppendMedia: (urls: string[]) => void
  onRemoveMedia: (url: string) => void
  onReorderMedia: (from: number, to: number) => void
  onOpenMediaBrowser: () => void
  assignmentSlot?: React.ReactNode
  disabled: boolean
}

export function StudioEditorPanel({
  workspaceId,
  title,
  onTitleChange,
  caption,
  onCaptionChange,
  platforms,
  onPlatformsChange,
  mediaUrls,
  onAppendMedia,
  onRemoveMedia,
  onReorderMedia,
  onOpenMediaBrowser,
  assignmentSlot,
  disabled,
}: StudioEditorPanelProps) {
  const { t } = useI18n()
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const activePlatform = platforms[0] ?? 'instagram'
  const isX = activePlatform === 'x'
  const limit = captionLimits[activePlatform]
  const overLimit = limit ? caption.length > limit : false
  const remaining = limit ? Math.max(limit - caption.length, 0) : null
  const lengthError = validateContentLength(activePlatform, caption, title)
  const atCap = mediaUrls.length >= MAX_IMAGES
  const tweetEmpty = isX && caption.trim().length === 0

  const togglePlatform = (p: Content['platform']) => {
    const next = platforms.includes(p)
      ? platforms.filter((x) => x !== p)
      : [...platforms, p]
    if (next.length) onPlatformsChange(next)
  }

  return (
    <div className="px-5 py-3 xl:px-8 xl:py-4">
      <div className="space-y-3 lg:space-y-3.5">
        <section data-qa="editor-section">
          <div className="flex items-baseline justify-between">
            <label htmlFor="post-title" className={sectionLabelClass}>
              {t('Post title')}
            </label>
            <span className="text-[11px] tabular-nums text-[var(--color-text-muted)]">
              {title.length} <span className="text-[var(--color-text-muted)]/60">{t('characters')}</span>
            </span>
          </div>
          <input
            id="post-title"
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            placeholder={t('Give your post a clear, memorable title…')}
            readOnly={disabled}
            className={`mt-2 h-11 ${fieldInputClass} text-[15px] font-medium`}
          />
          <p className="mt-1.5 hidden text-[11px] text-[var(--color-text-muted)] lg:block">
            {t('Used across your team to identify this post at a glance.')}
          </p>
        </section>

        <section data-qa="editor-section" className="border-t border-[var(--color-border)] pt-3.5">
          <div className="flex items-center justify-between">
            <h2 className={sectionLabelClass}>{t('Platforms')}</h2>
            <span className="text-[11px] text-[var(--color-text-muted)]">
              {platforms.length} {t('of 6 selected')}
            </span>
          </div>
          <div className="mt-2 grid grid-cols-6 gap-2" data-qa="platform-grid">
            {PLATFORM_ORDER.map((p) => {
              const selected = platforms.includes(p)
              const accent = PLATFORM_BRANDS[p].accent
              const selectedStyle = {
                borderColor: accent,
                backgroundColor: accent.startsWith('#') ? `${accent}14` : 'var(--color-surface-hover)',
              }
              return (
                <button
                  key={p}
                  type="button"
                  data-qa="platform-card"
                  disabled={disabled}
                  onClick={() => togglePlatform(p)}
                  aria-pressed={selected}
                  title={PLATFORM_BRANDS[p].label}
                  style={selected ? selectedStyle : undefined}
                  className={`relative flex h-11 items-center gap-2 rounded-[10px] border px-2.5 text-left transition-all duration-150 cursor-pointer disabled:opacity-50 ${
                    selected
                      ? ''
                      : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-border)]/80 hover:bg-[var(--color-surface-secondary)]'
                  }`}
                >
                  <PlatformTile
                    platform={p}
                    className={`mx-auto h-6 w-6 shrink-0 rounded-md xl:mx-0 ${
                      selected ? '' : 'opacity-85 grayscale-[35%]'
                    }`}
                  />
                  <span
                    className={`hidden min-w-0 truncate text-xs font-medium xl:block ${
                      selected ? 'text-[var(--color-text-primary)]' : 'text-[var(--color-text-secondary)]'
                    }`}
                  >
                    {PLATFORM_BRANDS[p].label}
                  </span>
                  {selected && (
                    <span
                      className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full text-white shadow-sm ring-2 ring-[var(--color-surface)]"
                      style={{ backgroundColor: accent }}
                    >
                      <Check className="h-2.5 w-2.5" strokeWidth={3} />
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </section>

        <section data-qa="editor-section" className="border-t border-[var(--color-border)] pt-4">
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_240px] xl:gap-5">
            <div className="min-w-0">
              <div className="flex items-center justify-between">
                <h2 className={sectionLabelClass}>{t('Caption')}</h2>
                {limit && (
                  <span
                    className={`text-[11px] tabular-nums ${
                      overLimit ? 'font-medium text-[var(--color-danger)]' : 'text-[var(--color-text-muted)]'
                    }`}
                  >
                    {caption.length.toLocaleString()} / {limit.toLocaleString()}
                    {isX && !overLimit && ` · ${remaining} left`}
                  </span>
                )}
              </div>

              <textarea
                data-qa="caption-input"
                value={caption}
                onChange={(e) => onCaptionChange(e.target.value)}
                placeholder={t('Write your caption. Keep it engaging, use line breaks, and add hashtags where it fits…')}
                readOnly={disabled}
                className={`mt-2 h-[140px] w-full min-h-[120px] resize-y rounded-[10px] border bg-[var(--color-surface)] px-3.5 py-3 text-sm leading-relaxed text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)] xl:h-[190px] ${
                  overLimit ? 'border-[var(--color-danger)]' : 'border-[var(--color-border)]'
                }`}
              />
              {isX && tweetEmpty && (
                <p className="mt-1.5 text-xs text-[var(--color-text-muted)]">{t('Your tweet can&apos;t be empty.')}</p>
              )}
              {isX && overLimit && limit && (
                <p className="mt-1.5 text-xs font-medium text-[var(--color-danger)]">
                  {t('Tweets are limited to')} {limit.toLocaleString()} {t('characters. Remove')} {caption.length - limit} {t('more.')}
                </p>
              )}
              {!isX && lengthError && (
                <p className="mt-1.5 text-xs text-[var(--color-danger)]">{lengthError}</p>
              )}
            </div>

            {assignmentSlot && (
              <div className="min-w-0 xl:border-l xl:border-[var(--color-border)] xl:pl-5">
                {assignmentSlot}
              </div>
            )}
          </div>
        </section>

        <section data-qa="editor-section" className="border-t border-[var(--color-border)] pt-4">
          <div className="flex items-center justify-between">
            <h2 className={sectionLabelClass}>{t('Media')}</h2>
            <span className={`text-[11px] tabular-nums ${atCap ? 'font-medium text-[var(--color-warning)]' : 'text-[var(--color-text-muted)]'}`}>
              {mediaUrls.length} / {MAX_IMAGES}
            </span>
          </div>

          {mediaUrls.length > 0 && (
            <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4 xl:grid-cols-5">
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
                  className={`group relative h-14 overflow-hidden rounded-[10px] border border-[var(--color-border)] transition-shadow ${
                    !disabled ? 'cursor-grab active:cursor-grabbing' : ''
                  } ${dragIndex === index ? 'ring-2 ring-[var(--color-primary)] opacity-70' : ''}`}
                >
                  {isVideoUrl(url) ? (
                    <video src={url} className="h-full w-full object-cover" muted playsInline />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={url} alt="" className="h-full w-full object-cover" />
                  )}
                  <span className="absolute bottom-1.5 left-1.5 rounded-full bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white">
                    {index + 1}
                  </span>
                  {!disabled && (
                    <>
                      <button
                        onClick={() => onRemoveMedia(url)}
                        className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100 cursor-pointer hover:bg-black/80"
                        aria-label={`Remove image ${index + 1}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                      <span className="absolute left-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/40 text-white/80 opacity-0 transition-opacity group-hover:opacity-100">
                        <GripVertical className="h-3 w-3" />
                      </span>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}

          {!disabled && !atCap && (
            <div className="mt-2 grid gap-2 sm:grid-cols-2" data-qa="media-upload-zone">
              <MediaUpload
                workspaceId={workspaceId}
                imagesOnly
                compact
                onUploaded={(media) => onAppendMedia([media.url])}
              />
              <button
                onClick={onOpenMediaBrowser}
                className="flex h-11 items-center justify-center gap-2 rounded-[10px] border border-dashed border-[var(--color-border)] bg-[var(--color-surface-secondary)]/40 px-3 text-[13px] font-medium text-[var(--color-text-secondary)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] hover:bg-[var(--color-primary-light)]/50 cursor-pointer transition-colors"
              >
                <Library className="h-4 w-4" />
                {t('Choose from Media Library')}
              </button>
            </div>
          )}

          {atCap && (
            <p className="mt-2.5 flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
              <ImagePlus className="h-3.5 w-3.5" />
              {t('Maximum of')} {MAX_IMAGES} {t('images reached. Remove one to add another.')}
            </p>
          )}
        </section>
      </div>
    </div>
  )
}
