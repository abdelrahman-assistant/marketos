'use client'

import { useState } from 'react'
import { ThumbsUp, MessageCircle, Share2, Globe2, MoreHorizontal } from 'lucide-react'
import { PostMedia } from './PostMedia'
import { useI18n } from '@/components/I18nProvider'

interface PreviewData {
  title?: string
  caption: string
  mediaUrls: string[]
  theme?: 'light' | 'dark'
  brandName?: string
}

export function FacebookPreview({
  title = '',
  caption,
  mediaUrls,
  theme = 'dark',
  brandName = 'Your Brand',
}: PreviewData) {
  const { t } = useI18n()
  const [liked, setLiked] = useState(false)
  const isDark = theme === 'dark'
  const body = caption || t('Your post text will appear here…')

  return (
    <div
      className={`mx-auto w-full max-w-[380px] overflow-hidden rounded-2xl border transition-colors shadow-sm ${
        isDark
          ? 'border-zinc-800 bg-[#242526] text-[#E4E6EB]'
          : 'border-zinc-200 bg-[#FFFFFF] text-[#050505]'
      }`}
    >
      {/* Header */}
      <div className="flex items-center gap-3 px-4 pt-3 pb-2">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1877F2] text-xs font-bold text-white shadow-xs">
          {brandName.charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0 leading-tight">
          <p className="truncate text-[13px] font-semibold">{brandName}</p>
          <div className={`flex items-center gap-1 text-[11px] ${isDark ? 'text-zinc-400' : 'text-zinc-500'}`}>
            <span>{t('Just now')}</span>
            <span>·</span>
            <Globe2 className="h-3 w-3" />
          </div>
        </div>
        <button
          type="button"
          className="ml-auto text-zinc-400 hover:text-zinc-200"
          aria-label={t('More options')}
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
      </div>

      {/* Post Title */}
      {title && (
        <p className="px-4 pb-1 text-[14px] font-bold leading-snug">
          {title}
        </p>
      )}

      {/* Post Text */}
      <p className="whitespace-pre-line px-4 pb-3 text-[13px] leading-relaxed">
        {body}
      </p>

      {/* Media Box */}
      {mediaUrls.length > 0 && <PostMedia urls={mediaUrls} aspect="video" />}

      {/* Engagement summary */}
      <div className={`flex items-center justify-between px-4 py-2 text-[11px] border-b ${
        isDark ? 'border-zinc-700/60 text-zinc-400' : 'border-zinc-100 text-zinc-500'
      }`}>
        <span className="flex items-center gap-1.5">
          <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#1877F2] text-[10px] text-white">👍</span>
          <span className="tabular-nums">{liked ? '127' : '126'}</span>
        </span>
        <div className="flex items-center gap-3">
          <span>18 comments</span>
          <span>2 shares</span>
        </div>
      </div>

      {/* Action Bar */}
      <div className="grid grid-cols-3 px-2 py-1">
        <button
          type="button"
          onClick={() => setLiked(!liked)}
          className={`flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
            liked
              ? 'text-[#1877F2] font-semibold'
              : isDark
                ? 'text-zinc-300 hover:bg-zinc-700/50'
                : 'text-zinc-600 hover:bg-zinc-100'
          }`}
        >
          <ThumbsUp className={`h-4 w-4 ${liked ? 'fill-current' : ''}`} />
          <span>{t('Like')}</span>
        </button>

        <button
          type="button"
          className={`flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
            isDark ? 'text-zinc-300 hover:bg-zinc-700/50' : 'text-zinc-600 hover:bg-zinc-100'
          }`}
        >
          <MessageCircle className="h-4 w-4" />
          <span>{t('Comment')}</span>
        </button>

        <button
          type="button"
          className={`flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
            isDark ? 'text-zinc-300 hover:bg-zinc-700/50' : 'text-zinc-600 hover:bg-zinc-100'
          }`}
        >
          <Share2 className="h-4 w-4" />
          <span>{t('Share')}</span>
        </button>
      </div>
    </div>
  )
}
