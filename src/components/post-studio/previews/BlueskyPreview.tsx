'use client'

import { useState } from 'react'
import { MessageCircle, Repeat2, Heart, Share } from 'lucide-react'
import { useI18n } from '@/components/I18nProvider'
import { PostMedia } from './PostMedia'

interface PreviewData {
  caption: string
  mediaUrls?: string[]
  theme?: 'light' | 'dark'
  brandName?: string
  brandHandle?: string
}

export function BlueskyPreview({
  caption,
  mediaUrls = [],
  theme = 'dark',
  brandName = 'Your Brand',
  brandHandle = 'yourbrand',
}: PreviewData) {
  const { t } = useI18n()
  const [liked, setLiked] = useState(false)
  const [reposted, setReposted] = useState(false)
  const post = caption || t('Your post will appear here…')
  const isDark = theme === 'dark'
  const handle = `@${brandHandle.replace('@', '')}.bsky.social`

  const renderText = (text: string) =>
    text.split(/(\s+)/).map((part, i) =>
      part.startsWith('#') || part.startsWith('@') || part.startsWith('http') ? (
        <span key={i} className="text-[#208bfe] hover:underline cursor-pointer">{part}</span>
      ) : (
        part
      ),
    )

  return (
    <div
      className={`mx-auto w-full max-w-[380px] overflow-hidden border-b px-4 py-3 transition-colors ${
        isDark ? 'border-[#2e3d4d] bg-[#161e27] text-[#f1f3f5]' : 'border-[#e3e8ed] bg-white text-[#111418]'
      }`}
    >
      <div className="flex items-start gap-2.5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-[#1185fe] to-[#0060c9] text-sm font-bold text-white">
          {brandName.charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-1.5 leading-tight">
            <span className="truncate text-[15px] font-bold">{brandName}</span>
            <span className={`truncate text-[13px] ${isDark ? 'text-[#7f97ab]' : 'text-[#5c6b7a]'}`}>{handle}</span>
            <span className={`shrink-0 text-[13px] ${isDark ? 'text-[#7f97ab]' : 'text-[#5c6b7a]'}`}>· {t('now')}</span>
          </div>

          <p className="mt-1 whitespace-pre-line text-[15px] leading-snug">{renderText(post)}</p>

          {mediaUrls.length > 0 && (
            <div className={`mt-2 overflow-hidden rounded-xl border ${isDark ? 'border-[#2e3d4d]' : 'border-[#e3e8ed]'}`}>
              <PostMedia urls={mediaUrls} aspect="video" />
            </div>
          )}

          <div className={`mt-2.5 flex items-center justify-between ${isDark ? 'text-[#7f97ab]' : 'text-[#5c6b7a]'}`}>
            <button type="button" className="group flex items-center gap-1 cursor-pointer hover:text-[#208bfe] transition-colors" aria-label={t('Reply')}>
              <MessageCircle className="h-[18px] w-[18px]" />
              <span className="text-[12px] tabular-nums">12</span>
            </button>
            <button
              type="button"
              onClick={() => setReposted(!reposted)}
              className={`group flex items-center gap-1 cursor-pointer transition-colors ${reposted ? 'text-[#16a34a]' : 'hover:text-[#16a34a]'}`}
              aria-label={t('Repost')}
            >
              <Repeat2 className="h-[18px] w-[18px]" />
              <span className="text-[12px] tabular-nums">{reposted ? 25 : 24}</span>
            </button>
            <button
              type="button"
              onClick={() => setLiked(!liked)}
              className={`group flex items-center gap-1 cursor-pointer transition-colors ${liked ? 'text-[#ec4899]' : 'hover:text-[#ec4899]'}`}
              aria-label={t('Like')}
            >
              <Heart className={`h-[18px] w-[18px] ${liked ? 'fill-[#ec4899]' : ''}`} />
              <span className="text-[12px] tabular-nums">{liked ? 187 : 186}</span>
            </button>
            <button type="button" className="cursor-pointer hover:text-[#208bfe] transition-colors" aria-label={t('Share')}>
              <Share className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
