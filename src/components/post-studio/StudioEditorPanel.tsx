'use client'

import { useState } from 'react'
import { ImagePlus, X, Library, GripVertical } from 'lucide-react'
import { MediaUpload } from '@/components/MediaUpload'
import { validateContentLength } from '@/lib/meta/client'

const captionLimits: Record<string, number> = {
  facebook: 63206,
  instagram: 2200,
  x: 280,
  linkedin: 3000,
  threads: 500,
  tiktok: 2200,
}

export const MAX_IMAGES = 10

const labelClass = 'text-xs font-medium text-[var(--color-text-secondary)]'

export function isVideoUrl(url: string): boolean {
  return /\.(mp4|webm|mov|m4v|avi|mkv)(\?|$)/i.test(url)
}

interface StudioEditorPanelProps {
  workspaceId: string
  title: string
  onTitleChange: (value: string) => void
  caption: string
  onCaptionChange: (value: string) => void
  platform: string
  mediaUrls: string[]
  onAppendMedia: (urls: string[]) => void
  onRemoveMedia: (url: string) => void
  onReorderMedia: (from: number, to: number) => void
  onOpenMediaBrowser: () => void
  disabled: boolean
}

export function StudioEditorPanel({
  workspaceId,
  title,
  onTitleChange,
  caption,
  onCaptionChange,
  platform,
  mediaUrls,
  onAppendMedia,
  onRemoveMedia,
  onReorderMedia,
  onOpenMediaBrowser,
  disabled,
}: StudioEditorPanelProps) {
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const isX = platform === 'x'
  const limit = captionLimits[platform]
  const overLimit = limit ? caption.length > limit : false
  const remaining = limit ? Math.max(limit - caption.length, 0) : null
  const lengthError = validateContentLength(platform, caption, title)
  const atCap = mediaUrls.length >= MAX_IMAGES
  const tweetEmpty = isX && caption.trim().length === 0

  return (
    <div className="w-full px-6 py-6 sm:px-8">
      <div className="space-y-6">
        {!isX && (
          <input
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            placeholder="Post title..."
            readOnly={disabled}
            className="w-full bg-transparent text-2xl font-bold text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none"
          />
        )}

        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className={labelClass}>{isX ? 'Tweet' : 'Caption'}</label>
            {limit && (
              <span
                className={`text-[11px] ${
                  overLimit ? 'font-medium text-[var(--color-danger)]' : 'text-[var(--color-text-muted)]'
                }`}
              >
                {caption.length.toLocaleString()} / {limit.toLocaleString()}
                {isX && (
                  <span className={overLimit ? ' ml-2 text-[var(--color-danger)]' : ' ml-2 text-[var(--color-text-secondary)]'}>
                    {overLimit
                      ? `${caption.length - limit} over limit`
                      : `${remaining} characters left`}
                  </span>
                )}
              </span>
            )}
          </div>
          <textarea
            value={caption}
            onChange={(e) => onCaptionChange(e.target.value)}
            placeholder={isX ? "What's happening?" : 'Write your caption...'}
            readOnly={disabled}
            rows={14}
            className={`w-full rounded-[var(--radius-md)] border bg-[var(--color-surface)] px-4 py-3 text-sm leading-relaxed text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] resize-y focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent ${
              overLimit
                ? 'border-[var(--color-danger)] focus:ring-[var(--color-danger)]'
                : 'border-[var(--color-border)]'
            }`}
          />
          {isX && tweetEmpty && (
            <p className="mt-1.5 text-xs text-[var(--color-text-muted)]">
              Your tweet can&apos;t be empty.
            </p>
          )}
          {isX && overLimit && limit && (
            <p className="mt-1.5 text-xs font-medium text-[var(--color-danger)]">
              Tweets are limited to {limit.toLocaleString()} characters. Remove{' '}
              {caption.length - limit} more to publish.
            </p>
          )}
          {!isX && lengthError && (
            <p className="mt-1.5 text-xs text-[var(--color-danger)]">{lengthError}</p>
          )}
        </div>

        {isX ? (
          <div>
            <div className="mb-2">
              <label className={labelClass}>Images</label>
            </div>
            <div className="flex items-center gap-2.5 rounded-[var(--radius-md)] border border-dashed border-[var(--color-border)] bg-[var(--color-surface)]/50 px-4 py-3 text-sm text-[var(--color-text-muted)]">
              <ImagePlus className="h-4 w-4 shrink-0" />
              Media upload for X is coming soon.
            </div>
          </div>
        ) : (
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className={labelClass}>Images</label>
            <span className={`text-[11px] ${atCap ? 'font-medium text-[var(--color-warning)]' : 'text-[var(--color-text-muted)]'}`}>
              {mediaUrls.length} / {MAX_IMAGES}
            </span>
          </div>

          {mediaUrls.length > 0 && (
            <div className="mb-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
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
                  className={`group relative aspect-square overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)] transition-shadow ${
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
            <div className="space-y-3">
              <MediaUpload
                workspaceId={workspaceId}
                imagesOnly
                onUploaded={(media) => onAppendMedia([media.url])}
              />
              <button
                onClick={onOpenMediaBrowser}
                className="inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-dashed border-[var(--color-border)] px-4 py-3 text-sm font-medium text-[var(--color-text-secondary)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] cursor-pointer transition-colors"
              >
                <Library className="h-4 w-4" />
                Choose from Media Library
              </button>
            </div>
          )}

          {atCap && (
            <p className="flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
              <ImagePlus className="h-3.5 w-3.5" />
              Maximum of {MAX_IMAGES} images reached. Remove one to add another.
            </p>
          )}
          </div>
        )}
      </div>
    </div>
  )
}
