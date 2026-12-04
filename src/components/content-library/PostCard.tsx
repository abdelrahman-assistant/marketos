'use client'

import { useState, useEffect, useRef } from 'react'
import { MoreHorizontal, Image as ImageIcon, CalendarClock, Clock, Check } from 'lucide-react'
import { PlatformBadge } from '@/components/PlatformBadge'
import { ContentStatusBadge } from '@/components/content-library/ContentStatusBadge'
import type { Content } from '@/types'
import { useI18n } from '@/components/I18nProvider'
import { fmtDate } from '@/lib/format-localized'


function RelativeTime({ date }: { date: string }) {
  const { t } = useI18n()
  const [label, setLabel] = useState('')

  useEffect(() => {
    const update = () => {
      const diff = Date.now() - new Date(date).getTime()
      const mins = Math.floor(diff / 60000)
      // Translate the label itself: building "51m ago" and passing it through t() left the
      // English text untouched because no phrase map entry matches a number.
      if (mins < 1) setLabel(t('just now'))
      else if (mins < 60) setLabel(t('{mins}m ago', { mins }))
      else if (mins < 1440) setLabel(t('{hours}h ago', { hours: Math.floor(mins / 60) }))
      else if (mins < 10080) setLabel(t('{days}d ago', { days: Math.floor(mins / 1440) }))
      else setLabel(fmtDate(date, { month: 'short', day: 'numeric', year: 'numeric' }))
    }
    update()
    const interval = setInterval(update, 60000)
    return () => clearInterval(interval)
  }, [date, t])

  return <span>{label}</span>
}

interface PostCardProps {
  content: Content
  canManage: boolean
  onOpen: () => void
  onDelete: () => void
  onShare?: () => void
}

export function PostCard({ content, canManage, onOpen, onDelete, onShare }: PostCardProps) {
  const { t } = useI18n()
  const [menuOpen, setMenuOpen] = useState(false)
  // A cover that fails to load (deleted upload, expired link) falls back to the
  // placeholder instead of the browser's broken-image icon.
  const [coverBroken, setCoverBroken] = useState(false)
  const coverImgRef = useRef<HTMLImageElement | null>(null)
  useEffect(() => {
    // With SSR the cover request can fail before hydration attaches onError,
    // so check the element's final state once mounted as well.
    const el = coverImgRef.current
    if (el && el.complete && el.naturalWidth === 0) setCoverBroken(true)
  }, [])
  const cover = coverBroken ? undefined : content.media_urls?.[0]

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onOpen()
        }
      }}
      className="group relative flex flex-col overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] cursor-pointer transition-all duration-150 hover:border-[var(--color-primary)]/40 hover:shadow-[var(--shadow-md)]"
    >
      <div className="relative aspect-video bg-[var(--color-surface-secondary)] overflow-hidden">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            ref={coverImgRef}
            src={cover}
            alt=""
            onError={() => setCoverBroken(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <ImageIcon className="h-8 w-8 text-[var(--color-text-muted)]/50" />
          </div>
        )}
        {(() => {
          const list = Array.isArray(content.platforms) ? content.platforms : content.platform ? [content.platform] : []
          return list.length ? (
            <div className="absolute top-2.5 start-2.5 flex flex-wrap gap-1">
              {list.slice(0, 2).map((p) => <PlatformBadge key={p} platform={p} />)}
            </div>
          ) : null
        })()}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="text-xs text-[var(--color-text-muted)] line-clamp-3 leading-relaxed">
          {content.caption || t('No caption yet')}
        </p>

        {content.status === 'approved' && (
          <p
            data-qa="approved-line"
            className="flex items-center gap-1.5 text-[11.5px] font-medium text-[var(--color-success)]"
          >
            <Check className="h-3 w-3 shrink-0" strokeWidth={2.5} />
            <span className="truncate">
              {t('Approved')}{content.approver_name ? ` · ${content.approver_name}` : ''}
            </span>
          </p>
        )}

        <div className="mt-auto flex items-center justify-between pt-2">
          <ContentStatusBadge status={content.status} />
          <span className="flex min-w-0 items-center gap-1 text-[11px] text-[var(--color-text-muted)]">
            {content.status === 'published' && content.published_at ? (
              <>
                <CalendarClock className="h-3 w-3 shrink-0" />
                <span className="truncate">{fmtDate(content.published_at, { month: 'short', day: 'numeric' })}</span>
              </>
            ) : content.planned_at ? (
              <>
                <CalendarClock className="h-3 w-3 shrink-0" />
                <span className="truncate">{fmtDate(content.planned_at, { month: 'short', day: 'numeric' })}</span>
              </>
            ) : (
              <>
                <Clock className="h-3 w-3 shrink-0" />
                <RelativeTime date={content.updated_at || content.created_at} />
              </>
            )}
          </span>
        </div>
      </div>

      {canManage && (
        <div className="absolute top-2 end-2">
          <button
            onClick={(e) => {
              e.stopPropagation()
              setMenuOpen((v) => !v)
            }}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-black text-white opacity-0 transition-opacity group-hover:opacity-100 cursor-pointer"
            aria-label={t('Post actions')}
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
          {menuOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
              <div className="absolute end-0 top-9 z-20 w-36 overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-lg)]">
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    setMenuOpen(false)
                    onOpen()
                  }}
                  className="w-full px-3 py-2 text-start text-xs text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] cursor-pointer"
                >
                  {t('Edit')}
                </button>
                {onShare && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      setMenuOpen(false)
                      onShare()
                    }}
                    className="w-full px-3 py-2 text-start text-xs text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] cursor-pointer"
                  >
                    {t('Share')}
                  </button>
                )}
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    setMenuOpen(false)
                    onDelete()
                  }}
                  className="w-full px-3 py-2 text-start text-xs text-[var(--color-danger)] hover:bg-[var(--color-danger)]/5 cursor-pointer"
                >
                  {t('Delete')}
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
