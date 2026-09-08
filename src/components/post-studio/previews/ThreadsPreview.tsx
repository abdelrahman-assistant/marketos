'use client'

import { useState } from 'react'
import { Heart, MessageCircle, Repeat2, Send, MoreHorizontal } from 'lucide-react'
import { PostMedia } from './PostMedia'
import { useI18n } from '@/components/I18nProvider'

interface PreviewData {
  caption: string
  mediaUrls: string[]
  theme?: 'light' | 'dark'
  brandName?: string
  brandHandle?: string
}

export function ThreadsPreview({
  caption,
  mediaUrls,
  theme = 'dark',
  brandName = 'yourbrand',
  brandHandle = 'yourbrand',
}: PreviewData) {
  const { t } = useI18n()
  const [liked, setLiked] = useState(false)
  const isDark = theme === 'dark'
  const body = caption || t('Your thread text will appear here…')

  const handle = brandHandle.toLowerCase().replace(/[^a-z0-9_.]/g, '')

  return (
    <div
      className={`mx-auto w-full max-w-[380px] overflow-hidden rounded-2xl border transition-colors shadow-sm ${
        isDark
          ? 'border-white/10 bg-[#101010] text-white'
          : 'border-zinc-200 bg-[#FFFFFF] text-zinc-900'
      }`}
    >
      {/* Header */}
      <div className="flex items-start gap-3 px-4 pt-3.5 pb-2">
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
            isDark ? 'bg-white text-black' : 'bg-black text-white'
          }`}
        >
          {brandName.charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-[13px] font-semibold">{handle}</p>
          <p className={`text-[11px] ${isDark ? 'text-white/50' : 'text-zinc-400'}`}>
            @{handle} · {t('Just now')}
          </p>
        </div>
        <button
          type="button"
          className={`rounded-full p-1 transition-colors ${
            isDark ? 'text-white/50 hover:bg-white/10' : 'text-zinc-400 hover:bg-zinc-100'
          }`}
          aria-label={t('More options')}
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
      </div>

      {/* Body */}
      <div className="px-4 pb-3">
        <p className="whitespace-pre-line text-[13.5px] leading-relaxed">
          {body}
        </p>
      </div>

      {/* Media */}
      {mediaUrls.length > 0 && (
        <div className="px-4 pb-3">
          <div className="overflow-hidden rounded-xl">
            <PostMedia urls={mediaUrls} aspect="square" />
          </div>
        </div>
      )}

      {/* Action Icons */}
      <div className="flex items-center gap-4 px-4 py-2.5">
        <button
          type="button"
          onClick={() => setLiked(!liked)}
          className="flex items-center gap-1.5 text-xs font-medium cursor-pointer transition-colors"
        >
          <Heart
            className={`h-4 w-4 transition-transform active:scale-125 ${
              liked ? 'fill-[#ED4956] text-[#ED4956]' : isDark ? 'text-white/70' : 'text-zinc-600'
            }`}
          />
          <span className={`tabular-nums ${isDark ? 'text-white/60' : 'text-zinc-500'}`}>
            {liked ? '129' : '128'}
          </span>
        </button>

        <button
          type="button"
          className={`flex items-center gap-1.5 text-xs font-medium cursor-pointer ${
            isDark ? 'text-white/60' : 'text-zinc-500'
          }`}
        >
          <MessageCircle className="h-4 w-4" />
          <span className="tabular-nums">18</span>
        </button>

        <button
          type="button"
          className={`flex items-center gap-1.5 text-xs font-medium cursor-pointer ${
            isDark ? 'text-white/60' : 'text-zinc-500'
          }`}
        >
          <Repeat2 className="h-4 w-4" />
          <span className="tabular-nums">7</span>
        </button>

        <button
          type="button"
          className={`ml-auto cursor-pointer ${isDark ? 'text-white/60' : 'text-zinc-500'}`}
        >
          <Send className="h-4 w-4" />
        </button>
      </div>

      {/* Footer thread replies */}
      <div
        className={`border-t px-4 py-2 text-[11px] ${
          isDark ? 'border-white/10 text-white/40' : 'border-zinc-100 text-zinc-400'
        }`}
      >
        {t('86 likes · 18 replies')}
      </div>
    </div>
  )
}
