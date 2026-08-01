'use client'

import { Heart, MessageCircle, Send, Bookmark } from 'lucide-react'
import { PostMedia } from './PostMedia'

interface PreviewData {
  title: string
  caption: string
  mediaUrls: string[]
}

export function InstagramPreview({ title, caption, mediaUrls }: PreviewData) {
  const captionText = caption || 'Your caption will appear here…'
  return (
    <div className="mx-auto w-full max-w-[320px] overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]">
      <div className="flex items-center gap-2.5 px-3.5 py-2.5">
        <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF]" />
        <div className="leading-tight">
          <p className="text-[13px] font-semibold text-[var(--color-text-primary)]">yourbrand</p>
          <p className="text-[11px] text-[var(--color-text-muted)]">Sponsored</p>
        </div>
        <span className="ml-auto text-lg leading-none text-[var(--color-text-muted)]">⋯</span>
      </div>

      <div className="bg-gradient-to-br from-[#F58529]/25 via-[#DD2A7B]/25 to-[#8134AF]/25">
        {mediaUrls.length > 0 ? (
          <PostMedia urls={mediaUrls} aspect="square" />
        ) : (
          <div className="flex aspect-square w-full items-center justify-center text-[11px] text-[var(--color-text-muted)]">
            Media preview
          </div>
        )}
      </div>

      <div className="flex items-center gap-3 px-3.5 pt-3">
        <Heart className="h-5 w-5 text-[var(--color-text-primary)]" />
        <MessageCircle className="h-5 w-5 text-[var(--color-text-primary)]" />
        <Send className="h-5 w-5 text-[var(--color-text-primary)]" />
        <Bookmark className="ml-auto h-5 w-5 text-[var(--color-text-primary)]" />
      </div>
      <p className="px-3.5 pt-2 text-[12px] font-semibold text-[var(--color-text-primary)]">1,248 likes</p>
      <p className="px-3.5 pb-3 pt-1 text-[12px] leading-relaxed text-[var(--color-text-primary)]">
        <span className="font-semibold">yourbrand</span>{' '}
        {title && (
          <>
            <span className="font-semibold">{title}</span>{' '}
          </>
        )}
        <span className="text-[var(--color-text-secondary)]">{captionText}</span>
      </p>
    </div>
  )
}
