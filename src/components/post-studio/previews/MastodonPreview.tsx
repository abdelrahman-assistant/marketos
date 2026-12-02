'use client'

import { useState } from 'react'
import { MessageCircle, Repeat2, Star, Bookmark, Share } from 'lucide-react'
import { useI18n } from '@/components/I18nProvider'
import { PostMedia } from './PostMedia'

interface PreviewData {
  caption: string
  mediaUrls?: string[]
  theme?: 'light' | 'dark'
  brandName?: string
  brandHandle?: string
}

export function MastodonPreview({
  caption,
  mediaUrls = [],
  theme = 'dark',
  brandName = 'Your Brand',
  brandHandle = 'yourbrand',
}: PreviewData) {
  const { t } = useI18n()
  const [faved, setFaved] = useState(false)
  const [boosted, setBoosted] = useState(false)
  const post = caption || t('Your post will appear here…')
  const isDark = theme === 'dark'
  const handle = `@${brandHandle.replace('@', '')}`

  const renderText = (text: string) =>
    text.split(/(\s+)/).map((part, i) =>
      part.startsWith('#') || part.startsWith('@') || part.startsWith('http') ? (
        <span key={i} className={`${isDark ? 'text-[#8c8dff]' : 'text-[#6364ff]'} hover:underline cursor-pointer`}>{part}</span>
      ) : (
        part
      ),
    )

  return (
    <div
      className={`mx-auto w-full max-w-[380px] overflow-hidden border-b px-4 py-3 transition-colors ${
        isDark ? 'border-[#393f4f] bg-[#282c37] text-[#e6e6e6]' : 'border-[#c9d4e0] bg-white text-[#282c37]'
      }`}
    >
      <div className="flex items-start gap-2.5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-gradient-to-tr from-[#6364ff] to-[#3b3f9e] text-sm font-bold text-white">
          {brandName.charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-1.5 leading-tight">
            <span className={`truncate text-[14px] font-bold ${isDark ? 'text-white' : 'text-[#191b22]'}`}>{brandName}</span>
            <span className={`truncate text-[13px] ${isDark ? 'text-[#9baec8]' : 'text-[#6b7c93]'}`}>{handle}</span>
            <span className={`shrink-0 text-[13px] ${isDark ? 'text-[#9baec8]' : 'text-[#6b7c93]'}`}>· {t('now')}</span>
          </div>

          <p className="mt-1 whitespace-pre-line text-[14px] leading-snug">{renderText(post)}</p>

          {mediaUrls.length > 0 && (
            <div className={`mt-2 overflow-hidden rounded-lg border ${isDark ? 'border-[#393f4f]' : 'border-[#c9d4e0]'}`}>
              <PostMedia urls={mediaUrls} aspect="video" />
            </div>
          )}

          <div className={`mt-2.5 flex items-center justify-between ${isDark ? 'text-[#9baec8]' : 'text-[#6b7c93]'}`}>
            <button type="button" className="group flex items-center gap-1 cursor-pointer hover:text-[#8c8dff] transition-colors" aria-label={t('Reply')}>
              <MessageCircle className="h-[18px] w-[18px]" />
              <span className="text-[12px] tabular-nums">12</span>
            </button>
            <button
              type="button"
              onClick={() => setBoosted(!boosted)}
              className={`group flex items-center gap-1 cursor-pointer transition-colors ${boosted ? 'text-[#8cc054]' : 'hover:text-[#8cc054]'}`}
              aria-label={t('Boost')}
            >
              <Repeat2 className="h-[18px] w-[18px]" />
              <span className="text-[12px] tabular-nums">{boosted ? 25 : 24}</span>
            </button>
            <button
              type="button"
              onClick={() => setFaved(!faved)}
              className={`group flex items-center gap-1 cursor-pointer transition-colors ${faved ? 'text-[#ffc94d]' : 'hover:text-[#ffc94d]'}`}
              aria-label={t('Favourite')}
            >
              <Star className={`h-[18px] w-[18px] ${faved ? 'fill-[#ffc94d]' : ''}`} />
              <span className="text-[12px] tabular-nums">{faved ? 187 : 186}</span>
            </button>
            <button type="button" className="cursor-pointer hover:text-[#8c8dff] transition-colors" aria-label={t('Bookmark')}>
              <Bookmark className="h-4 w-4" />
            </button>
            <button type="button" className="cursor-pointer hover:text-[#8c8dff] transition-colors" aria-label={t('Share')}>
              <Share className="h-4 w-4" />
            </button>
          </div>

          <p className={`mt-2 text-[11px] ${isDark ? 'text-[#606984]' : 'text-[#9baec8]'}`}>{t('via MarketOS')}</p>
        </div>
      </div>
    </div>
  )
}
