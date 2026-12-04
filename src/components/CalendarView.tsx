'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import {
  ChevronLeft, ChevronRight,
  Plus, Search, X, PanelLeft, PanelLeftClose,
} from 'lucide-react'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import interactionPlugin from '@fullcalendar/interaction'
import type { EventDropArg } from '@fullcalendar/core'
import { Button } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Skeleton'
import { CalendarEventContent } from './CalendarEventContent'
import {
  HOLIDAY_FILTER_KEY,
  NO_PLATFORM_FILTER_KEY,
  PlatformFilter,
  loadHiddenPlatforms,
  type PlatformFilterOption,
} from './calendar/PlatformFilter'
import { PLATFORM_ORDER, getPlatformLabel } from './platform-icons'
import { HolidaySelector, loadHolidayCountry } from './calendar/HolidaySelector'
import { MiniMonthNavigator } from './calendar/MiniMonthNavigator'
import { CalendarRightPanel } from './calendar/CalendarRightPanel'
import { EventPreviewPopover } from './calendar/EventPreviewPopover'
import { useRouter } from 'next/navigation'
import { useToast } from '@/components/ui/Toast'
import { getCalendarEvents, updateCalendarEvent } from '@/lib/actions/calendar'
import { must } from '@/lib/action-result'
import { updateContent } from '@/lib/actions/content'
import { updatePlanningItem } from '@/lib/actions/planning'
import { isPastDate } from '@/lib/calendar/validation'
import {
  EVENT_TYPE_CONFIG,
  type CalendarEvent,
} from '@/lib/calendar/types'
import { formatTime } from '@/lib/calendar-utils'
import { useI18n } from '@/components/I18nProvider'
import { fmtDate, type FmtDateOpts } from '@/lib/format-localized'

type ViewType = 'month' | 'week' | 'day'

const viewConfig: Record<ViewType, string> = {
  month: 'dayGridMonth',
  week: 'timeGridWeek',
  day: 'timeGridDay',
}

const VIEW_LABELS: Record<ViewType, string> = {
  month: 'Month',
  week: 'Week',
  day: 'Day',
}

const VIEW_ORDER: ViewType[] = ['week', 'day', 'month']

function defaultRange() {
  const now = new Date()
  // Padded by a week each side so it covers the month grid FullCalendar
  // reports later: the first fetch then already holds everything the grid shows.
  const start = new Date(now.getFullYear(), now.getMonth(), -6)
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 8)
  return { start: start.toISOString(), end: end.toISOString() }
}

function dateKey(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function initialViewFromUrl(): ViewType {
  if (typeof window === 'undefined') return 'week'
  const v = new URLSearchParams(window.location.search).get('view')
  return v === 'day' || v === 'month' || v === 'week' ? v : 'week'
}

function initialDateFromUrl(): Date {
  if (typeof window === 'undefined') return new Date()
  const d = new URLSearchParams(window.location.search).get('date')
  if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return new Date()
  const parsed = new Date(`${d}T12:00:00`)
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed
}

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

function periodLabel(view: ViewType, d: Date): string {
  const fmt = (x: Date, opts: FmtDateOpts) => fmtDate(x, opts)
  if (view === 'day') {
    return fmt(d, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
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
  headerActions?: React.ReactNode
}

export function CalendarView({ workspaceId, headerActions }: CalendarViewProps) {
  const { t, lang } = useI18n()
  const calendarRef = useRef<FullCalendar>(null)
  const gridRef = useRef<HTMLDivElement>(null)
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [hiddenPlatforms, setHiddenPlatforms] = useState<string[]>(loadHiddenPlatforms)
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null)
  const router = useRouter()
  const openCreatePost = useCallback((d: Date) => {
    // Full create-post editor with the clicked day (and time, when the view has one) pre-filled.
    const at = new Date(d)
    if (at.getHours() === 0 && at.getMinutes() === 0) at.setHours(9, 0, 0, 0)
    router.push(`/workspace/${workspaceId}/content/new?at=${encodeURIComponent(at.toISOString())}`)
  }, [router, workspaceId])
  const [currentRange, setCurrentRange] = useState<{ start: string; end: string }>(defaultRange)
  const [viewDate, setViewDate] = useState<Date>(initialDateFromUrl)
  const [view, setView] = useState<ViewType>(initialViewFromUrl)
  const [preview, setPreview] = useState<{ event: CalendarEvent; anchor: HTMLElement } | null>(null)
  const previewShowTimer = useRef<number | null>(null)
  const previewCloseTimer = useRef<number | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [mobileLeftPanelOpen, setMobileLeftPanelOpen] = useState(false)
  const { toast } = useToast()

  // Search input debounce (300ms)
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(searchQuery), 300)
    return () => window.clearTimeout(timer)
  }, [searchQuery])

  // Sync URL query params
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    params.set('view', view)
    params.set('date', dateKey(viewDate))
    window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}`)
  }, [view, viewDate])

  const [country, setCountry] = useState<string | null>(() =>
    typeof window === 'undefined' ? null : loadHolidayCountry(),
  )

  const fetchSeq = useRef(0)
  const lastFetched = useRef<{ ws: string; start: string; end: string; country: string | null; lang: string } | null>(null)

  const fetchEvents = useCallback(async (start: string, end: string, holidayCountry: string | null) => {
    const seq = ++fetchSeq.current
    lastFetched.current = { ws: workspaceId, start, end, country: holidayCountry, lang }
    try {
      const data = must(await getCalendarEvents(workspaceId, { start, end }, { country: holidayCountry, lang: lang === 'ar' ? 'ar' : 'en' }))
      if (seq !== fetchSeq.current) return
      setEvents(data)
      setError(null)
    } catch (err) {
      if (seq !== fetchSeq.current) return
      setError(err instanceof Error ? err.message : 'Failed to load calendar')
    } finally {
      if (seq === fetchSeq.current) setLoading(false)
    }
  }, [workspaceId, lang])

   
  const lastEffectKey = useRef<string | null>(null)
  useEffect(() => {
    // Data-fetch effect: load events when the visible range changes.
    // Skip a repeat of the exact same range (server actions are serialized, so
    // a duplicate costs a full extra round trip).
    const key = `${workspaceId}|${currentRange.start}|${currentRange.end}|${country ?? ''}|${lang}`
    if (lastEffectKey.current === key) return
    const prev = lastFetched.current
    if (
      prev && prev.ws === workspaceId && prev.country === country && prev.lang === lang &&
      currentRange.start >= prev.start && currentRange.end <= prev.end
    ) {
      lastEffectKey.current = key
      return
    }
    lastEffectKey.current = key
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchEvents(currentRange.start, currentRange.end, country)
  }, [currentRange, country, fetchEvents, workspaceId, lang])

  // ResizeObserver: keep FullCalendar layout in sync with container width changes
  // (e.g., right panel open/close, responsive collapse, browser resize)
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
    raf = requestAnimationFrame(() => {
      calendarRef.current?.getApi()?.updateSize()
    })
    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
    }
  }, [loading, view, selectedEvent])

  const handleDatesSet = useCallback((arg: { start: Date; end: Date; view: { currentStart: Date; currentEnd: Date } }) => {
    setCurrentRange({
      start: arg.start.toISOString(),
      end: arg.end.toISOString(),
    })
    const now = new Date()
    const inRange = arg.view.currentStart && arg.view.currentEnd && now >= arg.view.currentStart && now < arg.view.currentEnd
    setViewDate(inRange ? now : arg.view.currentStart || arg.start)
  }, [])

  const goPrev = useCallback(() => {
    calendarRef.current?.getApi()?.prev()
  }, [])

  const goNext = useCallback(() => {
    calendarRef.current?.getApi()?.next()
  }, [])

  const goToday = useCallback(() => {
    const api = calendarRef.current?.getApi()
    if (!api) return
    api.today()
    setViewDate(new Date())
  }, [])

  const handleDateClick = useCallback((arg: { date: Date }) => {
    openCreatePost(arg.date)
  }, [])

  const handleDayCellMount = useCallback((arg: { el: HTMLElement; date: Date; view: { type: string } }) => {
    if (arg.view.type !== 'dayGridMonth') return
    const frame = arg.el.querySelector<HTMLElement>('.fc-daygrid-day-frame')
    if (!frame) return

    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'fc-day-plus-button'
    btn.setAttribute('aria-label', `Add event on ${fmtDate(arg.date, { month: 'long', day: 'numeric' })}`)
    btn.textContent = '+'
    btn.addEventListener('click', (e) => {
      e.stopPropagation()
      openCreatePost(arg.date)
    })
    frame.appendChild(btn)
  }, [])

  const handleEventClick = useCallback((arg: { event: { extendedProps: { calendarEvent?: CalendarEvent } } }) => {
    const evt = arg.event.extendedProps?.calendarEvent
    if (evt) {
      setSelectedEvent(evt)
    }
  }, [])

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
      }, 150)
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
  }, [t])

  const cancelPreviewHide = useCallback(() => {
    if (previewCloseTimer.current) {
      window.clearTimeout(previewCloseTimer.current)
      previewCloseTimer.current = null
    }
  }, [])

  const persistMove = useCallback(async (evt: CalendarEvent, iso: string) => {
    switch (evt.type) {
      case 'content':
        await updateContent(evt.sourceId!, { planned_at: iso })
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

  const handleEventDrop = useCallback(async (arg: {
    event: { extendedProps: { calendarEvent?: CalendarEvent }; start: Date | null }
    oldEvent?: { start: Date | null }
    el?: HTMLElement
    revert: () => void
  }) => {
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

    if (isPastDate(updated)) {
      arg.revert()
      if (arg.el) {
        arg.el.classList.add('fc-event-shake')
        window.setTimeout(() => arg.el?.classList.remove('fc-event-shake'), 500)
      }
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
  }, [toast, t, persistMove, fetchEvents, currentRange, country])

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
  }, [toast, t])

  const switchView = useCallback((v: ViewType) => {
    setView(v)
    const api = calendarRef.current?.getApi()
    if (!api) return
    api.changeView(viewConfig[v])
    requestAnimationFrame(() => api.updateSize())
  }, [])

  // A seven-column week is unreadable on a phone, so narrow screens open on the
  // day view. Runs after mount (no hydration mismatch) and never overrides a
  // view the visitor asked for with ?view= (read once at mount, because the
  // URL-sync effect above writes ?view= immediately afterwards).
  const viewPinnedByUrl = useRef<boolean>(
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('view') !== null,
  )
  useEffect(() => {
    if (typeof window === 'undefined') return
    if (viewPinnedByUrl.current) return
    if (window.innerWidth >= 640) return
    const id = window.requestAnimationFrame(() => switchView('day'))
    return () => window.cancelAnimationFrame(id)
  }, [switchView])

  const handleMiniMonthSelect = useCallback((date: Date) => {
    setViewDate(date)
    const api = calendarRef.current?.getApi()
    if (api) {
      api.gotoDate(date)
    }
  }, [])

  // The first fetch is deliberately wider than the grid (it pads a week each side) so a
  // month switch usually needs no round trip. Everything the sidebar counts and the grid
  // draws is therefore clipped to the range the grid is actually showing.
  const gridEvents = (() => {
    const from = new Date(currentRange.start).getTime()
    const to = new Date(currentRange.end).getTime()
    if (!Number.isFinite(from) || !Number.isFinite(to)) return events
    return events.filter((e) => {
      const at = new Date(e.startDate).getTime()
      return at >= from && at < to
    })
  })()

  const platformsOf = (e: CalendarEvent): string[] => {
    if (e.type === 'holiday') return [HOLIDAY_FILTER_KEY]
    const list = (e.platforms ?? []).filter(Boolean)
    return list.length > 0 ? list : [NO_PLATFORM_FILTER_KEY]
  }

  const visibleEvents = gridEvents.filter((e) => platformsOf(e).some((p) => !hiddenPlatforms.includes(p)))

  const query = debouncedQuery.trim().toLowerCase()
  const fcEvents = visibleEvents.map((e) =>
    toFCEvent(e, {
      matched: query !== '' && eventMatches(e, query),
      dimmed: query !== '' && !eventMatches(e, query),
    }),
  )

  const platformCounts = gridEvents.reduce<Record<string, number>>((acc, e) => {
    for (const key of platformsOf(e)) acc[key] = (acc[key] || 0) + 1
    return acc
  }, {})

  const platformOptions: PlatformFilterOption[] = Object.keys(platformCounts)
    .sort((a, b) => {
      // Holidays last, then posts without a platform, then platforms in the app's usual order.
      if (a === HOLIDAY_FILTER_KEY) return 1
      if (b === HOLIDAY_FILTER_KEY) return -1
      if (a === NO_PLATFORM_FILTER_KEY) return 1
      if (b === NO_PLATFORM_FILTER_KEY) return -1
      const ia = PLATFORM_ORDER.indexOf(a as never)
      const ib = PLATFORM_ORDER.indexOf(b as never)
      if (ia !== ib) return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib)
      return a.localeCompare(b)
    })
    .map((key) => ({
      key,
      label:
        key === HOLIDAY_FILTER_KEY
          ? t('Holiday')
          : key === NO_PLATFORM_FILTER_KEY
            ? t('No platform')
            : getPlatformLabel(key),
      count: platformCounts[key],
    }))

  if (loading) {
    return (
      <div className="flex h-full min-h-0 flex-row gap-4">
        <div className="hidden lg:flex w-60 shrink-0 flex-col gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3">
          <Skeleton className="h-44 w-full rounded-[var(--radius-md)]" />
          <Skeleton className="h-48 w-full rounded-[var(--radius-md)]" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3">
          <Skeleton className="mb-3 h-10 w-full rounded-[var(--radius-md)]" />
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
      <div className="flex h-full min-h-0 flex-row overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border)] dark:border-[rgba(255,255,255,0.12)] bg-[var(--color-surface)] shadow-sm">
        {/* ========================================================= */}
        {/* LEFT PANEL (~240px)                                       */}
        {/* ========================================================= */}
        <aside
          aria-label={t('Calendar navigation and filters')}
          className={`shrink-0 w-60 flex-col border-r border-[var(--color-border)] dark:border-[rgba(255,255,255,0.12)] bg-[var(--color-surface)] overflow-y-auto transition-all ${
            mobileLeftPanelOpen
              ? 'fixed inset-y-0 left-0 z-50 flex shadow-2xl lg:static lg:z-auto lg:shadow-none'
              : 'hidden lg:flex'
          }`}
        >
          {/* Mobile Panel Header with Close button */}
          <div className="flex items-center justify-between p-3 border-b border-[var(--color-border)] dark:border-[rgba(255,255,255,0.12)] lg:hidden">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-primary)]">
              {t('Calendar')}
            </span>
            <button
              type="button"
              onClick={() => setMobileLeftPanelOpen(false)}
              className="p-1 rounded-[var(--radius-sm)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-3 space-y-4">
            {/* 1. Mini Month Navigator */}
            <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)]/60 dark:border-[rgba(255,255,255,0.1)] bg-[var(--color-surface-secondary)]/30 p-2.5">
              <MiniMonthNavigator
                currentDate={viewDate}
                onSelectDate={(date) => {
                  handleMiniMonthSelect(date)
                  setMobileLeftPanelOpen(false)
                }}
                events={gridEvents}
              />
            </div>

            {/* 2. Platform Filter */}
            <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)]/60 dark:border-[rgba(255,255,255,0.1)] bg-[var(--color-surface-secondary)]/30 p-2.5">
              <PlatformFilter
                options={platformOptions}
                hidden={hiddenPlatforms}
                onChange={setHiddenPlatforms}
              />
            </div>

            {/* 3. Holiday Country Selector */}
            <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)]/60 dark:border-[rgba(255,255,255,0.1)] bg-[var(--color-surface-secondary)]/30 p-2.5 space-y-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)] block px-0.5">
                {t('Public Holidays')}
              </span>
              <HolidaySelector country={country} onChange={setCountry} />
            </div>
          </div>
        </aside>

        {/* Mobile Left Panel Backdrop */}
        {mobileLeftPanelOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs lg:hidden"
            onClick={() => setMobileLeftPanelOpen(false)}
          />
        )}

        {/* ========================================================= */}
        {/* CENTER CALENDAR (flex-1)                                  */}
        {/* ========================================================= */}
        <main className="flex min-w-0 flex-1 flex-col h-full bg-[var(--color-surface)]">
          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-[var(--color-border)] dark:border-[rgba(255,255,255,0.12)] bg-[var(--color-surface)] shrink-0">
            {/* Left Nav Controls */}
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              {/* Mobile Left Panel Toggle */}
              <button
                type="button"
                onClick={() => setMobileLeftPanelOpen((v) => !v)}
                aria-label={t('Toggle sidebar filters')}
                className="flex lg:hidden h-8 w-8 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-colors cursor-pointer"
              >
                {mobileLeftPanelOpen ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeft className="h-4 w-4" />}
              </button>

              {/* Pill-Style Month / Week / Day toggle */}
              <div className="flex items-center p-0.5 rounded-full bg-[var(--color-surface-secondary)] border border-[var(--color-border)] text-xs font-medium">
                {VIEW_ORDER.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => switchView(v)}
                    aria-pressed={view === v}
                    className={`h-7 px-3 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                      view === v
                        ? 'bg-[var(--color-surface)] text-[var(--color-text-primary)] shadow-xs font-bold'
                        : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                    }`}
                  >
                    {t(VIEW_LABELS[v])}
                  </button>
                ))}
              </div>

              {/* Prev / Today / Next navigation */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label={t('Previous')}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]"
                >
                  <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
                </button>
                <button
                  type="button"
                  onClick={goToday}
                  aria-label={t('Go to today')}
                  className="flex h-8 cursor-pointer items-center justify-center px-3 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] text-xs font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]"
                >
                  {t('Today')}
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label={t('Next')}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]"
                >
                  <ChevronRight className="h-4 w-4 rtl:rotate-180" />
                </button>
              </div>

              {/* Month / Year Title */}
              <h2 className="text-sm sm:text-base font-bold text-[var(--color-text-primary)] truncate ps-1 hidden sm:block">
                {periodLabel(view, viewDate)}
              </h2>
            </div>

            {/* Right Action Controls */}
            <div className="flex items-center gap-2 shrink-0">
              {/* Search Toggle / Input */}
              {searchOpen ? (
                <div className="flex h-8 w-44 sm:w-52 items-center gap-1.5 rounded-full border border-[var(--color-primary)]/40 bg-[var(--color-surface)] px-2.5 animate-in fade-in-0 duration-150">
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
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label={t('Clear search')}
                      className="cursor-pointer text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  aria-label={t('Search events')}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]"
                >
                  <Search className="h-4 w-4" />
                </button>
              )}

              {/* Custom Header Actions (e.g. Share Button) */}
              {headerActions}

              {/* Prominent "+ Create Event" Button */}
              <Button
                variant="primary"
                onClick={() => openCreatePost(viewDate || new Date())}
                className="h-8 sm:h-9 px-3.5 sm:px-4 rounded-full font-semibold shadow-xs flex items-center gap-1.5"
              >
                <Plus className="h-4 w-4 stroke-[2.5]" />
                <span className="hidden sm:inline">{t('Create Event')}</span>
              </Button>
            </div>
          </div>

          {/* Subheader Title for mobile view */}
          <div className="px-4 py-1.5 border-b border-[var(--color-border)] bg-[var(--color-surface-secondary)]/30 sm:hidden">
            <h2 className="text-xs font-bold text-[var(--color-text-primary)]">
              {periodLabel(view, viewDate)}
            </h2>
          </div>

          {/* FullCalendar Grid Container */}
          <div className="relative min-h-[480px] min-w-0 flex-1 overflow-hidden" ref={gridRef}>
            <FullCalendar
              ref={calendarRef}
              plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
              initialView={viewConfig[view]}
              initialDate={viewDate}
              headerToolbar={false}
              events={fcEvents}
              datesSet={handleDatesSet}
              dateClick={handleDateClick}
              dayCellDidMount={handleDayCellMount}
              eventClick={handleEventClick}
              eventDidMount={handleEventMount}
              eventDrop={handleEventDrop as unknown as (arg: EventDropArg) => void}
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
              expandRows={true}
              dayMaxEventRows={4}
              moreLinkText={(n) => `+${n} more`}
              moreLinkClick="popover"
              eventDisplay="block"
              displayEventTime={false}
              displayEventEnd={false}
              slotDuration="01:00:00"
              scrollTime="08:00:00"
              nowIndicator={true}
              allDaySlot={true}
              fixedWeekCount={false}
              firstDay={0}
              locale={lang === 'ar' ? 'ar' : 'en'}
              dayHeaderFormat={{ weekday: 'short' }}
              views={{
                timeGridWeek: { dayHeaderFormat: { weekday: 'short', day: 'numeric' } },
                timeGridDay: { dayHeaderFormat: { weekday: 'long', day: 'numeric' } },
              }}
              noEventsText={t('Nothing planned')}
            />
          </div>
        </main>

        {/* ========================================================= */}
        {/* RIGHT PANEL (~280px) (appears when event is clicked)      */}
        {/* ========================================================= */}
        {selectedEvent && (
          <div className="shrink-0 w-[280px] xl:w-[300px] h-full hidden lg:block animate-in fade-in-0 slide-in-from-right-4 duration-150">
            <CalendarRightPanel
              event={selectedEvent}
              workspaceId={workspaceId}
              onClose={() => setSelectedEvent(null)}
              onEventUpdated={() => fetchEvents(currentRange.start, currentRange.end, country)}
            />
          </div>
        )}

        {/* Mobile Right Panel Drawer Overlay */}
        {selectedEvent && (
          <div
            className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs lg:hidden animate-in fade-in-0 duration-150"
            onClick={() => setSelectedEvent(null)}
          >
            <div
              className="h-full w-full max-w-sm bg-[var(--color-surface)] shadow-2xl animate-in slide-in-from-right duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              <CalendarRightPanel
                event={selectedEvent}
                workspaceId={workspaceId}
                onClose={() => setSelectedEvent(null)}
                onEventUpdated={() => fetchEvents(currentRange.start, currentRange.end, country)}
              />
            </div>
          </div>
        )}
      </div>

      {/* Hover Preview Popover */}
      {preview && !selectedEvent && (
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

    </>
  )
}
