'use client'

import { ThumbsUp, MessageCircle, Share2, Globe2, MoreHorizontal } from 'lucide-react'
import { PostMedia } from './PostMedia'
import { useI18n } from '@/components/I18nProvider'


interface PreviewData {
  title: string
  caption: string
  mediaUrls: string[]
}

export function FacebookPreview({ title, caption, mediaUrls }: PreviewData) {
  const { t } = useI18n()
  const body = caption || t('Your post text will appear here…')
  return (
    <div className="mx-auto w-full max-w-[360px] overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
      <div className="flex items-center gap-2.5 px-3.5 py-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1877F2] text-[12px] font-bold text-white">
          A
        </div>
        <div className="min-w-0 leading-tight">
          <p className="truncate text-[12.5px] font-semibold text-[var(--color-text-primary)]">
            {t('Your Brand')}
          </p>
          <p className="flex items-center gap-1 text-[10.5px] text-[var(--color-text-muted)]">
            {t('Just now')} <Globe2 className="h-2.5 w-2.5" />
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

      {mediaUrls.length > 0 && <PostMedia urls={mediaUrls} aspect="video" />}

      <div className="flex items-center justify-between px-3.5 py-1.5 text-[10.5px] text-[var(--color-text-muted)]">
        <span>👍 126 · 💬 18</span>
        <span>{t('2 shares')}</span>
      </div>

      <div className="grid grid-cols-3 border-t border-[var(--color-border)]">
        {[
          { icon: <ThumbsUp className="h-4 w-4" />, label: 'Like' },
          { icon: <MessageCircle className="h-4 w-4" />, label: 'Comment' },
          { icon: <Share2 className="h-4 w-4" />, label: 'Share' },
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