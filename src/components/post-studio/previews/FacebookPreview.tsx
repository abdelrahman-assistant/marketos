'use client'

import { ThumbsUp, MessageCircle, Share2, Globe2 } from 'lucide-react'
import { PostMedia } from './PostMedia'

interface PreviewData {
  title: string
  caption: string
  mediaUrls: string[]
}

export function FacebookPreview({ title, caption, mediaUrls }: PreviewData) {
  const body = caption || 'Your post text will appear here…'
  return (
    <div className="mx-auto w-full max-w-[360px] overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]">
      <div className="flex items-center gap-2.5 px-4 py-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1877F2] text-[13px] font-bold text-white">
          B
        </div>
        <div className="leading-tight">
          <p className="text-[13px] font-semibold text-[var(--color-text-primary)]">Your Brand</p>
          <p className="flex items-center gap-1 text-[11px] text-[var(--color-text-muted)]">
            Just now <Globe2 className="h-2.5 w-2.5" />
          </p>
        </div>
        <span className="ml-auto text-[var(--color-text-muted)]">⋯</span>
      </div>

      {title && (
        <p className="px-4 pb-1.5 text-[15px] font-bold leading-snug text-[var(--color-text-primary)]">
          {title}
        </p>
      )}

      <p className="whitespace-pre-line px-4 pb-3 text-[13px] leading-relaxed text-[var(--color-text-primary)]">
        {body}
      </p>

      {mediaUrls.length > 0 && <PostMedia urls={mediaUrls} aspect="video" />}

      <div className="flex items-center justify-between px-4 py-2 text-[11px] text-[var(--color-text-muted)]">
        <span>👍 126 · 💬 18</span>
        <span>2 shares</span>
      </div>

      <div className="grid grid-cols-3 border-t border-[var(--color-border)]">
        {[
          { icon: <ThumbsUp className="h-4 w-4" />, label: 'Like' },
          { icon: <MessageCircle className="h-4 w-4" />, label: 'Comment' },
          { icon: <Share2 className="h-4 w-4" />, label: 'Share' },
        ].map((b) => (
          <button
            key={b.label}
            className="flex items-center justify-center gap-1.5 py-2.5 text-[12px] font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] cursor-pointer transition-colors"
          >
            {b.icon}
            {b.label}
          </button>
        ))}
      </div>
    </div>
  )
}
