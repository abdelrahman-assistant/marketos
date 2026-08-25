'use client'

import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { isVideoUrl } from '../StudioEditorPanel'
import { useI18n } from '@/components/I18nProvider'


interface PostMediaProps {
  urls: string[]
  aspect: 'square' | 'video'
}

export function PostMedia({ urls, aspect }: PostMediaProps) {
  const { t } = useI18n()
  const [index, setIndex] = useState(0)

  if (urls.length === 0) return null

  const current = urls[Math.min(index, urls.length - 1)]
  const isCarousel = urls.length > 1
  const aspectClass = aspect === 'square' ? 'aspect-square' : 'aspect-video'

  const go = (next: number) => {
    setIndex((next + urls.length) % urls.length)
  }

  return (
    <div>
      <div className={`relative ${aspectClass} w-full`}>
        {isVideoUrl(current) ? (
          <video src={current} className="h-full w-full object-cover" muted playsInline />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={current} alt="" className="h-full w-full object-cover" />
        )}

        {isCarousel && (
          <>
            <span className="absolute left-2 top-2 rounded-full bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white">
              {index + 1}/{urls.length}
            </span>
            <button
              onClick={() => go(index - 1)}
              className="absolute left-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white cursor-pointer hover:bg-black/70 transition-colors"
              aria-label={t('Previous image')}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => go(index + 1)}
              className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white cursor-pointer hover:bg-black/70 transition-colors"
              aria-label={t('Next image')}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        )}
      </div>

      {isCarousel && (
        <div className="hidden gap-1.5 overflow-x-auto px-3 py-2 scrollbar-thin xl:flex">
          {urls.map((url, i) => (
            <button
              key={url}
              onClick={() => setIndex(i)}
              className={`h-10 w-10 shrink-0 overflow-hidden rounded-[var(--radius-sm)] border-2 cursor-pointer transition-colors ${
                i === index ? 'border-[var(--color-primary)]' : 'border-transparent opacity-70 hover:opacity-100'
              }`}
              aria-label={`Go to image ${i + 1}`}
            >
              {isVideoUrl(url) ? (
                <video src={url} className="h-full w-full object-cover" muted playsInline />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={url} alt="" className="h-full w-full object-cover" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
