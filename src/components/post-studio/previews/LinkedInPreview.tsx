'use client'

import { useState } from 'react'
import { ThumbsUp, MessageSquare, Repeat2, Send, MoreHorizontal, Globe2, Plus } from 'lucide-react'
import { PostMedia } from './PostMedia'
import { VerifiedBadge } from './VerifiedBadge'
import { useI18n } from '@/components/I18nProvider'

interface PreviewData {
  title?: string
  caption: string
  mediaUrls: string[]
  theme?: 'light' | 'dark'
  brandName?: string
}

export function LinkedInPreview({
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
          ? 'border-zinc-800 bg-[#1B1F23] text-white'
          : 'border-zinc-200 bg-[#FFFFFF] text-zinc-900'
      }`}
    >
      {/* Header */}
      <div className="flex items-start gap-3 px-4 pt-3.5 pb-2">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[#0A66C2] text-sm font-bold text-white shadow-xs">
          in
        </div>
        <div className="min-w-0 flex-1 leading-tight">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-[13.5px] font-semibold">{brandName}</span>
            <VerifiedBadge className="h-3.5 w-3.5 shrink-0" fill="#0A66C2" />
            <span className={`text-xs ${isDark ? 'text-zinc-400' : 'text-zinc-500'}`}>· 1st</span>
          </div>
          <p className={`truncate text-[11px] ${isDark ? 'text-zinc-400' : 'text-zinc-500'}`}>
            {t('Innovative Marketing & SaaS Growth')}
          </p>
          <div className={`flex items-center gap-1 text-[10.5px] ${isDark ? 'text-zinc-500' : 'text-zinc-400'}`}>
            <span>{t('Now')}</span>
            <span>·</span>
            <Globe2 className="h-3 w-3" />
          </div>
        </div>
        <button
          type="button"
          className="flex h-7 items-center gap-1 rounded-full border border-[#0A66C2] px-2.5 text-xs font-semibold text-[#0A66C2] hover:bg-[#0A66C2]/10 transition-colors cursor-pointer"
        >
          <Plus className="h-3 w-3" />
          <span>{t('Follow')}</span>
        </button>
      </div>

      {/* Post Title (if exists) */}
      {title && (
        <p className="px-4 pt-1 font-bold text-[14px] leading-snug">
          {title}
        </p>
      )}

      {/* Post Text */}
      <p className={`whitespace-pre-line px-4 pb-3 pt-1 text-[13px] leading-relaxed ${isDark ? 'text-zinc-200' : 'text-zinc-800'}`}>
        {body}
      </p>

      {/* Media */}
      {mediaUrls.length > 0 && (
        <div className={`border-y ${isDark ? 'border-zinc-800' : 'border-zinc-200'}`}>
          <PostMedia urls={mediaUrls} aspect="video" />
        </div>
      )}

      {/* Social engagement stats */}
      <div className={`flex items-center justify-between px-4 py-2 text-[11px] border-b ${
        isDark ? 'border-zinc-800/80 text-zinc-400' : 'border-zinc-100 text-zinc-500'
      }`}>
        <span className="flex items-center gap-1">
          <span className="flex -space-x-1">
            <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#0A66C2] text-[9px] text-white">👍</span>
            <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#DF704D] text-[9px] text-white">👏</span>
            <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#6DAE43] text-[9px] text-white">💡</span>
          </span>
          <span className="ml-1 tabular-nums">{liked ? '43' : '42'}</span>
        </span>
        <span className="tabular-nums">6 comments · 3 reposts</span>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-4 px-2 py-1">
        {[
          {
            icon: ThumbsUp,
            label: 'Like',
            active: liked,
            onClick: () => setLiked(!liked),
            color: 'text-[#0A66C2]',
          },
          { icon: MessageSquare, label: 'Comment', active: false, onClick: () => {} },
          { icon: Repeat2, label: 'Repost', active: false, onClick: () => {} },
          { icon: Send, label: 'Send', active: false, onClick: () => {} },
        ].map((b) => {
          const Icon = b.icon
          return (
            <button
              key={b.label}
              type="button"
              onClick={b.onClick}
              className={`flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                b.active
                  ? 'text-[#0A66C2] font-semibold'
                  : isDark
                    ? 'text-zinc-400 hover:bg-zinc-800 hover:text-white'
                    : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
              }`}
            >
              <Icon className={`h-4 w-4 ${b.active ? 'fill-current' : ''}`} />
              <span className="hidden sm:inline">{t(b.label)}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
