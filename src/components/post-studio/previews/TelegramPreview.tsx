'use client'

import { useI18n } from '@/components/I18nProvider'
import { PostMedia } from './PostMedia'

interface PreviewData {
  caption: string
  mediaUrls?: string[]
  theme?: 'light' | 'dark'
  brandName?: string
}

export function TelegramPreview({ caption, mediaUrls = [], theme = 'dark', brandName = 'MarketOS' }: PreviewData) {
  const { t } = useI18n()
  const isDark = theme === 'dark'
  const text = caption || t('Your message will appear here…')
  return (
    <div className={`mx-auto w-full max-w-[380px] p-4 ${isDark ? 'bg-[#0e1621] text-white' : 'bg-[#dfe9d6] text-[#111]'}`}>
      <div className={`max-w-[92%] overflow-hidden rounded-2xl rounded-bl-md ${isDark ? 'bg-[#182533]' : 'bg-white'}`}>
        <div className="px-3 pt-2 text-[13px] font-semibold text-[#3fa9f5]" dir="auto">{brandName}</div>
        {mediaUrls.length > 0 && <div className="mt-1"><PostMedia urls={mediaUrls} aspect="video" /></div>}
        <p className="whitespace-pre-wrap break-words px-3 py-2 text-[14px] leading-relaxed" dir="auto">{text}</p>
        <div className={`px-3 pb-2 text-end text-[11px] ${isDark ? 'text-white/50' : 'text-black/40'}`}>12:00</div>
      </div>
    </div>
  )
}
