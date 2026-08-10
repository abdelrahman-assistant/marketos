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

  const config = EVENT_TYPE_CONFIG[evt.type]
  const Icon = config.icon
  const time = formatTime(evt.startDate)
  const TypeIcon = evt.type === 'task' ? CheckCircle2 : Icon
  const platforms = evt.type === 'content' && evt.platforms?.length ? evt.platforms : null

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
    <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden">
      {!evt.allDay && <span className="fc-event-time">{time}</span>}
      {platforms ? (
        <span className="flex shrink-0 items-center gap-0.5">
          {platforms.map((p) => (
            <PlatformTile key={p} platform={p} className="h-3.5 w-3.5 rounded-[4px]" />
          ))}
        </span>
      ) : (
        <TypeIcon className="h-3.5 w-3.5 shrink-0" style={{ color: evt.color }} />
      )}
      <span className="fc-event-title min-w-0 flex-1 truncate text-left">{evt.title}</span>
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
