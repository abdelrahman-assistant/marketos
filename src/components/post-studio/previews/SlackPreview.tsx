'use client'

import { useState } from 'react'
import { Hash, ChevronDown, Bell, UserPlus } from 'lucide-react'
import { useI18n } from '@/components/I18nProvider'
import { PostMedia } from './PostMedia'

interface PreviewData {
  caption: string
  mediaUrls?: string[]
  theme?: 'light' | 'dark'
  brandName?: string
  brandHandle?: string
}

export function SlackPreview({
  caption,
  mediaUrls = [],
  theme = 'dark',
  brandName = 'MarketOS',
}: PreviewData) {
  const { t } = useI18n()
  const [reacted, setReacted] = useState(false)
  const post = caption || t('Your message will appear here…')
  const isDark = theme === 'dark'

  const renderText = (text: string) =>
    text.split(/(\s+)/).map((part, i) =>
      part.startsWith('#') || part.startsWith('@') || part.startsWith('http') ? (
        <span key={i} className={`${isDark ? 'text-[#42a5f5]' : 'text-[#1264a3]'} hover:underline cursor-pointer`}>{part}</span>
      ) : (
        part
      ),
    )

  return (
    <div
      className={`mx-auto w-full max-w-[380px] overflow-hidden transition-colors ${
        isDark ? 'bg-[#1a1d21] text-[#d1d2d3]' : 'bg-white text-[#1d1c1d]'
      }`}
    >
      {/* Channel header */}
      <div
        className={`flex items-center justify-between border-b px-3.5 py-2 ${
          isDark ? 'border-[#2c2f33]' : 'border-[#e2e2e2]'
        }`}
      >
        <div className="flex items-center gap-1">
          <Hash className={`h-4 w-4 ${isDark ? 'text-[#9a9b9e]' : 'text-[#616061]'}`} />
          <span className="text-[15px] font-bold">social</span>
          <ChevronDown className={`h-3.5 w-3.5 ${isDark ? 'text-[#9a9b9e]' : 'text-[#616061]'}`} />
        </div>
        <div className={`flex items-center gap-3 ${isDark ? 'text-[#9a9b9e]' : 'text-[#616061]'}`}>
          <UserPlus className="h-4 w-4" />
          <Bell className="h-4 w-4" />
        </div>
      </div>

      {/* Message row */}
      <div className={`flex items-start gap-2.5 px-3.5 py-3 ${isDark ? 'hover:bg-[#222529]' : 'hover:bg-[#f8f8f8]'} transition-colors`}>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-gradient-to-tr from-[#E01E5A] to-[#7c1d3f] text-sm font-bold text-white">
          {brandName.charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 leading-tight">
            <span className={`text-[15px] font-bold ${isDark ? 'text-white' : 'text-[#1d1c1d]'}`}>{brandName}</span>
            <span className={`rounded px-1 py-px text-[10px] font-semibold ${isDark ? 'bg-[#2c2f33] text-[#9a9b9e]' : 'bg-[#dddddd] text-[#616061]'}`}>
              APP
            </span>
            <span className={`text-[11px] ${isDark ? 'text-[#9a9b9e]' : 'text-[#616061]'}`}>6:05 AM</span>
          </div>

          <p className="mt-0.5 whitespace-pre-line text-[15px] leading-snug">{renderText(post)}</p>

          {mediaUrls.length > 0 && (
            <div className={`mt-2 overflow-hidden rounded-lg border ${isDark ? 'border-[#2c2f33]' : 'border-[#dddddd]'}`}>
              <PostMedia urls={mediaUrls} aspect="video" />
            </div>
          )}

          {/* Reaction pills */}
          <div className="mt-2 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setReacted(!reacted)}
              className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-[12px] cursor-pointer transition-colors ${
                reacted
                  ? isDark
                    ? 'border-[#1e4d7b] bg-[#0e2a44] text-[#42a5f5]'
                    : 'border-[#1d9bd1]/40 bg-[#e8f5fb] text-[#1264a3]'
                  : isDark
                    ? 'border-[#3a3d42] bg-[#222529] text-[#d1d2d3] hover:border-[#565a60]'
                    : 'border-[#dddddd] bg-white text-[#1d1c1d] hover:border-[#bbbbbb]'
              }`}
              aria-label={t('Add reaction')}
            >
              <span>👍</span>
              <span className="tabular-nums font-semibold">{reacted ? 13 : 12}</span>
            </button>
            <span
              className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-[12px] ${
                isDark ? 'border-[#3a3d42] bg-[#222529] text-[#d1d2d3]' : 'border-[#dddddd] bg-white text-[#1d1c1d]'
              }`}
            >
              <span>🎉</span>
              <span className="tabular-nums font-semibold">24</span>
            </span>
          </div>
        </div>
      </div>

      {/* Message input hint */}
      <div className="px-3.5 pb-3">
        <div
          className={`rounded-lg border px-3 py-2 text-[13px] ${
            isDark ? 'border-[#3a3d42] bg-[#222529] text-[#9a9b9e]' : 'border-[#dddddd] bg-white text-[#9a9b9e]'
          }`}
        >
          {t('Message #social')}
        </div>
      </div>
    </div>
  )
}
