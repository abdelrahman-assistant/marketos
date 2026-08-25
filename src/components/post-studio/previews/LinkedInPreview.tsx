'use client'

import { ThumbsUp, MessageSquare, Repeat2, Send, MoreHorizontal } from 'lucide-react'
import { PostMedia } from './PostMedia'
import { VerifiedBadge } from './VerifiedBadge'
import { useI18n } from '@/components/I18nProvider'


interface PreviewData {
  title: string
  caption: string
  mediaUrls: string[]
}

export function LinkedInPreview({ title, caption, mediaUrls }: PreviewData) {
  const { t } = useI18n()
  const body = caption || t('Your post text will appear here…')
  return (
    <div className="mx-auto w-full max-w-[360px] overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
      <div className="flex items-center gap-2.5 px-3.5 py-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0A66C2] text-[12px] font-bold text-white">
          {t('in')}
        </div>
        <div className="min-w-0 leading-tight">
          <p className="flex items-center gap-1 truncate text-[12.5px] font-semibold text-[var(--color-text-primary)]">
            {t('Your Brand')}
            <VerifiedBadge className="h-3 w-3" fill="#0A66C2" />
          </p>
          <p className="text-[10.5px] text-[var(--color-text-muted)]">
            {t('1st-degree connection · 1,284 followers')}
          </p>
        </div>
        <MoreHorizontal className="ml-auto h-4 w-4 shrink-0 text-[var(--color-text-muted)]" />
      </div>

      {title && (
        <p className="px-3.5 pb-1 text-[14px] font-bold leading-snug text-[var(--color-text-primary)]">
          {title}
        </p>
      )}

      <p className="whitespace-pre-line px-3.5 pb-2.5 text-[12.5px] leading-relaxed text-[var(--color-text-primary)]">
        {body}
      </p>

      {mediaUrls.length > 0 && (
        <div className="border-y border-[var(--color-border)]">
          <PostMedia urls={mediaUrls} aspect="video" />
        </div>
      )}

      <div className="flex items-center justify-between px-3.5 py-1.5 text-[10.5px] text-[var(--color-text-muted)]">
        <span>👍 42 · 💬 6 · 🔁 3</span>
        <span>{t('1,204 impressions')}</span>
      </div>

      <div className="grid grid-cols-4 border-t border-[var(--color-border)]">
        {[
          { icon: <ThumbsUp className="h-4 w-4" />, label: 'Like' },
          { icon: <MessageSquare className="h-4 w-4" />, label: 'Comment' },
          { icon: <Repeat2 className="h-4 w-4" />, label: 'Repost' },
          { icon: <Send className="h-4 w-4" />, label: 'Send' },
        ].map((b) => (
          <button
            key={b.label}
            className="flex items-center justify-center gap-1.5 py-2 text-[11.5px] font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] cursor-pointer transition-colors"
          >
            {b.icon}
            {t(b.label)}
          </button>
        ))}
      </div>
    </div>
  )
}