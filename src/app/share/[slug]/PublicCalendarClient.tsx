'use client'

import { useState, useCallback, useRef } from 'react'
import Link from 'next/link'
import {
  ChevronLeft, ChevronRight, CalendarDays, Sun, Moon, Sparkles,
  Clock, Image as ImageIcon, ChevronRight as ChevronRightIcon, RefreshCw, AlertTriangle,
} from 'lucide-react'
import { useTheme } from 'next-themes'
import { useMounted } from '@/lib/hooks/useMounted'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import interactionPlugin from '@fullcalendar/interaction'
import { Button } from '@/components/ui/Button'
import { PlatformIcon } from '@/components/PlatformIcon'
import { CalendarEventContent } from '@/components/CalendarEventContent'
import { CalendarPostDrawer } from '@/components/CalendarPostDrawer'
import { usePlatformName } from '@/components/PlatformProvider'
import { getPlatformLabel } from '@/components/PlatformSelector'
import { useI18n } from '@/components/I18nProvider'
import { contentToEvent, formatTime, isSameDay } from '@/lib/calendar-utils'
import type { Content } from '@/types'
import type { DatesSetArg } from '@fullcalendar/core'

const VIEWS = ['month', 'week', 'day'] as const
type ViewType = typeof VIEWS[number]

const viewConfig: Record<ViewType, string> = {
  month: 'dayGridMonth',
  week: 'timeGridWeek',
  day: 'timeGridDay',
}

/** Merge fetches by id so navigating back/forward never drops already-loaded events. */
function mergeById(prev: Content[], next: Content[]): Content[] {
  const map = new Map<string, Content>()
  for (const c of prev) map.set(c.id, c)
  for (const c of next) map.set(c.id, c)
  return [...map.values()].sort((a, b) => (a.planned_at || '').localeCompare(b.planned_at || ''))
}

interface PublicCalendarClientProps {
  slug: string
  initialContent: Content[]
  /** Date range already covered by the server-rendered initialContent. The client
   *  skips refetching until the user navigates outside this window. */
  initialStart: string
  initialEnd: string
  workspaceName: string
  brandLogoUrl?: string | null
  registerUrl: string
}

export function PublicCalendarClient({
  slug,
  initialContent,
  initialStart,
  initialEnd,
  workspaceName,
  brandLogoUrl,
  registerUrl,
}: PublicCalendarClientProps) {
  const { t } = useI18n()
  const { resolvedTheme, setTheme } = useTheme()
  const mounted = useMounted()
  const platformName = usePlatformName()
  const calendarRef = useRef<FullCalendar>(null)
  const [contents, setContents] = useState<Content[]>(initialContent)
  const [selectedContent, setSelectedContent] = useState<Content | null>(null)
  const [view, setView] = useState<ViewType>('month')
  const [viewDate, setViewDate] = useState<Date>(new Date())
  const [viewTitle, setViewTitle] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const lastFetchedRange = useRef<{ start: string; end: string } | null>(null)

  const fetchRange = useCallback(async (start: string, end: string) => {
    lastFetchedRange.current = { start, end }
    setLoading(true)
    setLoadError(false)
    try {
      const res = await fetch('/api/public-content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, start, end }),
      })
      if (!res.ok) throw new Error('Failed to load calendar events')
      const data = (await res.json()) as Content[]
      setContents((prev) => mergeById(prev, data))
    } catch {
      setLoadError(true)
    } finally {
      setLoading(false)
    }
  }, [slug])

  const handleDatesSet = useCallback(
    async (arg: DatesSetArg) => {
      setViewDate(arg.start)
      setViewTitle(arg.view.title)
      const start = arg.start.toISOString()
      const end = arg.end.toISOString()
      // Server already provided this range on load — never re-request it.
      if (start >= initialStart && end <= initialEnd) return
      await fetchRange(start, end)
    },
    [initialStart, initialEnd, fetchRange],
  )

  const handleRetry = useCallback(() => {
    const range = lastFetchedRange.current
    if (range) fetchRange(range.start, range.end)
  }, [fetchRange])

  const goPrev = () => calendarRef.current?.getApi()?.prev()
  const goNext = () => calendarRef.current?.getApi()?.next()
  const goToday = () => calendarRef.current?.getApi()?.today()

  const switchView = useCallback((v: ViewType) => {
    setView(v)
    const api = calendarRef.current?.getApi()
    if (!api) return
    api.changeView(viewConfig[v])
    requestAnimationFrame(() => api.updateSize())
  }, [])

  const isDark = resolvedTheme === 'dark'
  const isDayView = view === 'day'

  const events = contents.map(contentToEvent)

  const dayContents = isDayView
    ? contents
        .filter((c) => isSameDay(c.planned_at, viewDate))
        .sort((a, b) => (a.planned_at || '').localeCompare(b.planned_at || ''))
    : []

  const agendaTitle = viewDate.toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric',
  })

  const isEmpty = contents.length === 0 && !loading && !loadError

  return (
    <div className="min-h-screen pb-36">
      <header className="sticky top-0 z-40 border-b border-[var(--color-border)] bg-[var(--color-surface)]/85 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex h-16 items-center justify-between gap-3">
            <Link href={registerUrl} className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-primary)]/70 text-white shadow-sm">
                <Sparkles className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[var(--color-text-primary)] leading-tight truncate">
                  {platformName}
                </p>
                <p className="text-[11px] text-[var(--color-text-muted)] leading-tight">
                  {t('Share Calendar')}
                </p>
              </div>
            </Link>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setTheme(isDark ? 'light' : 'dark')}
                aria-label={t('Toggle dark mode')}
                className="cursor-pointer p-2.5 rounded-[var(--radius-md)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
              >
                {mounted && isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
              </button>
              <Link
                href={registerUrl}
                className="hidden sm:inline-flex h-9 items-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-4 text-sm font-medium text-white shadow-sm hover:opacity-90 transition-opacity"
                >
                  {t('Create your workspace')}
                </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 pt-8">
        <div className="flex flex-col items-center text-center mb-8">
          <div className="flex items-center gap-2.5 mb-3">
            {brandLogoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={brandLogoUrl} alt={workspaceName} className="h-10 w-10 rounded-[var(--radius-md)] object-cover" />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)]/10 text-[var(--color-primary)] text-base font-bold">
                {workspaceName.charAt(0)}
              </div>
            )}
            <span className="text-sm font-medium text-[var(--color-text-secondary)]">
              {workspaceName}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--color-text-primary)]">
            {t('Content Calendar')}
          </h1>
          <p className="mt-2 text-sm text-[var(--color-text-muted)] max-w-md">
            {t('See what {workspaceName} has planned — schedule, manage, and publish social media content with {platformName}.', { workspaceName, platformName })}
          </p>
        </div>

        <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)] p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-2">
              <button
                onClick={goPrev}
                aria-label={t('Previous')}
                className="cursor-pointer p-2 rounded-[var(--radius-sm)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] transition-colors"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                onClick={goNext}
                aria-label={t('Next')}
                className="cursor-pointer p-2 rounded-[var(--radius-sm)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] transition-colors"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <Button variant="ghost" onClick={goToday} aria-label={t('Go to today')}>
                <CalendarDays className="h-4 w-4" />
                {t('Today')}
              </Button>
              <h2 className="ml-2 text-base font-semibold text-[var(--color-text-primary)] hidden sm:block">
                {viewTitle}
              </h2>
            </div>

            <div className="flex items-center gap-1 border border-[var(--color-border)] rounded-[var(--radius-md)] p-1 bg-[var(--color-surface)]">
              {VIEWS.map((v) => (
                <button
                  key={v}
                  onClick={() => switchView(v)}
                  className={`cursor-pointer px-4 py-1.5 rounded-[var(--radius-sm)] text-sm font-medium transition-colors ${
                    view === v
                      ? 'bg-[var(--color-primary)] text-white shadow-sm'
                      : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]'
                  }`}
                  aria-pressed={view === v}
                >
                  {v === 'month' ? t('Monthly') : v === 'week' ? t('Weekly') : t('Daily')}
                </button>
              ))}
            </div>
          </div>

          {loadError && (
            <div className="mb-5 flex flex-col items-center justify-center gap-3 rounded-[var(--radius-lg)] border border-[var(--color-danger)]/30 bg-[var(--color-danger)]/5 px-6 py-6 text-center">
              <AlertTriangle className="h-6 w-6 text-[var(--color-danger)]" />
              <div>
                <p className="text-sm font-semibold text-[var(--color-text-primary)]">
                  {t('Unable to load this calendar')}
                </p>
                <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                  {t('Events could not be refreshed for this period. Your previously loaded events are still shown.')}
                </p>
              </div>
              <Button variant="secondary" size="sm" onClick={handleRetry} className="gap-1.5">
                <RefreshCw className="h-3.5 w-3.5" />
                {t('Retry')}
              </Button>
            </div>
          )}

          {loading && (
            <div className="mb-5 flex items-center justify-center gap-2 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-4 text-sm text-[var(--color-text-secondary)]">
              <RefreshCw className="h-4 w-4 animate-spin text-[var(--color-primary)]" />
              {t('Loading events')}…
            </div>
          )}

          {isEmpty && (
            <div className="flex flex-col items-center justify-center py-12 px-6 text-center bg-gradient-to-br from-[var(--color-surface-secondary)] to-[var(--color-surface)] rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border)] mb-5">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-[var(--radius-xl)] bg-gradient-to-br from-[var(--color-primary)]/10 to-[var(--color-primary)]/20">
                <CalendarDays className="h-8 w-8 text-[var(--color-primary)]" />
              </div>
              <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-2">
                {t('Nothing scheduled yet')}
              </h3>
              <p className="text-sm text-[var(--color-text-muted)] max-w-sm">
                {t("{workspaceName} hasn't published any posts for this period.", { workspaceName })}
              </p>
            </div>
          )}

          {isDayView ? (
            <div className="flex flex-col gap-4">
              <div>
                <h3 className="text-lg font-semibold text-[var(--color-text-primary)]">{agendaTitle}</h3>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    {t('{n} post scheduled', { n: dayContents.length })}
                  </p>
              </div>

              <div className="flex flex-col gap-3">
                {dayContents.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setSelectedContent(c)}
                    className="group flex items-center gap-4 p-4 rounded-[var(--radius-lg)] bg-[var(--color-surface)] border border-[var(--color-border)] hover:border-[var(--color-primary)]/40 hover:shadow-[var(--shadow-md)] transition-all duration-150 text-left cursor-pointer"
                  >
                    {c.media_urls?.[0] ? (
                      <div className="h-20 w-20 rounded-[var(--radius-md)] overflow-hidden shrink-0 bg-[var(--color-surface-secondary)]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={c.media_urls[0]} alt="" className="h-full w-full object-cover" />
                      </div>
                    ) : (
                      <div className="h-20 w-20 rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] flex items-center justify-center shrink-0">
                        <ImageIcon className="h-7 w-7 text-[var(--color-text-muted)]" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="flex items-center gap-1.5 text-xs font-medium text-[var(--color-text-secondary)]">
                          <PlatformIcon platform={c.platform} className="h-3.5 w-3.5" />
                          {getPlatformLabel(c.platform)}
                        </span>
                        <span className="flex items-center gap-1 text-xs text-[var(--color-text-muted)]">
                          <Clock className="h-3 w-3" />
                          {formatTime(c.planned_at)}
                        </span>
                      </div>
                      <p className="font-medium text-sm text-[var(--color-text-primary)] truncate">
                        {c.title || c.caption || t('Untitled')}
                      </p>
                      {c.caption && (
                        <p className="text-xs text-[var(--color-text-muted)] line-clamp-1 mt-0.5">
                          {c.caption}
                        </p>
                      )}
                    </div>
                    <ChevronRightIcon className="h-4 w-4 text-[var(--color-text-muted)] group-hover:text-[var(--color-primary)] transition-colors shrink-0" />
                  </button>
                ))}

                {dayContents.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-12 px-6 text-center border-2 border-dashed border-[var(--color-border)] rounded-[var(--radius-lg)] text-sm text-[var(--color-text-muted)]">
                    <CalendarDays className="h-6 w-6 mb-2" />
                    {t('Nothing scheduled for this day')}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className={`flex-1 min-w-0 ${isDayView ? 'hidden' : ''}`}>
              <FullCalendar
                ref={calendarRef}
                plugins={[dayGridPlugin as any, timeGridPlugin as any, interactionPlugin as any]}
                initialView="dayGridMonth"
                headerToolbar={false}
                events={events as any}
                datesSet={handleDatesSet as any}
                eventClick={(arg) => {
                  const content = arg.event.extendedProps?.content as Content | undefined
                  if (content) setSelectedContent(content)
                }}
                eventContent={(arg) => (
                  <CalendarEventContent
                    content={arg.event.extendedProps?.content}
                    viewType={arg.view.type}
                  />
                )}
                editable={false}
                height="auto"
                dayMaxEventRows={3}
                moreLinkText={(n) => t('+{n} more', { n })}
                moreLinkClick="popover"
                eventDisplay="block"
                displayEventTime={false}
                displayEventEnd={false}
                slotDuration="01:00:00"
                scrollTime="08:00:00"
                fixedWeekCount={false}
                firstDay={0}
                locale="en"
                dayHeaderFormat={{ weekday: 'short' }}
                noEventsText={t('Nothing scheduled')}
              />
            </div>
          )}
        </div>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--color-border)] bg-[var(--color-surface)]/90 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-center sm:text-left">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-primary)]/70 text-white">
              <Sparkles className="h-4 w-4" />
            </div>
            <p className="text-sm text-[var(--color-text-secondary)]">
              <span className="font-semibold text-[var(--color-text-primary)]">
                {t('Manage your social media with {platformName}', { platformName })}
              </span>
              <span className="hidden sm:inline">{t(' — plan, schedule, and publish like a pro.')}</span>
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-[11px] text-[var(--color-text-muted)]">
              {t('Shared via {platformName}', { platformName })}
            </span>
            <Link
              href={registerUrl}
              className="inline-flex h-10 items-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-5 text-sm font-medium text-white shadow-sm hover:opacity-90 transition-opacity"
            >
              {t('Start Free')}
            </Link>
          </div>
        </div>
      </div>

      {selectedContent && (
        <CalendarPostDrawer
          content={selectedContent}
          onClose={() => setSelectedContent(null)}
          readOnly
          workspaceName={workspaceName}
        />
      )}
    </div>
  )
}
