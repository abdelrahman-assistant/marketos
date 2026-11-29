'use client'

import { CheckCircle2, Clock } from 'lucide-react'
import { EVENT_TYPE_CONFIG } from '@/lib/calendar/types'
import type { CalendarEvent } from '@/lib/calendar/types'
import { formatTime } from '@/lib/calendar-utils'
import { PlatformTile } from './platform-icons'

/** Legacy row shape used by the public share page. */
export interface LegacyCalendarContent {
  id: string
  title: string | null
  caption: string | null
  planned_at?: string | null
  scheduled_at?: string | null
  status?: string
  platform?: string | null
  platforms?: string[]
}

interface CalendarEventContentProps {
  /** Normalized event (Marketing Calendar). */
  event?: CalendarEvent
  /** Legacy content row (public share page). */
  content?: LegacyCalendarContent | null
  viewType: string
}

function formatTimeRange(startIso: string, endIso: string | null, allDay: boolean): string {
  if (allDay) return 'All day'
  const startTime = formatTime(startIso)
  if (!endIso) return startTime
  const endTime = formatTime(endIso)
  return `${startTime} – ${endTime}`
}

export function CalendarEventContent({ event, content, viewType }: CalendarEventContentProps) {
  const evt = event ?? (content ? legacyToEvent(content) : undefined)
  if (!evt) return null

  const config = EVENT_TYPE_CONFIG[evt.type] || EVENT_TYPE_CONFIG.custom
  const Icon = config.icon
  const time = formatTime(evt.startDate)
  const TypeIcon = evt.type === 'task' ? CheckCircle2 : Icon
  const platforms = evt.type === 'content' && evt.platforms?.length ? evt.platforms : null
  const isHoliday = evt.type === 'holiday'
  const isTimeGrid = viewType === 'timeGridWeek' || viewType === 'timeGridDay'

  // Week & Day view: block cards with time range, type badge, title, platforms/assignee
  if (isTimeGrid) {
    const timeRangeStr = formatTimeRange(evt.startDate, evt.endDate, evt.allDay)

    return (
      <div
        className="fc-custom-event-card flex flex-col justify-between min-w-0 h-full p-2 rounded-[8px] gap-1 overflow-hidden transition-all select-none group"
        style={{
          backgroundColor: isHoliday
            ? 'color-mix(in srgb, #f59e0b 16%, var(--color-surface, #ffffff))'
            : `color-mix(in srgb, ${evt.color} 15%, var(--color-surface, #ffffff))`,
          border: `1px solid color-mix(in srgb, ${evt.color} 30%, transparent)`,
          borderLeft: `3.5px solid ${evt.color}`,
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        <div className="flex items-center justify-between gap-1 min-w-0">
          <span
            className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider truncate"
            style={{ color: evt.color }}
          >
            <TypeIcon className="h-3 w-3 shrink-0" />
            {config.shortLabel}
          </span>

          <div className="flex items-center gap-1 shrink-0">
            {platforms && (
              <div className="flex items-center gap-0.5">
                {platforms.slice(0, 2).map((p) => (
                  <PlatformTile key={p} platform={p} className="h-3.5 w-3.5 rounded-[3px]" />
                ))}
                {platforms.length > 2 && (
                  <span className="text-[9px] font-bold text-[var(--color-text-muted)]">
                    +{platforms.length - 2}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        <span className="fc-event-title font-semibold text-xs text-[var(--color-text-primary)] line-clamp-2 leading-snug">
          {evt.title}
        </span>

        <div className="flex items-center gap-1 text-[10px] text-[var(--color-text-muted)] font-medium">
          <Clock className="h-2.5 w-2.5 shrink-0 opacity-70" />
          <span className="tabular-nums truncate">{timeRangeStr}</span>
        </div>
      </div>
    )
  }

  // Month view: clean colored pill inside cells
  return (
    <div
      className={`fc-custom-event-card group flex min-w-0 flex-1 items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium transition-all select-none ${
        isHoliday ? 'fc-holiday-card' : ''
      }`}
      style={{
        backgroundColor: isHoliday
          ? 'color-mix(in srgb, #f59e0b 26%, var(--color-surface, #ffffff))'
          : `color-mix(in srgb, ${evt.color} 26%, var(--color-surface, #ffffff))`,
        border: `1px solid color-mix(in srgb, ${evt.color} 40%, transparent)`,
        borderLeft: `4px solid ${evt.color}`,
        boxShadow: 'var(--shadow-sm)',
      }}
    >
      {/* Colored Dot */}
      <span
        className="h-1.5 w-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: evt.color }}
        aria-hidden
      />

      {/* Time */}
      {!evt.allDay && (
        <span className="fc-event-time shrink-0 text-[10px] font-semibold tabular-nums text-[var(--color-text-muted)]">
          {time}
        </span>
      )}

      {/* Platforms */}
      {platforms && (
        <span className="flex shrink-0 items-center gap-0.5">
          {platforms.slice(0, 1).map((p) => (
            <PlatformTile key={p} platform={p} className="h-3 w-3 rounded-[2px]" />
          ))}
        </span>
      )}

      {/* Title */}
      <span className="fc-event-title min-w-0 flex-1 truncate text-left font-semibold text-[11px] leading-tight text-[var(--color-text-primary)]">
        {evt.title}
      </span>
    </div>
  )
}

function legacyToEvent(content: LegacyCalendarContent): CalendarEvent {
  const platforms = content.platforms?.length
    ? content.platforms
    : content.platform
      ? [content.platform]
      : undefined
  return {
    id: content.id,
    type: 'content',
    title: content.title || content.caption || 'Untitled',
    startDate: content.planned_at || content.scheduled_at || new Date().toISOString(),
    endDate: null,
    allDay: false,
    color: EVENT_TYPE_CONFIG.content.color,
    sourceId: content.id,
    sourceTable: 'content',
    assignee: null,
    description: content.caption || null,
    status: content.status,
    platforms,
  }
}
