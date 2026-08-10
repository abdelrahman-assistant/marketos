'use client'

import { CheckCircle2 } from 'lucide-react'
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
}

interface CalendarEventContentProps {
  /** Normalized event (Marketing Calendar). */
  event?: CalendarEvent
  /** Legacy content row (public share page). */
  content?: LegacyCalendarContent | null
  viewType: string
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

  if (viewType === 'timeGridWeek' || viewType === 'timeGridDay') {
    return (
      <div
        className="fc-custom-event-card flex flex-col justify-between min-w-0 h-full p-2 rounded-[8px] gap-1 overflow-hidden transition-all"
        style={{
          backgroundColor: `color-mix(in srgb, ${evt.color} 22%, var(--color-surface, #1e293b))`,
          border: `1px solid color-mix(in srgb, ${evt.color} 40%, transparent)`,
          borderLeft: `4px solid ${evt.color}`,
          boxShadow: '0 2px 6px rgba(0, 0, 0, 0.12)',
        }}
      >
        <div className="flex items-center justify-between gap-1 min-w-0">
          <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider truncate" style={{ color: evt.color }}>
            <TypeIcon className="h-3 w-3 shrink-0" />
            {config.shortLabel}
          </span>
          {!evt.allDay && (
            <span
              className="px-1.5 py-0.5 rounded text-[9px] font-bold tabular-nums shrink-0"
              style={{
                backgroundColor: `color-mix(in srgb, ${evt.color} 32%, transparent)`,
                color: `color-mix(in srgb, ${evt.color} 5%, #ffffff)`,
              }}
            >
              {time}
            </span>
          )}
        </div>

        <span className="fc-event-title font-semibold text-xs text-[var(--color-text-primary)] line-clamp-2 leading-snug">
          {evt.title}
        </span>

        <div className="flex items-center justify-between gap-1 shrink-0 mt-auto pt-0.5">
          {platforms ? (
            <div className="flex items-center gap-1">
              {platforms.map((p) => (
                <PlatformTile key={p} platform={p} className="h-3.5 w-3.5 rounded-[4px]" />
              ))}
            </div>
          ) : (
            <span className="text-[10px] font-medium text-[var(--color-text-muted)] truncate">{config.label}</span>
          )}

          {evt.status && (
            <span
              className="h-2 w-2 rounded-full shrink-0 shadow-sm"
              style={{
                backgroundColor:
                  evt.status === 'published'
                    ? '#10b981'
                    : evt.status === 'scheduled'
                    ? '#3b82f6'
                    : evt.status === 'in_progress'
                    ? '#f59e0b'
                    : '#94a3b8',
              }}
              title={`Status: ${evt.status}`}
            />
          )}
        </div>
      </div>
    )
  }

  return (
    <div
      className={`fc-custom-event-card group flex min-w-0 flex-1 items-center gap-1.5 px-2 py-1 rounded-[6px] text-xs font-medium transition-all ${
        isHoliday ? 'fc-holiday-card' : ''
      }`}
      style={{
        backgroundColor: isHoliday
          ? 'color-mix(in srgb, #f59e0b 16%, var(--color-surface, #1e293b))'
          : `color-mix(in srgb, ${evt.color} 18%, var(--color-surface, #1e293b))`,
        border: `1px solid color-mix(in srgb, ${evt.color} 35%, transparent)`,
        borderLeft: `3.5px solid ${evt.color}`,
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
      }}
    >
      {!evt.allDay && (
        <span
          className="fc-event-time shrink-0 rounded px-1 py-0.5 text-[10px] font-bold tabular-nums tracking-tight"
          style={{
            backgroundColor: `color-mix(in srgb, ${evt.color} 28%, transparent)`,
            color: `color-mix(in srgb, ${evt.color} 5%, #ffffff)`,
          }}
        >
          {time}
        </span>
      )}

      {platforms ? (
        <span className="flex shrink-0 items-center gap-0.5">
          {platforms.slice(0, 2).map((p) => (
            <PlatformTile key={p} platform={p} className="h-3.5 w-3.5 rounded-[3px]" />
          ))}
          {platforms.length > 2 && (
            <span className="text-[9px] font-bold text-[var(--color-text-muted)]">+{platforms.length - 2}</span>
          )}
        </span>
      ) : (
        <TypeIcon
          className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:scale-110"
          style={{ color: evt.color }}
        />
      )}

      <span className="fc-event-title min-w-0 flex-1 truncate text-left font-semibold text-[11px] leading-tight text-[var(--color-text-primary)]">
        {evt.title}
      </span>

      {evt.status && (
        <span
          className="h-1.5 w-1.5 rounded-full shrink-0 shadow-sm"
          style={{
            backgroundColor:
              evt.status === 'published'
                ? '#10b981'
                : evt.status === 'scheduled'
                ? '#3b82f6'
                : evt.status === 'in_progress'
                ? '#f59e0b'
                : '#94a3b8',
          }}
          title={`Status: ${evt.status}`}
        />
      )}
    </div>
  )
}

function legacyToEvent(content: LegacyCalendarContent): CalendarEvent {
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
  }
}
