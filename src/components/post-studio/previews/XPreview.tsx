'use client'

import { MessageCircle, Repeat2, Heart, BarChart2, MoreHorizontal } from 'lucide-react'
import { VerifiedBadge } from './VerifiedBadge'
import { useI18n } from '@/components/I18nProvider'


const TWEET_LIMIT = 280

interface PreviewData {
  caption: string
}

export function XPreview({ caption }: PreviewData) {
  const { t } = useI18n()
  const tweet = caption || t('Your tweet will appear here…')
  const overLimit = caption.length > TWEET_LIMIT

  return (
    <div className="mx-auto w-full max-w-[360px] overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
      <div className="flex items-start gap-2.5 px-3.5 py-2.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-text-primary)] text-[11px] font-bold text-[var(--color-surface)]">
          A
        </div>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="flex items-center gap-1 text-[13px] font-semibold text-[var(--color-text-primary)]">
            {t('Your Brand')}
            <VerifiedBadge className="h-3 w-3" fill="#1D9BF0" />
            <span className="font-normal text-[var(--color-text-muted)]">{t('@yourbrand')}</span>
          </p>
          <p className="text-[11px] text-[var(--color-text-muted)]">{t('Just now')}</p>
        </div>
        <MoreHorizontal className="h-4 w-4 shrink-0 text-[var(--color-text-muted)]" />
      </div>

      <p className="whitespace-pre-line px-3.5 pb-2.5 text-[13px] leading-relaxed text-[var(--color-text-primary)]">
        {tweet}
      </p>

      <div className="grid grid-cols-4 border-t border-[var(--color-border)]">
        {[
          { icon: <MessageCircle className="h-4 w-4" />, label: 'Reply', value: '8' },
          { icon: <Repeat2 className="h-4 w-4" />, label: 'Repost', value: '24' },
          { icon: <Heart className="h-4 w-4" />, label: 'Like', value: '186' },
          { icon: <BarChart2 className="h-4 w-4" />, label: 'Views', value: '2.1K' },
        ].map((b) => (
          <button
            key={b.label}
            className="flex items-center justify-center gap-1.5 py-2 text-[11.5px] font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] cursor-pointer transition-colors"
          >
            {b.icon}
            <span>{b.value}</span>
          </button>
        ))}
      </div>

      <div className="border-t border-[var(--color-border)] px-3.5 py-1.5">
        <span
          className={`text-[10.5px] font-medium ${
            overLimit ? 'text-[var(--color-danger)]' : 'text-[var(--color-text-muted)]'
          }`}
        >
          {caption.length.toLocaleString()} / {TWEET_LIMIT.toLocaleString()} {t('characters')}
          {overLimit && ` · ${caption.length - TWEET_LIMIT} over limit`}
        </span>
      </div>
    </div>
  )
}