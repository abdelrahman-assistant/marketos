'use client'

import { InstagramPreview } from './previews/InstagramPreview'
import { FacebookPreview } from './previews/FacebookPreview'

const tabOrder = ['facebook', 'instagram'] as const

interface StudioPreviewPanelProps {
  platform: string
  onPlatformChange: (value: string) => void
  title: string
  caption: string
  mediaUrls: string[]
}

export function StudioPreviewPanel({ platform, onPlatformChange, title, caption, mediaUrls }: StudioPreviewPanelProps) {
  const isInstagram = platform === 'instagram'

  return (
    <aside className="hidden w-[300px] shrink-0 overflow-y-auto border-l border-[var(--color-border)] bg-[var(--color-surface-secondary)]/40 scrollbar-thin xl:flex xl:flex-col">
      <div className="shrink-0 border-b border-[var(--color-border)] px-4 py-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-secondary)] mb-2">
          Preview
        </p>
        <div className="flex flex-wrap gap-1.5">
          {tabOrder.map((p) => (
            <button
              key={p}
              onClick={() => onPlatformChange(p)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                platform === p
                  ? 'bg-[var(--color-primary)] text-white'
                  : 'border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:border-[var(--color-primary)]/40'
              }`}
            >
              {p === 'facebook' ? 'Facebook' : 'Instagram'}
            </button>
          ))}
        </div>
      </div>

      <div className={`flex-1 px-4 py-6 ${isInstagram ? 'flex items-start justify-center' : ''}`}>
        {platform === 'facebook' && <FacebookPreview title={title} caption={caption} mediaUrls={mediaUrls} />}
        {platform === 'instagram' && <InstagramPreview title={title} caption={caption} mediaUrls={mediaUrls} />}
      </div>
    </aside>
  )
}
