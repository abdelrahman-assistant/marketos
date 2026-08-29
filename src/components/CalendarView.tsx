'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { createPortal } from 'react-dom'
import {
  ChevronLeft, ChevronRight, CalendarDays,
  Clock, Plus, User, ChevronRight as ChevronRightIcon, Search, X, ArrowUp,
} from 'lucide-react'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import interactionPlugin from '@fullcalendar/interaction'
import { Button } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Skeleton'
import { ContentStatusBadge } from './content-library/ContentStatusBadge'
import { CalendarEventContent } from './CalendarEventContent'
import { PlatformTile } from './platform-icons'
import { QuickCreateModal } from './QuickCreateModal'
import { EventTypeFilter, loadSavedVisibleTypes } from './calendar/EventTypeFilter'
import { HolidaySelector, loadHolidayCountry } from './calendar/HolidaySelector'
import { EventDetailsModal } from './calendar/EventDetailsModal'
import { EventPreviewPopover } from './calendar/EventPreviewPopover'
import { QuickCreatePopover } from './calendar/QuickCreatePopover'
import { CellQuickAdd } from './calendar/CellQuickAdd'
import { useToast } from '@/components/ui/Toast'
import { getCalendarEvents, updateCalendarEvent } from '@/lib/actions/calendar'
import { updateContent } from '@/lib/actions/content'
import { updateTask } from '@/lib/actions/tasks'
import { updatePlanningItem } from '@/lib/actions/planning'
import { isPastDate } from '@/lib/calendar/validation'
import {
  CALENDAR_EVENT_TYPES, EVENT_TYPE_CONFIG,
  type CalendarEvent, type CalendarEventType,
} from '@/lib/calendar/types'
import { formatTime, isSameDay } from '@/lib/calendar-utils'
import { useI18n } from '@/components/I18nProvider'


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

/** Local YYYY-MM-DD key used for day-frame lookup. */
function dateKey(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** Reads ?view=&date= share params (client only; skeleton covers hydration). */
function initialViewFromUrl(): ViewType {
  if (typeof window === 'undefined') return 'month'
  const v = new URLSearchParams(window.location.search).get('view')
  return v === 'day' || v === 'week' ? v : 'month'
}

function initialDateFromUrl(): Date {
  if (typeof window === 'undefined') return new Date()
  const d = new URLSearchParams(window.location.search).get('date')
  if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return new Date()
  const parsed = new Date(`${d}T12:00:00`)
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed
}

/** Keyword search over title, description, type label and assignee. */
function eventMatches(e: CalendarEvent, q: string): boolean {
  const haystack = [
    e.title,
    e.description || '',
    EVENT_TYPE_CONFIG[e.type]?.label || '',
    e.assignee?.name || '',
  ]
    .join(' ')
    .toLowerCase()
  return haystack.includes(q)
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
      return `${fmt(start, { month: 'short', day: 'numeric' })} – ${end.getDate()}, ${start.getFullYear()}`
    }
    if (start.getFullYear() === end.getFullYear()) {
      return `${fmt(start, { month: 'short', day: 'numeric' })} – ${fmt(end, { month: 'short', day: 'numeric' })}, ${start.getFullYear()}`
    }
    return `${fmt(start, { month: 'short', day: 'numeric', year: 'numeric' })} – ${fmt(end, { month: 'short', day: 'numeric', year: 'numeric' })}`
  }
  return fmt(d, { month: 'long', year: 'numeric' })
}

function toFCEvent(event: CalendarEvent, opts: { matched: boolean; dimmed: boolean }) {
  return {
    id: event.id,
    title: event.title,
    start: event.startDate,
    end: event.endDate || undefined,
    allDay: event.allDay,
    backgroundColor: 'transparent',
    borderColor: 'transparent',
    textColor: 'inherit',
    extendedProps: { calendarEvent: event },
    classNames: [
      'fc-custom-event-wrapper',
      `event-type-${event.type}`,
      ...(event.type === 'holiday' ? ['holiday-event'] : []),
      ...(opts.matched ? ['fc-event-match'] : []),
      ...(opts.dimmed ? ['fc-event-dim'] : []),
    ],
  }
}

interface CalendarViewProps {
  workspaceId: string
  /** Optional actions rendered at the end of the compact calendar header. */
  headerActions?: React.ReactNode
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
    <section className="min-w-0 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-2.5">
      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
        {label}
      </p>
      {children}
    </section>
  )
}

export function CalendarView({ workspaceId, headerActions }: CalendarViewProps) {
  const { t, lang } = useI18n()
  const calendarRef = useRef<FullCalendar>(null)
  const gridRef = useRef<HTMLDivElement>(null)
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
  const [viewDate, setViewDate] = useState<Date>(initialDateFromUrl)
  const [view, setView] = useState<ViewType>(initialViewFromUrl)
  const [inlineAdd, setInlineAdd] = useState<Date | null>(null)
  // Day-cell frames by YYYY-MM-DD key; populated by FullCalendar's
  // dayCellDidMount callback so the inline quick-add can be portaled into the
  // clicked cell without touching the DOM during render.
  const [dayFrames, setDayFrames] = useState<Map<string, HTMLElement>>(() => new Map())
  const [preview, setPreview] = useState<{ event: CalendarEvent; anchor: HTMLElement } | null>(null)
  const previewShowTimer = useRef<number | null>(null)
  const previewCloseTimer = useRef<number | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [showEarlierHint, setShowEarlierHint] = useState(false)
  const isDayView = view === 'day'
  const { toast } = useToast()

  // Search input debounce (300ms).
  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedQuery(searchQuery), 300)
    return () => window.clearTimeout(t)
  }, [searchQuery])

  // Keep the URL in sync with the current view/period so share/copy links
  // preserve exactly what is being viewed.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    params.set('view', view)
    params.set('date', dateKey(viewDate))
    window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}`)
  }, [view, viewDate])

  // Lazy init is safe here: the initial render is a skeleton, so there is no
  // hydration mismatch when the stored holiday country differs on the client.
  const [country, setCountry] = useState<string | null>(() =>
    typeof window === 'undefined' ? null : loadHolidayCountry(),
  )

  // Monotonic guard so overlapping fetches (mount default-range vs the range
  // FullCalendar reports via datesSet, or day-view walks) can never let a
  // stale response overwrite a fresher one.
  const fetchSeq = useRef(0)

  const fetchEvents = useCallback(async (start: string, end: string, holidayCountry: string | null) => {
    const seq = ++fetchSeq.current
    try {
      const data = await getCalendarEvents(workspaceId, { start, end }, { country: holidayCountry })
      if (seq !== fetchSeq.current) return
      setEvents(data)
      setError(null)
    } catch (err) {
      if (seq !== fetchSeq.current) return
      setError(err instanceof Error ? err.message : 'Failed to load calendar')
    } finally {
      if (seq === fetchSeq.current) setLoading(false)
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

  // ResizeObserver: keep FullCalendar in sync with container width changes
  // (e.g., sidebar collapse/expand, browser zoom, viewport resize). The grid
  // wrapper only exists once events load and while the FC grid is mounted
  // (not the day list), so re-attach whenever `loading`/`view` change.
  useEffect(() => {
    const el = gridRef.current
    if (!el) return
    let raf = 0
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        calendarRef.current?.getApi()?.updateSize()
      })
    })
    observer.observe(el)
    // Measure once the grid has mounted so the first layout matches the
    // container (important after hydration flips the sidebar width).
    raf = requestAnimationFrame(() => {
      calendarRef.current?.getApi()?.updateSize()
    })
    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
    }
  }, [loading, view])

  // "↑ Earlier" hint: the time grid starts at 08:00 (scrollTime); show a
  // label at the top while the user is at the initial scroll position.
  useEffect(() => {
    if (view !== 'week') return
    let scroller: HTMLElement | null = null
    let onScroll: (() => void) | null = null
    let disposed = false
    const timer = window.setTimeout(() => {
      const root = calendarRef.current?.getApi() as unknown as { el?: HTMLElement } | undefined
      scroller = (root?.el?.querySelector('.fc-timegrid .fc-scroller') as HTMLElement | null) ?? null
      if (!scroller || disposed) return
      onScroll = () => setShowEarlierHint(scroller!.scrollTop < 48)
      scroller.addEventListener('scroll', onScroll)
      onScroll()
    }, 120)
    return () => {
      disposed = true
      window.clearTimeout(timer)
      if (scroller && onScroll) scroller.removeEventListener('scroll', onScroll)
    }
  }, [view, currentRange.start, currentRange.end])

  const scrollEarlier = useCallback(() => {
    const root = calendarRef.current?.getApi() as unknown as { el?: HTMLElement } | undefined
    const scroller = root?.el?.querySelector('.fc-timegrid .fc-scroller') as HTMLElement | null
    scroller?.scrollBy({ top: -384, behavior: 'smooth' })
  }, [])

  const handleDatesSet = useCallback((arg: { start: Date; end: Date }) => {
    setCurrentRange({
      start: arg.start.toISOString(),
      end: arg.end.toISOString(),
    })
    setViewDate(arg.start)
    setInlineAdd(null)
    setDayFrames(new Map())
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
    if (view === 'month') setInlineAdd(arg.date)
    else setQuickCreate(arg.date)
  }, [view])

  const handleDayCellMount = useCallback((arg: { el: HTMLElement; date: Date; view: { type: string } }) => {
    if (arg.view.type !== 'dayGridMonth') return
    const frame = arg.el.querySelector<HTMLElement>('.fc-daygrid-day-frame')
    if (!frame) return
    setDayFrames((prev) => {
      const next = new Map(prev)
      next.set(dateKey(arg.date), frame)
      return next
    })
    if (isPastDate(arg.date.toISOString())) return
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'fc-day-plus-button'
    btn.setAttribute('aria-label', `Plan something on ${arg.date.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}`)
    btn.textContent = '+'
    btn.addEventListener('click', (e) => {
      e.stopPropagation()
      setInlineAdd(arg.date)
    })
    frame.appendChild(btn)
  }, [])

  const handleEventClick = useCallback((arg: { event: { extendedProps: { calendarEvent?: CalendarEvent } } }) => {
    const evt = arg.event.extendedProps?.calendarEvent
    if (evt) setSelectedEvent(evt)
  }, [])

  // Hover/focus on an event card shows the quick preview popover; also
  // exposes a descriptive aria-label on the card element itself.
  const handleEventMount = useCallback((arg: {
    el: HTMLElement
    event: { extendedProps: { calendarEvent?: CalendarEvent } }
  }) => {
    const evt = arg.event.extendedProps?.calendarEvent
    if (!evt) return
    const label = evt.allDay
      ? `${t(EVENT_TYPE_CONFIG[evt.type]?.label || 'Event')}: ${evt.title}`
      : `${t(EVENT_TYPE_CONFIG[evt.type]?.label || 'Event')}: ${evt.title} · ${formatTime(evt.startDate)}`
    arg.el.setAttribute('aria-label', label)

    const show = () => {
      if (arg.el.classList.contains('fc-event-dragging')) return
      if (previewShowTimer.current) window.clearTimeout(previewShowTimer.current)
      if (previewCloseTimer.current) {
        window.clearTimeout(previewCloseTimer.current)
        previewCloseTimer.current = null
      }
      previewShowTimer.current = window.setTimeout(() => {
        setPreview({ event: evt, anchor: arg.el })
      }, 120)
    }
    const hide = () => {
      if (previewShowTimer.current) {
        window.clearTimeout(previewShowTimer.current)
        previewShowTimer.current = null
      }
      previewCloseTimer.current = window.setTimeout(() => setPreview(null), 150)
    }
    arg.el.addEventListener('mouseenter', show)
    arg.el.addEventListener('mouseleave', hide)
    arg.el.addEventListener('focus', show)
    arg.el.addEventListener('blur', hide)
  }, [])

  const cancelPreviewHide = useCallback(() => {
    if (previewCloseTimer.current) {
      window.clearTimeout(previewCloseTimer.current)
      previewCloseTimer.current = null
    }
  }, [])

  /** Persists a date change for any movable event type. */
  const persistMove = useCallback(async (evt: CalendarEvent, iso: string) => {
    switch (evt.type) {
      case 'content':
        await updateContent(evt.sourceId!, { planned_at: iso })
        break
      case 'task':
        await updateTask(evt.sourceId!, { due_date: iso })
        break
      case 'planning':
        await updatePlanningItem(evt.sourceId!, { planned_date: iso })
        break
      case 'meeting':
      case 'custom':
        await updateCalendarEvent(evt.sourceId!, { startDate: iso })
        break
      default:
        break
    }
  }, [])

  /** Shared move-to-date path (drag & drop and "Move to…" in details modal). */
  const moveEventTo = useCallback(async (evt: CalendarEvent, iso: string) => {
    if (evt.type === 'holiday' || evt.type === 'campaign' || evt.type === 'strategy') return
    if (isPastDate(iso)) throw new Error("Can't move events to past dates")
    setEvents((prev) => prev.map((e) => (e.id === evt.id ? { ...e, startDate: iso } : e)))
    try {
      await persistMove(evt, iso)
      return true
    } catch (err) {
      setEvents((prev) => prev.map((e) => (e.id === evt.id ? { ...e, startDate: evt.startDate } : e)))
      throw err
    }
  }, [persistMove])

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
      toast('error', t('This event cannot be moved'))
      return
    }

    // Client-side past-date protection (today is allowed): shake the card and
    // explain instead of silently reverting.
    if (isPastDate(updated)) {
      arg.revert()
      arg.event.el.classList.add('fc-event-shake')
      window.setTimeout(() => arg.event.el.classList.remove('fc-event-shake'), 500)
      toast('error', t("Can't move events to past dates"))
      return
    }

    setEvents((prev) => prev.map((e) => (e.id === evt.id ? { ...e, startDate: updated } : e)))

    try {
      await persistMove(evt, updated)
      toast('success', t('Event moved'))
    } catch {
      arg.revert()
      setEvents((prev) =>
        prev.map((e) => (e.id === evt.id ? { ...e, startDate: previous || e.startDate } : e)),
      )
      toast('error', t("Couldn't reschedule. Undo to restore"), {
        label: t('Undo'),
        onClick: () => fetchEvents(currentRange.start, currentRange.end, country),
      })
    }
  }, [toast, persistMove, fetchEvents, currentRange, country])

  const handleEventResize = useCallback(async (arg: {
    event: { extendedProps: { calendarEvent?: CalendarEvent }; end: Date | null }
    revert: () => void
  }) => {
    const evt: CalendarEvent | undefined = arg.event.extendedProps?.calendarEvent
    const newEnd: Date | null = arg.event.end
    if (!evt || !newEnd) return
    if (evt.type !== 'meeting' && evt.type !== 'custom') {
      arg.revert()
      toast('error', t('Only meetings and custom events can be resized'))
      return
    }
    const previous = evt.endDate
    const updated = newEnd.toISOString()
    setEvents((prev) => prev.map((e) => (e.id === evt.id ? { ...e, endDate: updated } : e)))
    try {
      await updateCalendarEvent(evt.sourceId!, { endDate: updated })
      toast('success', t('Event resized'))
    } catch (err) {
      arg.revert()
      setEvents((prev) => prev.map((e) => (e.id === evt.id ? { ...e, endDate: previous } : e)))
      toast('error', err instanceof Error ? err.message : 'Failed to save new end time')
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

  // Search: debounced query dims non-matching events and highlights matches.
  const query = debouncedQuery.trim().toLowerCase()
  const fcEvents = visibleEvents.map((e) =>
    toFCEvent(e, {
      matched: query !== '' && eventMatches(e, query),
      dimmed: query !== '' && !eventMatches(e, query),
    }),
  )

  const dayEvents = view === 'day'
    ? visibleEvents
        .filter((e) => isSameDay(e.startDate, viewDate))
        .sort((a, b) => a.startDate.localeCompare(b.startDate))
    : []

  // Counts cover the full loaded period (not just visible types) so the legend
  // can show dimmed real counts for types currently filtered out.
  const typeCounts = events.reduce<Partial<Record<CalendarEventType, number>>>((acc, e) => {
    acc[e.type] = (acc[e.type] || 0) + 1
    return acc
  }, {})

  if (loading) {
    return (
      <div className="flex h-full min-h-0 flex-col gap-4 lg:flex-row lg:gap-5">
        <div className="w-full shrink-0 space-y-2.5 lg:w-64">
          <Skeleton className="h-9 w-full rounded-[var(--radius-md)]" />
          <Skeleton className="h-56 w-full rounded-[var(--radius-lg)]" />
          <Skeleton className="h-14 w-full rounded-[var(--radius-lg)]" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <Skeleton className="mb-3 h-9 w-full rounded-[var(--radius-md)]" />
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
          {t('Retry')}
        </Button>
      </div>
    )
  }

  return (
    <>
      <div className="flex h-full min-h-0 flex-col gap-4 lg:flex-row lg:gap-5">
        {/* ===== Calendar controls sidebar ===== */}
        <aside className="flex min-w-0 shrink-0 flex-col gap-2.5 lg:w-64">
          <Button
            variant="primary"
            className="h-9 w-full"
            onClick={() => setQuickCreate(new Date())}
          >
            <Plus className="h-4 w-4" />
            {t('Create Event')}
          </Button>

          <ControlSection label={t('Event types')}>
            <EventTypeFilter value={visibleTypes} onChange={setVisibleTypes} counts={typeCounts} />
          </ControlSection>

          <ControlSection label={t('Holidays')}>
            <HolidaySelector country={country} onChange={setCountry} />
          </ControlSection>

          <ControlSection label={t('Legend')}>
            <ul className="space-y-1">
              {CALENDAR_EVENT_TYPES.map((type) => {
                const config = EVENT_TYPE_CONFIG[type]
                const count = typeCounts[type] ?? 0
                const visible = visibleTypes.includes(type)
                return (
                  <li
                    key={type}
                    title={
                      count === 0
                        ? `No ${config.label} events in the current period`
                        : undefined
                    }
                    className={`flex items-center gap-2 text-xs transition-opacity ${
                      visible ? 'text-[var(--color-text-secondary)]' : 'text-[var(--color-text-muted)] opacity-50'
                    }`}
                  >
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: config.color }}
                    />
                    <span className="min-w-0 flex-1 truncate">{config.label}</span>
                    <span className="tabular-nums text-[var(--color-text-muted)]">
                      {count > 0 ? count : '—'}
                    </span>
                  </li>
                )
              })}
            </ul>
          </ControlSection>
        </aside>

        {/* ===== Main calendar surface ===== */}
        <main className="flex min-w-0 flex-1 flex-col">
          {/* Compact header: period label + navigation + view modes */}
          <div className="mb-3 flex shrink-0 flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[var(--color-text-primary)]">
              {periodLabel(view, viewDate)}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={goPrev}
                  aria-label={t('Previous')}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                {searchOpen ? (
                  <div className="flex h-9 w-56 items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-primary)]/40 bg-[var(--color-surface)] px-2.5 animate-in fade-in-0 duration-150">
                    <Search className="h-3.5 w-3.5 shrink-0 text-[var(--color-text-muted)]" />
                    <input
                      autoFocus
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          setSearchOpen(false)
                          setSearchQuery('')
                        }
                      }}
                      placeholder={t('Search events…')}
                      aria-label={t('Search events')}
                      className="h-full min-w-0 flex-1 bg-transparent text-xs text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none"
                    />
                    {searchQuery && (
                      <button
                        onClick={() => setSearchQuery('')}
                        aria-label={t('Clear search')}
                        className="cursor-pointer text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text-primary)]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ) : (
                  <button
                    onClick={() => setSearchOpen(true)}
                    aria-label={t('Search events')}
                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]"
                  >
                    <Search className="h-4 w-4" />
                  </button>
                )}
                <button
                  onClick={goToday}
                  aria-label={t('Go to today')}
                  className="flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-xs font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]"
                >
                  <CalendarDays className="h-3.5 w-3.5" />
                  {t('Today')}
                </button>
                <button
                  onClick={goNext}
                  aria-label={t('Next')}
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
              {headerActions}
            </div>
          </div>

          {visibleEvents.length === 0 && (
            <div className="mb-3 flex shrink-0 flex-col items-center justify-center rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border)] bg-gradient-to-br from-[var(--color-surface-secondary)] to-[var(--color-surface)] px-6 py-6 text-center">
              <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-[var(--radius-lg)] bg-gradient-to-br from-[var(--color-primary)]/10 to-[var(--color-primary)]/20">
                <CalendarDays className="h-5 w-5 text-[var(--color-primary)]" />
              </div>
              <h3 className="mb-1 text-base font-semibold text-[var(--color-text-primary)]">
                {t('Nothing planned yet')}
              </h3>
              <p className="mb-3 max-w-sm text-sm text-[var(--color-text-muted)]">
                {t('Click any day to plan your first post or task')}
              </p>
              <Button className="h-9 px-5" onClick={() => setQuickCreate(new Date())}>
                <Plus className="h-4 w-4" />
                {t('Plan something')}
              </Button>
            </div>
          )}

          {isDayView ? (
            <>
              <div className="mb-3 flex shrink-0 items-center justify-between">
                <p className="text-xs text-[var(--color-text-muted)]">
                  {dayEvents.length} {t('event')}{dayEvents.length === 1 ? '' : 's'} {t('planned')}
                </p>
                <Button variant="secondary" onClick={() => setQuickCreate(viewDate)}>
                  <Plus className="h-4 w-4" />
                  {t('Add event')}
                </Button>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto">
                <div className="flex flex-col gap-3 pb-4">
                   {dayEvents.map((evt) => {
                     const config = EVENT_TYPE_CONFIG[evt.type]
                     const Icon = config.icon
                     const platforms = evt.type === 'content' && evt.platforms?.length ? evt.platforms : null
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
                           {platforms && (
                             <div className="flex items-center gap-1 mb-1">
                               {platforms.slice(0, 4).map((p) => (
                                 <PlatformTile key={p} platform={p} className="h-4 w-4 rounded-[4px]" />
                               ))}
                               {platforms.length > 4 && (
                                 <span className="text-[10px] font-medium text-[var(--color-text-muted)]">+{platforms.length - 4}</span>
                               )}
                             </div>
                           )}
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
                      {t('Nothing planned — click to plan something')}
                    </button>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="relative min-h-[480px] min-w-0 flex-1" ref={gridRef}>
              <FullCalendar
                ref={calendarRef}
                plugins={[dayGridPlugin as any, timeGridPlugin as any, interactionPlugin as any]}
                initialView={viewConfig[view]}
                initialDate={viewDate}
                headerToolbar={false}
                events={fcEvents as any}
                datesSet={handleDatesSet as any}
                dateClick={handleDateClick as any}
                dayCellDidMount={handleDayCellMount as any}
                eventClick={handleEventClick as any}
                eventDidMount={handleEventMount}
                eventDrop={handleEventDrop as any}
                eventResize={handleEventResize}
                eventContent={(arg) => (
                  <CalendarEventContent
                    event={arg.event.extendedProps?.calendarEvent}
                    viewType={arg.view.type}
                  />
                )}
                editable={true}
                eventResizableFromStart={false}
                eventDragMinDistance={10}
                height="100%"
                expandRows
                dayMaxEventRows={4}
                moreLinkText={(n) => `+${n} more`}
                moreLinkClick="popover"
                eventDisplay="block"
                displayEventTime={false}
                displayEventEnd={false}
                slotDuration="01:00:00"
                scrollTime="08:00:00"
                fixedWeekCount
                firstDay={0}
                locale={lang === 'ar' ? 'ar' : 'en'}
                dayHeaderFormat={{ weekday: 'short', day: 'numeric' }}
                      noEventsText={t('Nothing planned')}
              />

              {view === 'week' && showEarlierHint && (
                <button
                  onClick={scrollEarlier}
                  className="absolute left-1/2 top-2 z-10 flex -translate-x-1/2 cursor-pointer items-center gap-1 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1 text-[11px] font-medium text-[var(--color-text-secondary)] shadow-[var(--shadow-md)] transition-colors hover:text-[var(--color-primary)]"
                >
                  <ArrowUp className="h-3 w-3" />
                  {t('Earlier')}
                </button>
              )}

              {inlineAdd &&
                (() => {
                  const frame = dayFrames.get(dateKey(inlineAdd))
                  if (!frame) return null
                  return createPortal(
                    <CellQuickAdd
                      date={inlineAdd}
                      workspaceId={workspaceId}
                      onSaved={() => {
                        setInlineAdd(null)
                        // Event handler (not render); fetchEvents' closure
                        // reads fetchSeq for latest-wins ordering.
                        // eslint-disable-next-line react-hooks/refs
                        fetchEvents(currentRange.start, currentRange.end, country)
                      }}
                      onCancel={() => setInlineAdd(null)}
                    />,
                    frame,
                  )
                })()}
            </div>
          )}
        </main>
      </div>

      {selectedEvent && (
        <EventDetailsModal
          event={selectedEvent}
          workspaceId={workspaceId}
          onClose={() => setSelectedEvent(null)}
          onMove={moveEventTo}
        />
      )}

      {preview && (
        <EventPreviewPopover
          event={preview.event}
          anchor={preview.anchor}
          onEnter={cancelPreviewHide}
          onOpen={(evt) => {
            setPreview(null)
            setSelectedEvent(evt)
          }}
          onClose={() => setPreview(null)}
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
