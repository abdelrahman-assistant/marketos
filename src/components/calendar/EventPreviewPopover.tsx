'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowUpRight, Clock, User } from 'lucide-react'
import { EVENT_TYPE_CONFIG } from '@/lib/calendar/types'
import type { CalendarEvent } from '@/lib/calendar/types'
import { formatTime } from '@/lib/calendar-utils'
import { PlatformTile } from '@/components/platform-icons'
import { useI18n } from '@/components/I18nProvider'
import { fmtDate } from '@/lib/format-localized'


const PREVIEW_WIDTH = 288
const PREVIEW_V_PAD = 10

function formatDateTimeRange(event: CalendarEvent): string {
  const start = new Date(event.startDate)
  const dateLabel = fmtDate(start, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
  if (event.allDay) return dateLabel
  const end = event.endDate ? new Date(event.endDate) : null
  const startTime = formatTime(event.startDate)
  if (!end || end.getTime() <= start.getTime()) return `${dateLabel} · ${startTime}`
  return `${dateLabel} · ${startTime} – ${formatTime(event.endDate)}`
}

interface EventPreviewPopoverProps {
  event: CalendarEvent
  anchor: HTMLElement
  onEnter: () => void
  onOpen: (event: CalendarEvent) => void
  onClose: () => void
}

export function EventPreviewPopover({ event, anchor, onEnter, onOpen, onClose }: EventPreviewPopoverProps) {
  const { t } = useI18n()
  const ref = useRef<HTMLDivElement>(null)
  const placementRef = useRef<'above' | 'below'>('below')
  const [pos, setPos] = useState<{ top: number; left: number; placement: 'above' | 'below' } | null>(null)

  useLayoutEffect(() => {
    const compute = () => {
      const rect = anchor.getBoundingClientRect()
      const spaceBelow = window.innerHeight - rect.bottom
      const spaceAbove = rect.top
      const placement: 'above' | 'below' = spaceBelow >= 220 || spaceBelow > spaceAbove ? 'below' : 'above'
      placementRef.current = placement
      const top = placement === 'below' ? rect.bottom + PREVIEW_V_PAD : rect.top - PREVIEW_V_PAD
      let left = rect.left + rect.width / 2 - PREVIEW_WIDTH / 2
      left = Math.max(8, Math.min(left, window.innerWidth - PREVIEW_WIDTH - 8))
      setPos({ top, left, placement })
    }
    const raf = window.requestAnimationFrame(compute)
    return () => window.cancelAnimationFrame(raf)
  }, [anchor])

  // Reposition on scroll/resize of the anchor's scroll containers.
  useEffect(() => {
    if (!pos) return
    const recompute = () => {
      const rect = anchor.getBoundingClientRect()
      const top = placementRef.current === 'below' ? rect.bottom + PREVIEW_V_PAD : rect.top - PREVIEW_V_PAD
      let left = rect.left + rect.width / 2 - PREVIEW_WIDTH / 2
      left = Math.max(8, Math.min(left, window.innerWidth - PREVIEW_WIDTH - 8))
      setPos((p) => (p ? { ...p, top, left } : p))
    }
    window.addEventListener('scroll', recompute, true)
    window.addEventListener('resize', recompute)
    return () => {
      window.removeEventListener('scroll', recompute, true)
      window.removeEventListener('resize', recompute)
    }
  }, [anchor, pos])

  if (!pos) return null

  const config = EVENT_TYPE_CONFIG[event.type]
  const Icon = config.icon
  const platforms = event.type === 'content' && event.platforms?.length ? event.platforms : null
  const description = event.description
    ? event.description.length > 100
      ? `${event.description.slice(0, 100).trimEnd()}…`
      : event.description
    : null

  return createPortal(
    <div
      ref={ref}
      role="tooltip"
      onMouseEnter={onEnter}
      onMouseLeave={onClose}
      className="pointer-events-auto fixed z-[1200] w-72 animate-in fade-in-0 zoom-in-95 duration-150"
      style={pos.placement === 'above' ? { bottom: window.innerHeight - pos.top, left: pos.left } : { top: pos.top, left: pos.left }}
    >
      <div className="relative overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-xl)]">
        <div
          className="absolute inset-x-0 top-0 h-16 opacity-15 pointer-events-none"
          style={{ background: `radial-gradient(circle at 20% 0%, ${event.color}, transparent 70%)` }}
        />
        <div className="relative flex items-center justify-between gap-2 border-b border-[var(--color-border)] px-3.5 py-2.5">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
            style={{
              backgroundColor: `color-mix(in srgb, ${event.color} 18%, transparent)`,
              color: event.color,
              border: `1px solid color-mix(in srgb, ${event.color} 35%, transparent)`,
            }}
          >
            <Icon className="h-3 w-3" />
            {t(config.label)}
          </span>
          {platforms && (
            <span className="flex items-center gap-1">
              {platforms.map((p) => (
                <PlatformTile key={p} platform={p} className="h-3.5 w-3.5 rounded-[4px]" />
              ))}
            </span>
          )}
        </div>

        <div className="px-3.5 py-2.5">
          <p className="break-words text-[13px] font-semibold leading-snug text-[var(--color-text-primary)]">
            {event.title}
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-[11px] text-[var(--color-text-muted)]">
            <Clock className="h-3 w-3 shrink-0" />
            {formatDateTimeRange(event)}
          </p>
          {description && (
            <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--color-text-secondary)]">
              {description}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-[var(--color-border)] bg-[var(--color-surface-secondary)]/50 px-3.5 py-2">
          {event.assignee ? (
            <span className="flex min-w-0 items-center gap-1.5 text-[11px] text-[var(--color-text-secondary)]">
              {event.assignee.avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={event.assignee.avatar}
                  alt=""
                  className="h-4 w-4 shrink-0 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)]/15 text-[9px] font-bold text-[var(--color-primary)]">
                  {event.assignee.name.charAt(0)}
                </span>
              )}
              <span className="truncate">{event.assignee.name}</span>
            </span>
          ) : (
            <span className="flex items-center gap-1.5 text-[11px] text-[var(--color-text-muted)]">
              <User className="h-3 w-3" />
              {t('Unassigned')}
            </span>
          )}
          <button
            type="button"
            onClick={() => onOpen(event)}
            className="flex shrink-0 cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-[var(--color-primary)] transition-colors hover:bg-[var(--color-primary)]/10"
          >
            {t('View details')}
            <ArrowUpRight className="h-3 w-3" />
          </button>
        </div>

        <span
          aria-hidden
          className={`absolute h-2.5 w-2.5 rotate-45 border-[var(--color-border)] bg-[var(--color-surface)] ${
            pos.placement === 'below'
              ? '-top-[5px] border-t border-l'
              : '-bottom-[5px] border-b border-r'
          }`}
          style={{ left: 'calc(50% - 5px)' }}
        />
      </div>
    </div>,
    document.body,
  )
}
