'use client'

import { useState, useCallback } from 'react'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import { getPlatformColor } from '@/components/PlatformSelector'
import type { Content } from '@/types'
import type { DatesSetArg } from '@fullcalendar/core'

function contentToEvent(c: Content) {
  return {
    id: c.id,
    title: c.title || c.caption || 'Untitled',
    start: c.scheduled_at || undefined,
    allDay: true as const,
    backgroundColor: getPlatformColor(c.platform),
    borderColor: 'transparent',
    textColor: '#fff',
  }
}

interface PublicCalendarClientProps {
  slug: string
  initialContent: Content[]
}

export function PublicCalendarClient({ slug, initialContent }: PublicCalendarClientProps) {
  const [contents, setContents] = useState<Content[]>(initialContent)

  const handleDatesSet = useCallback(async (arg: DatesSetArg) => {
    const start = arg.start.toISOString()
    const end = arg.end.toISOString()
    try {
      const res = await fetch('/api/public-content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, start, end }),
      })
      if (res.ok) {
        const data = await res.json()
        setContents(data)
      }
    } catch {
      // silently fail — calendar keeps showing previous data
    }
  }, [slug])

  const events = contents.map(contentToEvent)

  return (
    <FullCalendar
      plugins={[dayGridPlugin as any]}
      initialView="dayGridMonth"
      headerToolbar={{
        left: 'prev,next today',
        center: 'title',
        right: '',
      }}
      events={events as any}
      datesSet={handleDatesSet as any}
      height="auto"
      dayMaxEventRows={3}
      moreLinkText={(n) => `+${n} more`}
      eventDisplay="block"
      displayEventTime={false}
      fixedWeekCount={false}
      locale="en"
      dayHeaderFormat={{ weekday: 'short' }}
      noEventsText="Nothing scheduled"
    />
  )
}
