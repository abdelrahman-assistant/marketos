'use client'

import { Heart, MessageCircle, Repeat2, Send, MoreHorizontal } from 'lucide-react'
import { PostMedia } from './PostMedia'
import { useI18n } from '@/components/I18nProvider'


interface PreviewData {
  caption: string
  mediaUrls: string[]
}

export function ThreadsPreview({ caption, mediaUrls }: PreviewData) {
  const { t } = useI18n()
  const body = caption || t('Your thread text will appear here…')
  return (
    <div className="mx-auto w-full max-w-[360px] overflow-hidden rounded-xl border border-white/10 bg-[#101010] text-white">
      <div className="flex items-center gap-2.5 px-3.5 py-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[10px] font-bold text-black">
          A
        </div>
        <div className="min-w-0 leading-tight">
          <p className="truncate text-[12.5px] font-semibold">{t('yourbrand')}</p>
          <p className="text-[10.5px] text-white/50">{t('@yourbrand · Just now')}</p>
        </div>
        <MoreHorizontal className="ml-auto h-4 w-4 shrink-0 text-white/50" />
      </div>

      <p className="line-clamp-4 whitespace-pre-line px-3.5 pb-2.5 text-[12.5px] leading-relaxed text-white/90">{body}</p>

      {mediaUrls.length > 0 && (
        <div className="px-3.5 pb-2">
          <div className="overflow-hidden rounded-lg">
            <PostMedia urls={mediaUrls} aspect="square" />
          </div>
        </div>
      )}

      <div className="flex items-center gap-4 px-3.5 py-2">
        <span className="flex items-center gap-1.5 text-[11.5px] font-medium text-white/60">
          <Heart className="h-4 w-4" /> 128
        </span>
        <span className="flex items-center gap-1.5 text-[11.5px] font-medium text-white/60">
          <MessageCircle className="h-4 w-4" /> 18
        </span>
        <span className="flex items-center gap-1.5 text-[11.5px] font-medium text-white/60">
          <Repeat2 className="h-4 w-4" /> 7
        </span>
        <Send className="ml-auto h-4 w-4 text-white/60" />
      </div>

      <p className="border-t border-white/10 px-3.5 py-2 text-[10.5px] text-white/40">
        {t('86 replies · View all 18 replies')}
      </p>
    </div>
  )
}