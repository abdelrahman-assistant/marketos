'use client'

import { useState } from 'react'
import { Heart, MessageCircle, Bookmark, Share2, Play, MoreHorizontal, Music2 } from 'lucide-react'
import { PostMedia } from './PostMedia'
import { useI18n } from '@/components/I18nProvider'

interface PreviewData {
  caption: string
  mediaUrls: string[]
  theme?: 'light' | 'dark'
  brandName?: string
}

export function TikTokPreview({
  caption,
  mediaUrls,
  brandName = 'yourbrand',
}: PreviewData) {
  const { t } = useI18n()
  const [liked, setLiked] = useState(false)
  const [bookmarked, setBookmarked] = useState(false)
  const captionText = caption || t('Your caption will appear here…')

  return (
    <div className="mx-auto flex w-full max-w-[340px] gap-2">
      {/* Phone/Video Card */}
      <div className="min-w-0 flex-1 overflow-hidden rounded-2xl border border-zinc-800 bg-[#0B0B0F] text-white shadow-md">
        {/* Creator header */}
        <div className="flex items-center gap-2.5 px-3 py-2 bg-gradient-to-b from-black/60 to-transparent">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-tr from-[#25F4EE] via-[#25F4EE]/60 to-[#FE2C55] text-[10px] font-bold text-black shadow-xs">
            ♪
          </div>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[12px] font-semibold">{brandName}</p>
            <p className="text-[10px] text-zinc-400">{t('Just now')}</p>
          </div>
          <MoreHorizontal className="ml-auto h-4 w-4 shrink-0 text-zinc-400" />
        </div>

        {/* Media Frame */}
        <div className="relative w-full bg-gradient-to-b from-zinc-900 via-zinc-800/40 to-zinc-950">
          {mediaUrls.length > 0 ? (
            <PostMedia urls={mediaUrls} aspect="square" />
          ) : (
            <div className="flex aspect-[9/14] w-full flex-col items-center justify-center gap-2">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 backdrop-blur-sm">
                <Play className="h-6 w-6 text-white translate-x-0.5" />
              </div>
              <span className="text-[11px] text-zinc-400 font-medium">{t('Vertical Video / Media')}</span>
            </div>
          )}
        </div>

        {/* Caption & Soundtrack info */}
        <div className="px-3 py-2.5 bg-gradient-to-t from-black/80 to-transparent">
          <p className="text-[12px] leading-relaxed">
            <span className="font-semibold mr-1">@{brandName}</span>
            <span className="text-zinc-200">{captionText}</span>
          </p>
          <div className="mt-2 flex items-center gap-1.5 text-[10.5px] text-zinc-300">
            <Music2 className="h-3 w-3 shrink-0 animate-pulse text-[#25F4EE]" />
            <span className="truncate">original sound — {brandName}</span>
          </div>
        </div>
      </div>

      {/* Floating Action Rail */}
      <div className="flex shrink-0 flex-col items-center justify-end gap-3 pb-3 text-zinc-300">
        {/* Profile Avatar */}
        <div className="relative mb-1">
          <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-zinc-800 text-xs font-bold text-white">
            {brandName.charAt(0).toUpperCase()}
          </div>
          <span className="absolute -bottom-1 left-1/2 flex h-4 w-4 -translate-x-1/2 items-center justify-center rounded-full bg-[#FE2C55] text-[10px] font-bold text-white">
            +
          </span>
        </div>

        {/* Like */}
        <button
          type="button"
          onClick={() => setLiked(!liked)}
          className="flex flex-col items-center gap-0.5 cursor-pointer active:scale-125 transition-transform"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-800/80 backdrop-blur-sm">
            <Heart className={`h-4 w-4 ${liked ? 'fill-[#FE2C55] text-[#FE2C55]' : 'text-white'}`} />
          </div>
          <span className="text-[10px] font-medium tabular-nums">{liked ? '1.3K' : '1.2K'}</span>
        </button>

        {/* Comment */}
        <div className="flex flex-col items-center gap-0.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-800/80 backdrop-blur-sm">
            <MessageCircle className="h-4 w-4 text-white" />
          </div>
          <span className="text-[10px] font-medium tabular-nums">48</span>
        </div>

        {/* Bookmark */}
        <button
          type="button"
          onClick={() => setBookmarked(!bookmarked)}
          className="flex flex-col items-center gap-0.5 cursor-pointer active:scale-125 transition-transform"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-800/80 backdrop-blur-sm">
            <Bookmark className={`h-4 w-4 ${bookmarked ? 'fill-amber-400 text-amber-400' : 'text-white'}`} />
          </div>
          <span className="text-[10px] font-medium tabular-nums">{bookmarked ? '127' : '126'}</span>
        </button>

        {/* Share */}
        <div className="flex flex-col items-center gap-0.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-800/80 backdrop-blur-sm">
            <Share2 className="h-4 w-4 text-white" />
          </div>
          <span className="text-[10px] font-medium">Share</span>
        </div>
      </div>
    </div>
  )
}
