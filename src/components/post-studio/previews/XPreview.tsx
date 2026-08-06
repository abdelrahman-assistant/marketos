'use client'

import { MessageCircle, Repeat2, Heart, BarChart2 } from 'lucide-react'

const TWEET_LIMIT = 280

interface PreviewData {
  caption: string
}

export function XPreview({ caption }: PreviewData) {
  const tweet = caption || 'Your tweet will appear here…'
  const overLimit = caption.length > TWEET_LIMIT

  return (
    <div className="mx-auto w-full max-w-[360px] overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]">
      <div className="flex items-start gap-2.5 px-4 py-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black text-[13px] font-bold text-white">
          X
        </div>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="text-[13px] font-semibold text-[var(--color-text-primary)]">
            Your Brand <span className="font-normal text-[var(--color-text-muted)]">@yourbrand</span>
          </p>
          <p className="text-[11px] text-[var(--color-text-muted)]">Just now</p>
        </div>
        <span className="text-[var(--color-text-muted)]">⋯</span>
      </div>

      <p className="whitespace-pre-line px-4 pb-3 text-[13px] leading-relaxed text-[var(--color-text-primary)]">
        {tweet}
      </p>

      <div className="flex items-center justify-between px-4 py-2 text-[11px] text-[var(--color-text-muted)]">
        <span>💬 8 · 🔁 24 · ❤️ 186 · 2.1K views</span>
      </div>

      <div className="grid grid-cols-4 border-t border-[var(--color-border)]">
        {[
          { icon: <MessageCircle className="h-4 w-4" />, label: 'Reply' },
          { icon: <Repeat2 className="h-4 w-4" />, label: 'Repost' },
          { icon: <Heart className="h-4 w-4" />, label: 'Like' },
          { icon: <BarChart2 className="h-4 w-4" />, label: 'Views' },
        ].map((b) => (
          <button
            key={b.label}
            className="flex items-center justify-center gap-1 py-2.5 text-[12px] font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] cursor-pointer transition-colors"
          >
            {b.icon}
            {b.label}
          </button>
        ))}
      </div>

      <div className="border-t border-[var(--color-border)] px-4 py-2">
        <span
          className={`text-[11px] font-medium ${
            overLimit ? 'text-[var(--color-danger)]' : 'text-[var(--color-text-muted)]'
          }`}
        >
          {caption.length.toLocaleString()} / {TWEET_LIMIT.toLocaleString()} characters
        </span>
        {overLimit && (
          <span className="ml-2 text-[11px] font-medium text-[var(--color-danger)]">
            {caption.length - TWEET_LIMIT} over limit
          </span>
        )}
      </div>
    </div>
  )
}
