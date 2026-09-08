'use client'

import { useState } from 'react'
import { Heart, MessageCircle, Send, Bookmark, MoreHorizontal } from 'lucide-react'
import { PostMedia } from './PostMedia'
import { VerifiedBadge } from './VerifiedBadge'
import { useI18n } from '@/components/I18nProvider'

interface PreviewData {
  title?: string
  caption: string
  mediaUrls: string[]
  theme?: 'light' | 'dark'
  brandName?: string
  brandHandle?: string
}

export function InstagramPreview({
  title = '',
  caption,
  mediaUrls,
  theme = 'dark',
  brandName = 'yourbrand',
  brandHandle = 'yourbrand',
}: PreviewData) {
  const { t } = useI18n()
  const [liked, setLiked] = useState(false)
  const [saved, setSaved] = useState(false)
  const isDark = theme === 'dark'
  const captionText = caption || t('Your caption will appear here…')

  const handle = brandHandle.toLowerCase().replace(/[^a-z0-9_.]/g, '')

  return (
    <div
      className={`mx-auto w-full max-w-[340px] overflow-hidden rounded-2xl border transition-colors shadow-sm ${
        isDark
          ? 'border-zinc-800 bg-[#000000] text-white'
          : 'border-zinc-200 bg-[#FFFFFF] text-[#262626]'
      }`}
    >
      {/* Post Header */}
      <div className="flex items-center gap-2.5 px-3.5 py-2.5">
        <div className="rounded-full bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] p-[1.5px]">
          <div
            className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold ${
              isDark ? 'bg-black text-white' : 'bg-white text-black'
            }`}
          >
            {brandName.charAt(0).toUpperCase()}
          </div>
        </div>
        <div className="min-w-0 leading-tight">
          <p className="flex items-center gap-1 text-[12.5px] font-semibold">
            <span className="truncate">{handle}</span>
            <VerifiedBadge className="h-3 w-3 shrink-0" />
          </p>
          <p className={`text-[10px] ${isDark ? 'text-zinc-400' : 'text-zinc-500'}`}>
            {t('Original audio')}
          </p>
        </div>
        <button
          type="button"
          className="ml-auto text-zinc-400 hover:text-zinc-200"
          aria-label={t('More options')}
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
      </div>

      {/* Media Box */}
      <div className="relative w-full bg-zinc-900/10">
        {mediaUrls.length > 0 ? (
          <PostMedia urls={mediaUrls} aspect="square" />
        ) : (
          <div
            className={`flex aspect-square w-full flex-col items-center justify-center gap-2 text-xs ${
              isDark ? 'bg-zinc-900 text-zinc-500' : 'bg-zinc-100 text-zinc-400'
            }`}
          >
            <div className="rounded-full bg-zinc-800/20 p-3">
              <MessageCircle className="h-6 w-6 opacity-40" />
            </div>
            <span>{t('Media preview (1:1)')}</span>
          </div>
        )}
      </div>

      {/* Action Bar */}
      <div className="flex items-center gap-3.5 px-3.5 pt-3">
        <button
          type="button"
          onClick={() => setLiked(!liked)}
          className="cursor-pointer transition-transform active:scale-125"
          aria-label={t('Like')}
        >
          <Heart
            className={`h-[20px] w-[20px] transition-colors ${
              liked ? 'fill-[#ED4956] text-[#ED4956]' : isDark ? 'text-white' : 'text-black'
            }`}
          />
        </button>
        <button type="button" className="cursor-pointer" aria-label={t('Comment')}>
          <MessageCircle className={`h-[20px] w-[20px] ${isDark ? 'text-white' : 'text-black'}`} />
        </button>
        <button type="button" className="cursor-pointer" aria-label={t('Share')}>
          <Send className={`h-[20px] w-[20px] ${isDark ? 'text-white' : 'text-black'}`} />
        </button>
        <button
          type="button"
          onClick={() => setSaved(!saved)}
          className="ml-auto cursor-pointer transition-transform active:scale-125"
          aria-label={t('Save')}
        >
          <Bookmark
            className={`h-[20px] w-[20px] ${
              saved ? 'fill-current' : ''
            } ${isDark ? 'text-white' : 'text-black'}`}
          />
        </button>
      </div>

      {/* Likes */}
      <p className="px-3.5 pt-2 text-[12px] font-semibold">
        {liked ? '1,249 likes' : '1,248 likes'}
      </p>

      {/* Caption Content */}
      <div className="px-3.5 pt-1 text-[12px] leading-relaxed">
        <p className="line-clamp-4">
          <span className="font-semibold mr-1">{handle}</span>
          {title && <span className="font-semibold block mb-0.5">{title}</span>}
          <span className={isDark ? 'text-zinc-200' : 'text-zinc-800'}>{captionText}</span>
        </p>
      </div>

      {/* Comments & Timestamp */}
      <button
        type="button"
        className={`px-3.5 pt-1 text-left text-[11px] cursor-pointer ${
          isDark ? 'text-zinc-400 hover:text-zinc-300' : 'text-zinc-500 hover:text-zinc-600'
        }`}
      >
        {t('View all 42 comments')}
      </button>

      <p
        className={`px-3.5 pb-3 pt-1 text-[9.5px] uppercase tracking-wider ${
          isDark ? 'text-zinc-500' : 'text-zinc-400'
        }`}
      >
        {t('2 hours ago')}
      </p>
    </div>
  )
}
