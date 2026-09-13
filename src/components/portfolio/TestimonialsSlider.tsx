'use client'

import { useState } from 'react'
import { Star, ChevronLeft, ChevronRight, Quote } from 'lucide-react'

interface TestimonialItem {
  id?: string
  name?: string
  title?: string
  photoUrl?: string
  text?: { en?: string; ar?: string } | string
  rating?: number
}

function pickText(text: TestimonialItem['text'], lang: 'ar' | 'en'): string {
  if (!text) return ''
  if (typeof text === 'string') return text
  return text[lang] || text.en || text.ar || ''
}

// CSS/scroll-snap slider — no carousel library. RTL-aware direction.
export function TestimonialsSlider({
  items,
  lang,
  accent,
}: {
  items: TestimonialItem[]
  lang: 'ar' | 'en'
  accent?: string
}) {
  const [index, setIndex] = useState(0)
  const list = items || []
  if (list.length === 0) return null

  const go = (dir: 1 | -1) => {
    setIndex((i) => (i + dir + list.length) % list.length)
  }

  const item = list[index]
  const rating = Math.min(5, Math.max(1, Number(item.rating) || 5))

  return (
    <div dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <div className="relative mx-auto max-w-2xl overflow-hidden">
        <div
          className="flex transition-transform duration-500 ease-in-out"
          style={{ transform: `translateX(${lang === 'ar' ? index * 100 : -index * 100}%)` }}
        >
          {list.map((t, i) => (
            <div key={t.id || i} className="w-full shrink-0 px-2">
              <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 text-center shadow-sm sm:p-8">
                <Quote className="mx-auto h-6 w-6 text-[var(--color-primary)] opacity-50" />
                <p className="mt-3 break-words text-[15px] leading-relaxed text-[var(--color-text)]">
                  {pickText(t.text, lang)}
                </p>
                <div className="mt-4 flex items-center justify-center gap-1" aria-label={`${rating} out of 5 stars`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      className={`h-4 w-4 ${n <= rating ? 'fill-amber-400 text-amber-400' : 'text-[var(--color-border)]'}`}
                    />
                  ))}
                </div>
                <div className="mt-4 flex items-center justify-center gap-3">
                  {t.photoUrl ? (
                    <img
                      src={t.photoUrl}
                      alt={t.name || 'Client'}
                      className="h-11 w-11 rounded-full border border-[var(--color-border)] object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div
                      className="flex h-11 w-11 items-center justify-center rounded-full text-sm font-bold text-white"
                      style={{ backgroundColor: accent || 'var(--color-primary)' }}
                    >
                      {(t.name || '?').charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className={lang === 'ar' ? 'text-right' : 'text-left'}>
                    <p className="text-sm font-bold text-[var(--color-text)]">{t.name}</p>
                    {!!t.title && (
                      <p className="text-xs text-[var(--color-text-muted)]">{t.title}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {list.length > 1 && (
        <div className="mt-4 flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => go(lang === 'ar' ? 1 : -1)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-border)] text-[var(--color-text-muted)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
            aria-label="Previous testimonial"
          >
            {lang === 'ar' ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
          <div className="flex gap-1.5">
            {list.map((t, i) => (
              <button
                key={t.id || i}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Go to testimonial ${i + 1}`}
                className={`h-1.5 rounded-full transition-all ${
                  i === index ? 'w-6 bg-[var(--color-primary)]' : 'w-1.5 bg-[var(--color-border)]'
                }`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => go(lang === 'ar' ? -1 : 1)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-border)] text-[var(--color-text-muted)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
            aria-label="Next testimonial"
          >
            {lang === 'ar' ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </button>
        </div>
      )}
    </div>
  )
}
