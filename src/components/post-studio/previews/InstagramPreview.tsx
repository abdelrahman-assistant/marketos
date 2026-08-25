'use client'

import { Heart, MessageCircle, Send, Bookmark, MoreHorizontal } from 'lucide-react'
import { PostMedia } from './PostMedia'
import { VerifiedBadge } from './VerifiedBadge'
import { useI18n } from '@/components/I18nProvider'


interface PreviewData {
  title: string
  caption: string
  mediaUrls: string[]
}

export function InstagramPreview({ title, caption, mediaUrls }: PreviewData) {
  const { t } = useI18n()
  const captionText = caption || t('Your caption will appear here…')
  return (
    <div className="mx-auto w-full max-w-[260px] overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] lg:max-w-[300px]">
      <div className="flex items-center gap-2.5 px-3 py-2">
        <div className="rounded-full bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] p-[1.5px]">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--color-surface)] text-[10px] font-bold text-[var(--color-text-primary)]">
            A
          </div>
        </div>
        <div className="min-w-0 leading-tight">
          <p className="flex items-center gap-1 text-[12px] font-semibold text-[var(--color-text-primary)]">
            {t('yourbrand')}
            <VerifiedBadge className="h-3 w-3" />
          </p>
          <p className="text-[10px] text-[var(--color-text-muted)]">{t('Sponsored · Acme Marketing')}</p>
        </div>
        <MoreHorizontal className="ml-auto h-4 w-4 shrink-0 text-[var(--color-text-muted)]" />
      </div>

      <div className="relative bg-gradient-to-br from-[#F58529]/25 via-[#DD2A7B]/25 to-[#8134AF]/25">
        {mediaUrls.length > 0 ? (
          <PostMedia urls={mediaUrls} aspect="square" />
        ) : (
          <div className="flex aspect-square w-full items-center justify-center text-[11px] text-[var(--color-text-muted)]">
            {t('Media preview')}
          </div>
        )}
      </div>

      <div className="flex items-center gap-3.5 px-3 pt-2.5">
        <Heart className="h-[18px] w-[18px] text-[var(--color-text-primary)]" />
        <MessageCircle className="h-[18px] w-[18px] text-[var(--color-text-primary)]" />
        <Send className="h-[18px] w-[18px] text-[var(--color-text-primary)]" />
        <Bookmark className="ml-auto h-[18px] w-[18px] text-[var(--color-text-primary)]" />
      </div>
      <p className="px-3 pt-1.5 text-[11.5px] font-semibold text-[var(--color-text-primary)]">{t('1,248 likes')}</p>
      <p className="line-clamp-3 px-3 pt-1 text-[11.5px] leading-relaxed text-[var(--color-text-primary)]">
        <span className="font-semibold">{t('yourbrand')}</span>{' '}
        {title && (
          <>
            <span className="font-semibold">{title}</span>{' '}
          </>
        )}
        <span className="text-[var(--color-text-secondary)]">{captionText}</span>
      </p>
      <button className="cursor-pointer px-3 pt-0.5 text-left text-[11px] text-[var(--color-text-muted)] hover:text-[var(--color-text-secondary)]">
        {t('View all 38 comments')}
      </button>
      <p className="line-clamp-1 px-3 pt-1 text-[11.5px] leading-relaxed text-[var(--color-text-primary)]">
        <span className="font-semibold">{t('maya.creative')}</span>{' '}
        <span className="text-[var(--color-text-secondary)]">{t('Love this! When does it go live?')}</span>
      </p>
      <p className="px-3 pb-2.5 pt-1.5 text-[9.5px] uppercase tracking-wide text-[var(--color-text-muted)]">
        {t('2 hours ago')}
      </p>
    </div>
  )
}