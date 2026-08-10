'use client'

import { EVENT_TYPE_CONFIG } from '@/lib/calendar/types'
import type { CalendarEvent } from '@/lib/calendar/types'
import { formatTime } from '@/lib/calendar-utils'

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

  const config = EVENT_TYPE_CONFIG[evt.type]
  const Icon = config.icon
  const time = formatTime(evt.startDate)

  if (viewType === 'timeGridWeek' || viewType === 'timeGridDay') {
    return (
      <div className="flex flex-col justify-between min-w-0 h-full gap-0.5 overflow-hidden">
        <span className="flex items-center gap-1 event-type truncate">
          <Icon className="h-3 w-3 shrink-0" style={{ color: evt.color }} />
          {config.label}
        </span>
        <span className="fc-event-title truncate">{evt.title}</span>
        {!evt.allDay && <span className="fc-event-time">{time}</span>}
      </div>
    )
  }

  return (
    <div className="flex items-center gap-1.5 min-w-0">
      <Icon className="h-3 w-3 shrink-0" style={{ color: evt.color }} />
      {!evt.allDay && (
        <span className="fc-event-time text-[0.6rem] font-semibold opacity-80 shrink-0">{time}</span>
      )}
      <span className="fc-event-title truncate">{evt.title}</span>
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
