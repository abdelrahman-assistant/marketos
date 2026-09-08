'use client'

import { useState } from 'react'
import { MessageCircle, Repeat2, Heart, BarChart2, MoreHorizontal, Share } from 'lucide-react'
import { VerifiedBadge } from './VerifiedBadge'
import { useI18n } from '@/components/I18nProvider'
import { PostMedia } from './PostMedia'

const TWEET_LIMIT = 280

interface PreviewData {
  caption: string
  mediaUrls?: string[]
  theme?: 'light' | 'dark'
  brandName?: string
  brandHandle?: string
}

export function XPreview({
  caption,
  mediaUrls = [],
  theme = 'dark',
  brandName = 'Your Brand',
  brandHandle = 'yourbrand',
}: PreviewData) {
  const { t } = useI18n()
  const [liked, setLiked] = useState(false)
  const [reposted, setReposted] = useState(false)
  const tweet = caption || t('Your tweet will appear here…')
  const overLimit = caption.length > TWEET_LIMIT

  const isDark = theme === 'dark'

  // Format tweet text with hashtag highlighting
  const renderFormattedTweet = (text: string) => {
    const tokens = text.split(/(\s+)/)
    return tokens.map((part, i) => {
      if (part.startsWith('#') || part.startsWith('@') || part.startsWith('http')) {
        return (
          <span key={i} className="text-[#1D9BF0] hover:underline cursor-pointer">
            {part}
          </span>
        )
      }
      return part
    })
  }

  return (
    <div
      className={`mx-auto w-full max-w-[380px] overflow-hidden rounded-2xl border transition-colors shadow-sm ${
        isDark
          ? 'border-zinc-800 bg-[#000000] text-[#E7E9EA]'
          : 'border-zinc-200 bg-[#FFFFFF] text-[#0F1419]'
      }`}
    >
      {/* Header */}
      <div className="flex items-start gap-3 px-4 pt-3.5 pb-2">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-zinc-700 to-zinc-900 text-xs font-bold text-white shadow-xs">
          {brandName.charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="flex items-center gap-1 text-[13.5px] font-bold">
            <span className="truncate">{brandName}</span>
            <VerifiedBadge className="h-3.5 w-3.5 shrink-0" fill="#1D9BF0" />
            <span className={`text-xs font-normal truncate ${isDark ? 'text-zinc-500' : 'text-zinc-500'}`}>
              @{brandHandle.replace('@', '')}
            </span>
            <span className={`text-xs font-normal ${isDark ? 'text-zinc-600' : 'text-zinc-400'}`}>· 1m</span>
          </p>
          <p className={`text-[11px] ${isDark ? 'text-zinc-500' : 'text-zinc-400'}`}>{t('Just now')}</p>
        </div>
        <button
          type="button"
          className={`rounded-full p-1 transition-colors ${
            isDark ? 'text-zinc-500 hover:bg-zinc-900' : 'text-zinc-400 hover:bg-zinc-100'
          }`}
          aria-label={t('More options')}
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
      </div>

      {/* Tweet Body */}
      <div className="px-4 pb-3">
        <p className="whitespace-pre-line text-[14px] leading-normal font-normal">
          {renderFormattedTweet(tweet)}
        </p>
      </div>

      {/* Media Attachment */}
      {mediaUrls.length > 0 && (
        <div className="mx-4 mb-3 overflow-hidden rounded-2xl border border-zinc-800/40">
          <PostMedia urls={mediaUrls} aspect="video" />
        </div>
      )}

      {/* Action Stats Bar */}
      <div
        className={`flex items-center justify-between border-t px-4 py-2.5 text-xs ${
          isDark ? 'border-zinc-800/80 text-zinc-500' : 'border-zinc-100 text-zinc-500'
        }`}
      >
        <button
          type="button"
          className="group flex items-center gap-1.5 transition-colors hover:text-[#1D9BF0] cursor-pointer"
        >
          <MessageCircle className="h-4 w-4 transition-transform group-hover:scale-110" />
          <span className="text-[11px] tabular-nums">12</span>
        </button>

        <button
          type="button"
          onClick={() => setReposted(!reposted)}
          className={`group flex items-center gap-1.5 transition-colors cursor-pointer ${
            reposted ? 'text-[#00BA7C]' : 'hover:text-[#00BA7C]'
          }`}
        >
          <Repeat2 className="h-4 w-4 transition-transform group-hover:scale-110" />
          <span className="text-[11px] tabular-nums">{reposted ? 25 : 24}</span>
        </button>

        <button
          type="button"
          onClick={() => setLiked(!liked)}
          className={`group flex items-center gap-1.5 transition-colors cursor-pointer ${
            liked ? 'text-[#F91880]' : 'hover:text-[#F91880]'
          }`}
        >
          <Heart
            className={`h-4 w-4 transition-transform group-hover:scale-110 ${liked ? 'fill-[#F91880]' : ''}`}
          />
          <span className="text-[11px] tabular-nums">{liked ? 187 : 186}</span>
        </button>

        <button
          type="button"
          className="group flex items-center gap-1.5 transition-colors hover:text-[#1D9BF0] cursor-pointer"
        >
          <BarChart2 className="h-4 w-4 transition-transform group-hover:scale-110" />
          <span className="text-[11px] tabular-nums">3.4K</span>
        </button>

        <button
          type="button"
          className="group flex items-center transition-colors hover:text-[#1D9BF0] cursor-pointer"
        >
          <Share className="h-3.5 w-3.5 transition-transform group-hover:scale-110" />
        </button>
      </div>

      {/* Character count warning */}
      <div
        className={`border-t px-4 py-1.5 text-[11px] font-medium ${
          isDark ? 'border-zinc-800/80' : 'border-zinc-100'
        } ${overLimit ? 'text-red-500 font-semibold' : isDark ? 'text-zinc-500' : 'text-zinc-400'}`}
      >
        {caption.length.toLocaleString()} / {TWEET_LIMIT.toLocaleString()} {t('characters')}
        {overLimit && ` · ${caption.length - TWEET_LIMIT} over limit`}
      </div>
    </div>
  )
}
