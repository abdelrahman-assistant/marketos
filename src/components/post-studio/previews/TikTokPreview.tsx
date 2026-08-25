'use client'

import { Heart, MessageCircle, Bookmark, Share2, Play, MoreHorizontal, Music2 } from 'lucide-react'
import { PostMedia } from './PostMedia'
import { useI18n } from '@/components/I18nProvider'


interface PreviewData {
  caption: string
  mediaUrls: string[]
}

export function TikTokPreview({ caption, mediaUrls }: PreviewData) {
  const { t } = useI18n()
  const captionText = caption || t('Your caption will appear here…')

  return (
    <div className="mx-auto flex w-full max-w-[320px] gap-2">
      <div className="min-w-0 flex-1 overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="flex items-center gap-2.5 px-3 py-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-tr from-[#25F4EE] via-[#25F4EE]/60 to-[#FE2C55] text-[10px] font-bold text-black">
            ♪
          </div>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[12px] font-semibold text-[var(--color-text-primary)]">
              {t('yourbrand')}
            </p>
            <p className="text-[10px] text-[var(--color-text-muted)]">{t('Just now')}</p>
          </div>
          <MoreHorizontal className="ml-auto h-4 w-4 shrink-0 text-[var(--color-text-muted)]" />
        </div>

        <div className="relative w-full bg-gradient-to-b from-[#25F4EE]/20 via-[#FE2C55]/20 to-[#25F4EE]/25">
          {mediaUrls.length > 0 ? (
            <PostMedia urls={mediaUrls} aspect="square" />
          ) : (
            <div className="flex aspect-[9/16] w-full flex-col items-center justify-center gap-2">
              <Play className="h-9 w-9 text-[var(--color-text-muted)]" />
              <span className="text-[10.5px] text-[var(--color-text-muted)]">{t('Video preview')}</span>
            </div>
          )}
        </div>

        <div className="px-3 py-2.5">
          <p className="text-[11.5px] leading-relaxed text-[var(--color-text-primary)]">
            <span className="font-semibold">{t('yourbrand')}</span>{' '}
            <span className="text-[var(--color-text-secondary)]">{captionText}</span>
          </p>
          <p className="mt-1 text-[10.5px] text-[var(--color-text-muted)]">{t('#fyp #trending')}</p>
          <p className="mt-1.5 flex items-center gap-1 truncate text-[10.5px] text-[var(--color-text-muted)]">
            <Music2 className="h-3 w-3 shrink-0" />
            {t('original sound — yourbrand')}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 flex-col items-center gap-2.5 py-2.5 text-[var(--color-text-muted)]">
        {[
          { Icon: Heart, value: '1.2K' },
          { Icon: MessageCircle, value: '48' },
          { Icon: Bookmark, value: '126' },
          { Icon: Share2, value: '' },
        ].map(({ Icon, value }, index) => (
          <div key={index} className="flex flex-col items-center gap-0.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-surface-secondary)]">
              <Icon className="h-4 w-4" />
            </div>
            <span className="text-[9.5px]">{value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
