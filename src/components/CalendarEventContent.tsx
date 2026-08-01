'use client'

import { getPlatformLabel } from './PlatformSelector'
import { PlatformIcon } from './PlatformIcon'
import { formatTime } from '@/lib/calendar-utils'
import type { Content } from '@/types'

interface CalendarEventContentProps {
  content: Content
  viewType: string
}

export function CalendarEventContent({ content, viewType }: CalendarEventContentProps) {
  const time = formatTime(content.scheduled_at)
  const title = content.title || content.caption || 'Untitled'

  if (viewType === 'timeGridWeek' || viewType === 'timeGridDay') {
    return (
      <div className="flex flex-col justify-between min-w-0 h-full gap-0.5 overflow-hidden">
        <span className="event-platform truncate">{getPlatformLabel(content.platform)}</span>
        <span className="fc-event-title truncate">{title}</span>
        <span className="fc-event-time">{time}</span>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-1.5 min-w-0">
      <PlatformIcon platform={content.platform} className="h-3 w-3 shrink-0" />
      <span className="fc-event-time text-[0.6rem] font-semibold opacity-80 shrink-0">{time}</span>
      <span className="fc-event-title truncate">{title}</span>
    </div>
  )
}
