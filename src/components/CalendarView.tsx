'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import {
  ChevronLeft, ChevronRight, CalendarDays,
  Clock, Plus, User, ChevronRight as ChevronRightIcon,
} from 'lucide-react'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import interactionPlugin from '@fullcalendar/interaction'
import { Button } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Skeleton'
import { ContentStatusBadge } from './content-library/ContentStatusBadge'
import { CalendarEventContent } from './CalendarEventContent'
import { QuickCreateModal } from './QuickCreateModal'
import { EventTypeFilter, loadSavedVisibleTypes } from './calendar/EventTypeFilter'
import { HolidaySelector, loadHolidayCountry } from './calendar/HolidaySelector'
import { EventDetailsModal } from './calendar/EventDetailsModal'
import { QuickCreatePopover } from './calendar/QuickCreatePopover'
import { useToast } from '@/components/ui/Toast'
import { getCalendarEvents, updateCalendarEvent } from '@/lib/actions/calendar'
import { updateContent } from '@/lib/actions/content'
import { updateTask } from '@/lib/actions/tasks'
import { updatePlanningItem } from '@/lib/actions/planning'
import { isPastDate } from '@/lib/calendar/validation'
import { EVENT_TYPE_CONFIG, type CalendarEvent, type CalendarEventType } from '@/lib/calendar/types'
import { contrastTextColor, formatTime, isSameDay } from '@/lib/calendar-utils'

type ViewType = 'month' | 'week' | 'day'

const viewConfig: Record<ViewType, string> = {
  month: 'dayGridMonth',
  week: 'timeGridWeek',
  day: 'timeGridDay',
}

// Reference-style compact labels and display order.
const VIEW_LABELS: Record<ViewType, string> = { month: 'Month', week: 'Week', day: 'Day' }
const VIEW_ORDER: ViewType[] = ['day', 'week', 'month']

function defaultRange() {
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth(), 1)
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 1)
  return { start: start.toISOString(), end: end.toISOString() }
}

/** Compact period title for the calendar header (e.g. "August 2026"). */
function periodLabel(view: ViewType, d: Date): string {
  const fmt = (x: Date, opts: Intl.DateTimeFormatOptions) =>
    x.toLocaleDateString('en-US', opts)
  if (view === 'day') {
    return fmt(d, { weekday: 'long', month: 'long', day: 'numeric' })
  }
  if (view === 'week') {
    const start = new Date(d)
    start.setDate(start.getDate() - start.getDay())
    const end = new Date(start)
    end.setDate(end.getDate() + 6)
    if (start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear()) {
      return `${fmt(start, { month: 'long', day: 'numeric' })} – ${fmt(end, { day: 'numeric', year: 'numeric' })}`
    }
    return `${fmt(start, { month: 'short', day: 'numeric' })} – ${fmt(end, { month: 'short', day: 'numeric', year: 'numeric' })}`
  }
  return fmt(d, { month: 'long', year: 'numeric' })
}

function toFCEvent(event: CalendarEvent) {
  return {
    id: event.id,
    title: event.title,
    start: event.startDate,
    end: event.endDate || undefined,
    allDay: event.allDay,
    backgroundColor: event.color,
    borderColor: 'transparent',
    textColor: contrastTextColor(event.color),
    extendedProps: { calendarEvent: event },
    classNames: event.type === 'holiday' ? ['holiday-event'] : [],
  }
}

interface CalendarViewProps {
  workspaceId: string
}

/** Compact card section used inside the calendar control sidebar. */
function ControlSection({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <section className="min-w-0 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3">
      <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
        {label}
      </p>
      {children}
    </section>
  )
}

export function CalendarView({ workspaceId }: CalendarViewProps) {
  const calendarRef = useRef<FullCalendar>(null)
  const gridRef = useRef<HTMLDivElement>(null)
  const [gridHeight, setGridHeight] = useState(0)
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  // Lazy init is safe: the calendar renders a skeleton until data loads, so
  // persisted filter preferences never cause a hydration mismatch.
  const [visibleTypes, setVisibleTypes] = useState<CalendarEventType[]>(loadSavedVisibleTypes)
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null)
  const [quickCreate, setQuickCreate] = useState<Date | null>(null)
  const [quickCreateContent, setQuickCreateContent] = useState<Date | null>(null)
  const [currentRange, setCurrentRange] = useState<{ start: string; end: string }>(defaultRange)
  const [viewDate, setViewDate] = useState<Date>(new Date())
  const [view, setView] = useState<ViewType>('month')
  const isDayView = view === 'day'
  const { toast } = useToast()

  // Lazy init is safe here: the initial render is a skeleton, so there is no
  // hydration mismatch when the stored holiday country differs on the client.
  const [country, setCountry] = useState<string | null>(() =>
    typeof window === 'undefined' ? null : loadHolidayCountry(),
  )

  const fetchEvents = useCallback(async (start: string, end: string, holidayCountry: string | null) => {
    try {
      const data = await getCalendarEvents(workspaceId, { start, end }, { country: holidayCountry })
      setEvents(data)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load calendar')
    } finally {
      setLoading(false)
    }
  }, [workspaceId])

  useEffect(() => {
    // Async fetch effect — state updates only resolve after the awaited action.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchEvents(currentRange.start, currentRange.end, country)
  }, [currentRange, country, fetchEvents])

  // In day view the FullCalendar instance is unmounted, so datesSet never
  // fires; refetch when day navigation walks beyond the loaded month window.
  useEffect(() => {
    if (view !== 'day') return
    const d = new Date(viewDate)
    const start = new Date(currentRange.start)
    const end = new Date(currentRange.end)
    if (d >= start && d < end) return
    const monthStart = new Date(d.getFullYear(), d.getMonth(), 1)
    const monthEnd = new Date(d.getFullYear(), d.getMonth() + 1, 1)
    // Async refetch — state resolves after the awaited server action.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchEvents(monthStart.toISOString(), monthEnd.toISOString(), country)
  }, [view, viewDate, currentRange, fetchEvents, country])

  // Keep the calendar grid pinned to the available viewport space: measure the
  // grid container so FullCalendar fills it exactly (no page scroll, no gap).
  useEffect(() => {
    const el = gridRef.current
    if (!el) return
    const measure = () => setGridHeight(el.clientHeight)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [isDayView])

  const handleDatesSet = useCallback((arg: { start: Date; end: Date }) => {
    setCurrentRange({
      start: arg.start.toISOString(),
      end: arg.end.toISOString(),
    })
    setViewDate(arg.start)
  }, [])

  const goPrev = useCallback(() => {
    if (view === 'day') {
      setViewDate((d) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1))
      return
    }
    calendarRef.current?.getApi()?.prev()
  }, [view])

  const goNext = useCallback(() => {
    if (view === 'day') {
      setViewDate((d) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1))
      return
    }
    calendarRef.current?.getApi()?.next()
  }, [view])

  const goToday = useCallback(() => {
    if (view === 'day') {
      setViewDate(new Date())
      return
    }
    calendarRef.current?.getApi()?.today()
  }, [view])

  const handleDateClick = useCallback((arg: { date: Date }) => {
    if (isPastDate(arg.date.toISOString())) return
    setQuickCreate(arg.date)
  }, [])

  const handleDayCellMount = useCallback((arg: { el: HTMLElement; date: Date; view: { type: string } }) => {
    if (arg.view.type !== 'dayGridMonth') return
    if (isPastDate(arg.date.toISOString())) return
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'fc-day-plus-button'
    btn.setAttribute('aria-label', `Plan something on ${arg.date.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}`)
    btn.textContent = '+'
    btn.addEventListener('click', (e) => {
      e.stopPropagation()
      setQuickCreate(arg.date)
    })
    arg.el.querySelector('.fc-daygrid-day-frame')?.appendChild(btn)
  }, [])

  const handleEventClick = useCallback((arg: { event: { extendedProps: { calendarEvent?: CalendarEvent } } }) => {
    const evt = arg.event.extendedProps?.calendarEvent
    if (evt) setSelectedEvent(evt)
  }, [])

  const handleEventDrop = useCallback(async (arg: any) => {
    const evt: CalendarEvent | undefined = arg.event.extendedProps?.calendarEvent
    const newDate: Date | null = arg.event.start
    if (!evt || !newDate) return
    const updated = newDate.toISOString()
    const previous = arg.oldEvent?.start ? (arg.oldEvent.start as Date).toISOString() : null

    if (previous === updated) {
      arg.revert()
      return
    }

    const readOnly = evt.type === 'holiday' || evt.type === 'campaign' || evt.type === 'strategy'
    if (readOnly) {
      arg.revert()
      toast('error', 'This event cannot be moved')
      return
    }

    // Client-side past-date protection (today is allowed).
    if (isPastDate(updated)) {
      arg.revert()
      toast('error', 'Cannot move to past date')
      return
    }

    setEvents((prev) => prev.map((e) => (e.id === evt.id ? { ...e, startDate: updated } : e)))

    try {
      switch (evt.type) {
        case 'content':
          await updateContent(evt.sourceId!, { planned_at: updated })
          break
        case 'task':
          await updateTask(evt.sourceId!, { due_date: updated })
          break
        case 'planning':
          await updatePlanningItem(evt.sourceId!, { planned_date: updated })
          break
        case 'meeting':
        case 'custom':
          await updateCalendarEvent(evt.sourceId!, { startDate: updated })
          break
        default:
          break
      }
      toast('success', 'Event moved')
    } catch (err) {
      arg.revert()
      setEvents((prev) =>
        prev.map((e) => (e.id === evt.id ? { ...e, startDate: previous || e.startDate } : e)),
      )
      toast('error', err instanceof Error ? err.message : 'Failed to save new date')
    }
  }, [toast])

  const switchView = useCallback((v: ViewType) => {
    setView(v)
    if (v === 'day') {
      const now = new Date()
      const inRange = now >= new Date(currentRange.start) && now < new Date(currentRange.end)
      // FullCalendar would open the range start (1st of month / week start);
      // prefer today when it's inside the loaded window.
      if (inRange) setViewDate(now)
    }
    const api = calendarRef.current?.getApi()
    if (!api) return
    api.changeView(viewConfig[v])
    requestAnimationFrame(() => api.updateSize())
  }, [currentRange])

  const visibleEvents = events.filter((e) => visibleTypes.includes(e.type))

  const dayEvents = view === 'day'
    ? visibleEvents
        .filter((e) => isSameDay(e.startDate, viewDate))
        .sort((a, b) => a.startDate.localeCompare(b.startDate))
    : []

  const typeCounts = visibleEvents.reduce<Partial<Record<CalendarEventType, number>>>((acc, e) => {
    acc[e.type] = (acc[e.type] || 0) + 1
    return acc
  }, {})

  if (loading) {
    return (
      <div className="flex h-full min-h-0 flex-col gap-5 lg:flex-row lg:gap-7">
        <div className="w-full shrink-0 space-y-4 lg:w-64">
          <Skeleton className="h-10 w-full rounded-[var(--radius-lg)]" />
          <Skeleton className="h-64 w-full rounded-[var(--radius-lg)]" />
          <Skeleton className="h-16 w-full rounded-[var(--radius-lg)]" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <Skeleton className="mb-4 h-9 w-full rounded-[var(--radius-md)]" />
          <Skeleton className="min-h-0 w-full flex-1 rounded-[var(--radius-lg)]" />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <p className="text-sm text-[var(--color-danger)] mb-4">{error}</p>
        <Button
          variant="secondary"
          onClick={() => {
            setLoading(true)
            setError(null)
            fetchEvents(currentRange.start, currentRange.end, country)
          }}
        >
          Retry
        </Button>
      </div>
    )
  }

  return (
    <>
      <div className="flex h-full min-h-0 flex-col gap-5 lg:flex-row lg:gap-7">
        {/* ===== Calendar controls sidebar ===== */}
        <aside className="flex min-w-0 shrink-0 flex-col gap-4 lg:w-64">
          <Button
            variant="primary"
            className="h-10 w-full"
            onClick={() => setQuickCreate(new Date())}
          >
            <Plus className="h-4 w-4" />
            Create Event
          </Button>

          <ControlSection label="Event types">
            <EventTypeFilter value={visibleTypes} onChange={setVisibleTypes} />
          </ControlSection>

          <ControlSection label="Holidays">
            <HolidaySelector country={country} onChange={setCountry} />
          </ControlSection>

          {Object.keys(typeCounts).length > 0 && (
            <ControlSection label="Legend">
              <ul className="space-y-1.5">
                {(Object.keys(typeCounts) as CalendarEventType[]).map((type) => {
                  const config = EVENT_TYPE_CONFIG[type]
                  return (
                    <li
                      key={type}
                      className="flex items-center gap-2 text-xs text-[var(--color-text-secondary)]"
                    >
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: config.color }}
                      />
                      <span className="min-w-0 flex-1 truncate">{config.label}</span>
                      <span className="tabular-nums text-[var(--color-text-muted)]">
                        {typeCounts[type]}
                      </span>
                    </li>
                  )
                })}
              </ul>
            </ControlSection>
          )}
        </aside>

        {/* ===== Main calendar surface ===== */}
        <main className="flex min-w-0 flex-1 flex-col">
          {/* Compact header: period label + navigation + view modes */}
          <div className="mb-4 flex shrink-0 flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
              {periodLabel(view, viewDate)}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={goPrev}
                  aria-label="Previous"
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  onClick={goToday}
                  aria-label="Go to today"
                  className="flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-xs font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]"
                >
                  <CalendarDays className="h-3.5 w-3.5" />
                  Today
                </button>
                <button
                  onClick={goNext}
                  aria-label="Next"
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <div className="flex items-center gap-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-1">
                {VIEW_ORDER.map((v) => (
                  <button
                    key={v}
                    onClick={() => switchView(v)}
                    aria-pressed={view === v}
                    className={`h-7 cursor-pointer rounded-[var(--radius-sm)] px-3 text-sm font-medium transition-colors ${
                      view === v
                        ? 'bg-[var(--color-primary)] text-white shadow-sm'
                        : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]'
                    }`}
                  >
                    {VIEW_LABELS[v]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {visibleEvents.length === 0 && (
            <div className="mb-4 flex shrink-0 flex-col items-center justify-center rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border)] bg-gradient-to-br from-[var(--color-surface-secondary)] to-[var(--color-surface)] px-6 py-8 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-[var(--radius-lg)] bg-gradient-to-br from-[var(--color-primary)]/10 to-[var(--color-primary)]/20">
                <CalendarDays className="h-6 w-6 text-[var(--color-primary)]" />
              </div>
              <h3 className="mb-1 text-base font-semibold text-[var(--color-text-primary)]">
                Nothing planned yet
              </h3>
              <p className="mb-4 max-w-sm text-sm text-[var(--color-text-muted)]">
                Click any day to plan your first post or task
              </p>
              <Button className="h-9 px-5" onClick={() => setQuickCreate(new Date())}>
                <Plus className="h-4 w-4" />
                Plan something
              </Button>
            </div>
          )}

          {isDayView ? (
            <>
              <div className="mb-3 flex shrink-0 items-center justify-between">
                <p className="text-xs text-[var(--color-text-muted)]">
                  {dayEvents.length} event{dayEvents.length === 1 ? '' : 's'} planned
                </p>
                <Button variant="secondary" onClick={() => setQuickCreate(viewDate)}>
                  <Plus className="h-4 w-4" />
                  Add event
                </Button>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto">
                <div className="flex flex-col gap-3 pb-4">
                  {dayEvents.map((evt) => {
                    const config = EVENT_TYPE_CONFIG[evt.type]
                    const Icon = config.icon
                    return (
                      <button
                        key={evt.id}
                        onClick={() => setSelectedEvent(evt)}
                        className="group flex items-center gap-4 p-4 rounded-[var(--radius-lg)] bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-[var(--color-primary)]/40 hover:shadow-[var(--shadow-md)] transition-all duration-150 text-left cursor-pointer"
                      >
                        <div
                          className="h-12 w-12 rounded-[var(--radius-md)] flex items-center justify-center shrink-0"
                          style={{ backgroundColor: `${evt.color}1a` }}
                        >
                          <Icon className="h-5 w-5" style={{ color: evt.color }} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span
                              className="flex items-center gap-1 text-xs font-medium uppercase tracking-wide"
                              style={{ color: evt.color }}
                            >
                              {config.label}
                            </span>
                            {!evt.allDay && (
                              <span className="flex items-center gap-1 text-xs text-[var(--color-text-muted)]">
                                <Clock className="h-3 w-3" />
                                {formatTime(evt.startDate)}
                              </span>
                            )}
                            {evt.status && (
                              <span className="ml-auto">
                                <ContentStatusBadge status={evt.status as any} />
                              </span>
                            )}
                            {evt.assignee && (
                              <span className="flex items-center gap-1 text-xs text-[var(--color-text-muted)]">
                                <User className="h-3 w-3" />
                                {evt.assignee.name}
                              </span>
                            )}
                          </div>
                          <p className="font-medium text-sm text-[var(--color-text-primary)] truncate">
                            {evt.title}
                          </p>
                          {evt.description && (
                            <p className="text-xs text-[var(--color-text-muted)] line-clamp-1 mt-0.5">
                              {evt.description}
                            </p>
                          )}
                        </div>
                        <ChevronRightIcon className="h-4 w-4 text-[var(--color-text-muted)] group-hover:text-[var(--color-primary)] transition-colors shrink-0" />
                      </button>
                    )
                  })}

                  {dayEvents.length === 0 && (
                    <button
                      onClick={() => setQuickCreate(viewDate)}
                      className="flex flex-col items-center justify-center py-12 px-6 text-center border-2 border-dashed border-[var(--color-border)] rounded-[var(--radius-lg)] text-sm text-[var(--color-text-muted)] hover:border-[var(--color-primary)]/40 hover:text-[var(--color-primary)] transition-colors cursor-pointer"
                    >
                      <Plus className="h-6 w-6 mb-2" />
                      Nothing planned — click to plan something
                    </button>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div ref={gridRef} className="min-h-0 flex-1">
              {gridHeight > 0 && (
                <FullCalendar
                  ref={calendarRef}
                  plugins={[dayGridPlugin as any, timeGridPlugin as any, interactionPlugin as any]}
                  initialView="dayGridMonth"
                  headerToolbar={false}
                  events={visibleEvents.map(toFCEvent) as any}
                  datesSet={handleDatesSet as any}
                  dateClick={handleDateClick as any}
                  dayCellDidMount={handleDayCellMount as any}
                  eventClick={handleEventClick as any}
                  eventDrop={handleEventDrop as any}
                  eventContent={(arg) => (
                    <CalendarEventContent
                      event={arg.event.extendedProps?.calendarEvent}
                      viewType={arg.view.type}
                    />
                  )}
                  editable={true}
                  eventDragMinDistance={10}
                  height={gridHeight}
                  expandRows
                  dayMaxEventRows={3}
                  moreLinkText={(n) => `+${n} more`}
                  moreLinkClick="popover"
                  eventDisplay="block"
                  displayEventTime={false}
                  displayEventEnd={false}
                  slotDuration="01:00:00"
                  scrollTime="08:00:00"
                  fixedWeekCount
                  firstDay={0}
                  locale="en"
                  dayHeaderFormat={{ weekday: 'short' }}
                  noEventsText="Nothing planned"
                />
              )}
            </div>
          )}
        </main>
      </div>

      {selectedEvent && (
        <EventDetailsModal
          event={selectedEvent}
          workspaceId={workspaceId}
          onClose={() => setSelectedEvent(null)}
        />
      )}

      {quickCreate && (
        <QuickCreatePopover
          date={quickCreate}
          workspaceId={workspaceId}
          onClose={() => setQuickCreate(null)}
          onAddContent={(d) => {
            setQuickCreateContent(d)
            setQuickCreate(null)
          }}
          onCreated={() => fetchEvents(currentRange.start, currentRange.end, country)}
        />
      )}

      {quickCreateContent && (
        <QuickCreateModal
          open
          workspaceId={workspaceId}
          initialDate={quickCreateContent}
          onClose={() => setQuickCreateContent(null)}
          onCreated={() => fetchEvents(currentRange.start, currentRange.end, country)}
        />
      )}

      <style>{`
        .fc-daygrid-day-frame {
          position: relative;
        }
        .fc-day-plus-button {
          position: absolute;
          top: 4px;
          right: 4px;
          z-index: 5;
          width: 20px;
          height: 20px;
          border-radius: 9999px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: var(--color-primary);
          color: #fff;
          border: none;
          font-size: 14px;
          line-height: 1;
          padding: 0;
          cursor: pointer;
          box-shadow: var(--shadow-sm);
          opacity: 0;
          transition: opacity 0.15s ease;
        }
        .fc-daygrid-day:hover .fc-day-plus-button,
        .fc-day-plus-button:focus-visible {
          opacity: 1;
        }
        .holiday-event {
          opacity: 0.9;
          box-shadow: inset 0 0 0 1px rgba(245, 158, 11, 0.4);
        }
      `}</style>
    </>
  )
}
