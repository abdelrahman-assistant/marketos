'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import {
  ChevronLeft, ChevronRight, CalendarDays,
  Clock, X, CheckCircle, AlertCircle, RefreshCw,
  Copy, Trash2, Plus, Image as ImageIcon, PenLine, Zap, Move, User,
} from 'lucide-react'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import interactionPlugin from '@fullcalendar/interaction'
import type { EventContentArg } from '@fullcalendar/core'
import { Button } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Skeleton'
import { Input } from '@/components/ui/Input'
import { StatusBadge } from './StatusBadge'
import { PlatformIcon } from './PlatformIcon'
import { ConfirmDialog } from './ui/ConfirmDialog'
import { QuickCreateModal } from './QuickCreateModal'
import { useToast } from '@/components/ui/Toast'
import { getPlatformLabel, getPlatformColor } from './PlatformSelector'
import {
  getScheduledContent, updateContent, duplicateContent, softDeleteContent,
} from '@/lib/actions/content'
import { publishSingleItem, getConnectedAccounts, getPublishLogsByWorkspace } from '@/lib/actions/publishing'
import { getWorkspaces } from '@/lib/actions/workspace'
import type { Content, ConnectedAccount, PublishLog, Workspace } from '@/types'

const VIEWS = ['month', 'week', 'day'] as const
type ViewType = typeof VIEWS[number]

const viewConfig: Record<ViewType, string> = {
  month: 'dayGridMonth',
  week: 'timeGridWeek',
  day: 'timeGridDay',
}

const statusPill: Record<string, string> = {
  draft: 'bg-[var(--color-warning)]/10 text-[var(--color-warning)]',
  scheduled: 'bg-[var(--color-info)]/10 text-[var(--color-info)]',
  published: 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]',
}

function hexToRgb(hex: string) {
  const h = hex.replace('#', '')
  return {
    r: parseInt(h.substring(0, 2), 16),
    g: parseInt(h.substring(2, 4), 16),
    b: parseInt(h.substring(4, 6), 16),
  }
}

function luminance(hex: string) {
  const { r, g, b } = hexToRgb(hex)
  const rs = r / 255; const gs = g / 255; const bs = b / 255
  const rl = rs <= 0.03928 ? rs / 12.92 : ((rs + 0.055) / 1.055) ** 2.4
  const gl = gs <= 0.03928 ? gs / 12.92 : ((gs + 0.055) / 1.055) ** 2.4
  const bl = bs <= 0.03928 ? bs / 12.92 : ((bs + 0.055) / 1.055) ** 2.4
  return 0.2126 * rl + 0.7152 * gl + 0.0722 * bl
}

function eventTextColor(platform: string) {
  const color = getPlatformColor(platform)
  return luminance(color) > 0.5 ? '#1a1a1a' : '#ffffff'
}

function defaultRange() {
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth(), 1)
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 1)
  return { start: start.toISOString(), end: end.toISOString() }
}

function isSameDay(date: string | null, ref: Date) {
  if (!date) return false
  const d = new Date(date)
  return d.getFullYear() === ref.getFullYear() && d.getMonth() === ref.getMonth() && d.getDate() === ref.getDate()
}

function formatTime(date: string | null) {
  if (!date) return ''
  return new Date(date).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

interface CalendarViewProps {
  workspaceId: string
  canPublish?: boolean
}

function contentToEvent(c: Content) {
  const platformColor = getPlatformColor(c.platform)
  return {
    id: c.id,
    title: c.title || c.caption || 'Untitled',
    start: c.scheduled_at || undefined,
    allDay: false as const,
    extendedProps: { content: c },
    backgroundColor: platformColor,
    borderColor: 'transparent',
    textColor: eventTextColor(c.platform),
  }
}

export function CalendarView({ workspaceId, canPublish = false }: CalendarViewProps) {
  const router = useRouter()
  const calendarRef = useRef<FullCalendar>(null)
  const [contents, setContents] = useState<Content[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedContent, setSelectedContent] = useState<Content | null>(null)
  const [publishing, setPublishing] = useState<string | null>(null)
  const [publishingMeta, setPublishingMeta] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [duplicating, setDuplicating] = useState(false)
  const [moving, setMoving] = useState(false)
  const [savingMove, setSavingMove] = useState(false)
  const [moveDate, setMoveDate] = useState('')
  const [moveTime, setMoveTime] = useState('09:00')
  const [quickCreate, setQuickCreate] = useState<Date | null>(null)
  const [currentRange, setCurrentRange] = useState<{ start: string; end: string }>(defaultRange)
  const [viewDate, setViewDate] = useState<Date>(new Date())
  const [connectedAccounts, setConnectedAccounts] = useState<ConnectedAccount[]>([])
  const [publishLogs, setPublishLogs] = useState<Map<string, PublishLog>>(new Map())
  const [workspaces, setWorkspaces] = useState<Workspace[]>([])
  const [view, setView] = useState<ViewType>('month')
  const { toast } = useToast()

  const fetchContents = useCallback(async (start: string, end: string) => {
    try {
      const [data, logs] = await Promise.all([
        getScheduledContent(workspaceId, start, end),
        getPublishLogsByWorkspace(workspaceId),
      ])
      setContents(data)
      const logMap = new Map<string, PublishLog>()
      for (const log of logs) {
        if (!logMap.has(log.content_id)) logMap.set(log.content_id, log)
      }
      setPublishLogs(logMap)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load calendar')
    } finally {
      setLoading(false)
    }
  }, [workspaceId])

  useEffect(() => {
    fetchContents(currentRange.start, currentRange.end)
  }, [currentRange, fetchContents])

  useEffect(() => {
    if (!canPublish) return
    getConnectedAccounts(workspaceId).then(setConnectedAccounts).catch((err) => {
      toast('error', err instanceof Error ? err.message : 'Failed to load connected accounts')
    })
  }, [workspaceId, canPublish, toast])

  useEffect(() => {
    getWorkspaces().then(setWorkspaces).catch(() => {})
  }, [])

  useEffect(() => {
    if (!selectedContent) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedContent(null)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [selectedContent])

  const handleDatesSet = useCallback((arg: { start: Date; end: Date }) => {
    setCurrentRange({
      start: arg.start.toISOString(),
      end: arg.end.toISOString(),
    })
    setViewDate(arg.start)
  }, [])

  const goPrev = () => calendarRef.current?.getApi()?.prev()
  const goNext = () => calendarRef.current?.getApi()?.next()
  const goToday = () => calendarRef.current?.getApi()?.today()

  const handleDateClick = useCallback((arg: { date: Date }) => {
    setQuickCreate(arg.date)
  }, [])

  const handleEventClick = useCallback((arg: { event: { extendedProps: { content: Content } } }) => {
    setSelectedContent(arg.event.extendedProps.content)
    setMoving(false)
  }, [])

  const handleEventDrop = useCallback(async (arg: any) => {
    const contentId = arg.event.id
    const newDate = arg.event.start
    if (!newDate) return

    const updated = newDate.toISOString()
    const previous = arg.oldEvent?.start ? arg.oldEvent.start.toISOString() : null
    const existing = contents.find((c) => c.id === contentId)
    if (existing?.scheduled_at === updated) {
      arg.revert()
      return
    }

    setContents((prev) =>
      prev.map((c) => c.id === contentId ? { ...c, scheduled_at: updated } : c),
    )

    try {
      await updateContent(contentId, { scheduled_at: updated })
      const movedLabel = new Date(updated).toLocaleDateString('en-US', {
        month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
      })
      toast('success', `Post moved to ${movedLabel}`, previous ? {
        label: 'Undo',
        onClick: async () => {
          try {
            await updateContent(contentId, { scheduled_at: previous })
            setContents((prev) =>
              prev.map((c) => c.id === contentId ? { ...c, scheduled_at: previous } : c),
            )
            toast('success', 'Moved back')
          } catch {
            toast('error', 'Failed to undo')
          }
        },
      } : undefined)
    } catch {
      arg.revert()
      toast('error', 'Failed to save new date')
      fetchContents(currentRange.start, currentRange.end)
    }
  }, [contents, fetchContents, currentRange, toast])

  const refreshFCEvent = useCallback((content: Content) => {
    const api = calendarRef.current?.getApi()
    if (!api) return
    const existing = api.getEventById(content.id)
    if (existing) existing.remove()
    if (content.scheduled_at) {
      api.addEvent(contentToEvent(content))
    }
  }, [])

  const switchView = useCallback((v: ViewType) => {
    setView(v)
    const api = calendarRef.current?.getApi()
    if (!api) return
    api.changeView(viewConfig[v])
    requestAnimationFrame(() => api.updateSize())
  }, [])

  const hasConnectedAccount = connectedAccounts.some((a) => a.status === 'connected')

  const handlePublishNow = useCallback(async (content: Content) => {
    setPublishingMeta(content.id)
    try {
      await publishSingleItem(content.id, workspaceId)
      const logs = await getPublishLogsByWorkspace(workspaceId)
      const logMap = new Map<string, PublishLog>()
      for (const log of logs) {
        if (!logMap.has(log.content_id)) logMap.set(log.content_id, log)
      }
      setPublishLogs(logMap)
      const updated = { ...content, status: 'published' as const, published_at: new Date().toISOString() }
      setContents((prev) => prev.map((c) => c.id === content.id ? updated : c))
      setSelectedContent(updated)
      refreshFCEvent(updated)
      router.refresh()
      toast('success', 'Published successfully')
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to publish')
    } finally {
      setPublishingMeta(null)
    }
  }, [workspaceId, refreshFCEvent, router, toast])

  const handleMarkPublished = useCallback(async (content: Content) => {
    setPublishing(content.id)
    try {
      await updateContent(content.id, {
        status: 'published',
        published_at: new Date().toISOString(),
      })
      const updated = { ...content, status: 'published' as const, published_at: new Date().toISOString() }
      setContents((prev) =>
        prev.map((c) => c.id === content.id ? updated : c),
      )
      setSelectedContent(updated)
      refreshFCEvent(updated)
      router.refresh()
    } catch {
      toast('error', 'Failed to mark as published')
    } finally {
      setPublishing(null)
    }
  }, [refreshFCEvent, router, toast])

  const handleDuplicate = useCallback(async () => {
    if (!selectedContent) return
    setDuplicating(true)
    try {
      await duplicateContent(selectedContent.id)
      toast('success', 'Post duplicated')
      fetchContents(currentRange.start, currentRange.end)
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to duplicate post')
    } finally {
      setDuplicating(false)
    }
  }, [selectedContent, fetchContents, currentRange, toast])

  const handleDelete = useCallback(async () => {
    if (!selectedContent) return
    setDeleting(true)
    try {
      await softDeleteContent(selectedContent.id)
      setContents((prev) => prev.filter((c) => c.id !== selectedContent.id))
      setSelectedContent(null)
      toast('success', 'Post deleted')
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to delete post')
    } finally {
      setDeleting(false)
      setConfirmDelete(false)
    }
  }, [selectedContent, toast])

  const openMove = useCallback((content: Content) => {
    const date = content.scheduled_at ? new Date(content.scheduled_at) : new Date()
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    setMoveDate(`${y}-${m}-${d}`)
    setMoveTime(
      `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`,
    )
    setMoving(true)
  }, [])

  const handleMove = useCallback(async () => {
    if (!selectedContent || !moveDate) return
    setSavingMove(true)
    try {
      const newDate = new Date(`${moveDate}T${moveTime || '09:00'}`)
      if (isNaN(newDate.getTime())) throw new Error('Invalid date')
      await updateContent(selectedContent.id, { scheduled_at: newDate.toISOString() })
      const updated = { ...selectedContent, scheduled_at: newDate.toISOString() }
      setContents((prev) => prev.map((c) => c.id === updated.id ? updated : c))
      setSelectedContent(updated)
      refreshFCEvent(updated)
      setMoving(false)
      toast('success', `Post moved to ${newDate.toLocaleDateString('en-US', {
        month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
      })}`)
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to move post')
    } finally {
      setSavingMove(false)
    }
  }, [selectedContent, moveDate, moveTime, refreshFCEvent, toast])

  function getPublishStatus(contentId: string) {
    return publishLogs.get(contentId)?.status || null
  }

  function getPublishLogForContent(contentId: string) {
    return publishLogs.get(contentId) || null
  }

  function eventClassNames(arg: { event: { id: string } }) {
    const status = getPublishStatus(arg.event.id)
    if (status === 'published') return ['publish-status-published']
    if (status === 'failed') return ['publish-status-failed']
    if (status === 'publishing' || status === 'queued') return ['publish-status-queued']
    return []
  }

  const renderEventContent = useCallback((arg: EventContentArg) => {
    const content = arg.event.extendedProps?.content as Content | undefined
    if (!content) return null
    const time = formatTime(content.scheduled_at)
    const title = content.title || content.caption || 'Untitled'
    if (arg.view.type === 'timeGridWeek' || arg.view.type === 'timeGridDay') {
      return (
        <div className="flex flex-col gap-0.5 min-w-0">
          <span className="fc-event-time text-[0.6rem] font-semibold opacity-80">{time}</span>
          <span className="flex items-center gap-1 min-w-0">
            <PlatformIcon platform={content.platform} className="h-3 w-3 shrink-0" />
            <span className="fc-event-title truncate">{title}</span>
          </span>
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
  }, [])

  const scheduledCount = contents.filter((c) => c.status === 'scheduled').length
  const publishedCount = contents.filter((c) => c.status === 'published').length
  const draftCount = contents.filter((c) => c.status === 'draft').length
  const events = contents.map(contentToEvent)

  const dayContents = view === 'day'
    ? contents
        .filter((c) => isSameDay(c.scheduled_at, viewDate))
        .sort((a, b) => (a.scheduled_at || '').localeCompare(b.scheduled_at || ''))
    : []

  const agendaTitle = viewDate.toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric',
  })

  const isDayView = view === 'day'

  if (loading) {
    return (
      <div>
        <Skeleton className="h-8 w-48 mb-4" />
        <Skeleton className="h-[500px] w-full rounded-[var(--radius-lg)]" />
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
            fetchContents(currentRange.start, currentRange.end)
          }}
        >
          Retry
        </Button>
      </div>
    )
  }

  return (
    <>
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <button
            onClick={goPrev}
            aria-label="Previous"
            className="cursor-pointer p-2 rounded-[var(--radius-sm)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] transition-colors"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            onClick={goNext}
            aria-label="Next"
            className="cursor-pointer p-2 rounded-[var(--radius-sm)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] transition-colors"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-1 ml-2 border border-[var(--color-border)] rounded-[var(--radius-md)] p-1 bg-[var(--color-surface)]">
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
                {v === 'month' ? 'Monthly' : v === 'week' ? 'Weekly' : 'Daily'}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" onClick={goToday} aria-label="Go to today">
            <CalendarDays className="h-4 w-4" />
            Today
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-4 mb-5 text-xs text-[var(--color-text-muted)]">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[var(--color-info)]" />
          {scheduledCount} scheduled
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[var(--color-primary)]" />
          {publishedCount} published
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[var(--color-text-muted)]" />
          {draftCount} drafts
        </span>
      </div>

      {contents.length === 0 && (
        <div className="flex flex-col items-center justify-center py-12 px-6 text-center bg-gradient-to-br from-[var(--color-surface-secondary)] to-[var(--color-surface)] rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border)] mb-5">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-[var(--radius-xl)] bg-gradient-to-br from-[var(--color-primary)]/10 to-[var(--color-primary)]/20">
            <CalendarDays className="h-8 w-8 text-[var(--color-primary)]" />
          </div>
          <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-2">
            Nothing scheduled yet
          </h3>
          <p className="text-sm text-[var(--color-text-muted)] max-w-sm mb-6">
            Click any day to create your first post
          </p>
          <Button className="h-11 px-6" onClick={() => setQuickCreate(new Date())}>
            <Plus className="h-5 w-5" />
            Create Post
          </Button>
        </div>
      )}

      {isDayView ? (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">{agendaTitle}</h2>
              <p className="text-xs text-[var(--color-text-muted)]">
                {dayContents.length} post{dayContents.length === 1 ? '' : 's'} scheduled
              </p>
            </div>
            <Button variant="secondary" onClick={() => setQuickCreate(viewDate)}>
              <Plus className="h-4 w-4" />
              Add post
            </Button>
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
                      {formatTime(c.scheduled_at)}
                    </span>
                    <span className="ml-auto">
                      <StatusBadge status={c.status} />
                    </span>
                  </div>
                  <p className="font-medium text-sm text-[var(--color-text-primary)] truncate">
                    {c.title || c.caption || 'Untitled'}
                  </p>
                  {c.caption && (
                    <p className="text-xs text-[var(--color-text-muted)] line-clamp-1 mt-0.5">
                      {c.caption}
                    </p>
                  )}
                </div>
                <ChevronRight className="h-4 w-4 text-[var(--color-text-muted)] group-hover:text-[var(--color-primary)] transition-colors shrink-0" />
              </button>
            ))}

            {dayContents.length === 0 && (
              <button
                onClick={() => setQuickCreate(viewDate)}
                className="flex flex-col items-center justify-center py-12 px-6 text-center border-2 border-dashed border-[var(--color-border)] rounded-[var(--radius-lg)] text-sm text-[var(--color-text-muted)] hover:border-[var(--color-primary)]/40 hover:text-[var(--color-primary)] transition-colors cursor-pointer"
              >
                <Plus className="h-6 w-6 mb-2" />
                Nothing scheduled — click to create a post
              </button>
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
            dateClick={handleDateClick as any}
            eventClick={handleEventClick as any}
            eventDrop={handleEventDrop as any}
            eventContent={renderEventContent as any}
            eventClassNames={eventClassNames as any}
            editable={true}
            eventDragMinDistance={10}
            height="auto"
            dayMaxEventRows={3}
            moreLinkText={(n) => `+${n} more`}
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
            noEventsText="Nothing scheduled"
          />
        </div>
      )}

      {selectedContent && (
        <div className="fixed inset-0 z-50" onClick={() => setSelectedContent(null)}>
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" aria-hidden />
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute inset-y-0 right-0 w-full max-w-md bg-[var(--color-surface)] shadow-[var(--shadow-xl)] overflow-y-auto animate-in slide-in-from-right-10 duration-300"
          >
            <div className="p-6">
              <div className="flex items-center justify-between">
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider ${statusPill[selectedContent.status] || statusPill.draft}`}
                >
                  {selectedContent.status}
                </span>
                <button
                  onClick={() => setSelectedContent(null)}
                  className="cursor-pointer p-2 rounded-[var(--radius-sm)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
                  aria-label="Close preview"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {selectedContent.media_urls?.[0] ? (
                <div className="mt-6 aspect-video rounded-2xl overflow-hidden bg-[var(--color-surface-secondary)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={selectedContent.media_urls[0]} alt="" className="h-full w-full object-cover" />
                </div>
              ) : (
                <div className="mt-6 aspect-video rounded-2xl bg-[var(--color-surface-secondary)] flex items-center justify-center">
                  <ImageIcon className="h-10 w-10 text-[var(--color-text-muted)]" />
                </div>
              )}

              <h3 className="mt-6 text-lg font-semibold text-[var(--color-text-primary)] break-words">
                {selectedContent.title || selectedContent.caption || 'Untitled'}
              </h3>

              {selectedContent.caption && (
                <p className="mt-1.5 text-sm text-[var(--color-text-muted)] line-clamp-3">
                  {selectedContent.caption}
                </p>
              )}

              <div className="mt-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)] p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] text-[var(--color-text-muted)]">Platform</span>
                  <span className="flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-text-primary)]">
                    <PlatformIcon platform={selectedContent.platform} className="h-3.5 w-3.5" />
                    {getPlatformLabel(selectedContent.platform)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[13px] text-[var(--color-text-muted)]">Scheduled</span>
                  <span className="flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-text-primary)]">
                    <Clock className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
                    {selectedContent.scheduled_at
                      ? new Date(selectedContent.scheduled_at).toLocaleDateString('en-US', {
                          month: 'short', day: 'numeric',
                          hour: 'numeric', minute: '2-digit',
                        })
                      : 'Not scheduled'}
                  </span>
                </div>
                {workspaces.find((w) => w.id === selectedContent.workspace_id) && (
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] text-[var(--color-text-muted)]">Author</span>
                    <span className="flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-text-primary)]">
                      <User className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
                      {workspaces.find((w) => w.id === selectedContent.workspace_id)?.name}
                    </span>
                  </div>
                )}
              </div>

              {(() => {
                const pubLog = getPublishLogForContent(selectedContent.id)
                if (pubLog && pubLog.status === 'published') {
                  return (
                    <div className="mt-6 rounded-2xl border border-[var(--color-success)]/20 bg-[var(--color-success)]/5 p-4">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-4 w-4 text-[var(--color-success)] shrink-0" />
                        <p className="text-[13px] font-medium text-[var(--color-success)]">Published</p>
                      </div>
                      {pubLog.platform_post_url && (
                        <a href={pubLog.platform_post_url} target="_blank" rel="noopener noreferrer"
                          className="mt-1.5 block text-[13px] font-medium text-[var(--color-primary)] hover:underline truncate">
                          View post →
                        </a>
                      )}
                    </div>
                  )
                }
                if (pubLog && pubLog.status === 'failed') {
                  return (
                    <div className="mt-6 rounded-2xl border border-[var(--color-danger)]/20 bg-[var(--color-danger)]/5 p-4">
                      <div className="flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 text-[var(--color-danger)] shrink-0" />
                        <p className="text-[13px] font-medium text-[var(--color-danger)]">Publishing failed</p>
                      </div>
                      {pubLog.error_message && (
                        <p className="mt-1 text-[13px] text-[var(--color-text-muted)] break-words">{pubLog.error_message}</p>
                      )}
                      {canPublish && (
                        <button onClick={() => handlePublishNow(selectedContent)}
                          className="mt-2 text-[13px] font-medium text-[var(--color-primary)] hover:underline cursor-pointer">
                          Retry publish →
                        </button>
                      )}
                    </div>
                  )
                }
                if (pubLog && (pubLog.status === 'queued' || pubLog.status === 'publishing')) {
                  return (
                    <div className="mt-6 rounded-2xl border border-[var(--color-warning)]/20 bg-[var(--color-warning)]/5 p-4">
                      <div className="flex items-center gap-2">
                        <RefreshCw className="h-4 w-4 text-[var(--color-warning)] animate-spin shrink-0" />
                        <p className="text-[13px] font-medium text-[var(--color-warning)] capitalize">{pubLog.status}</p>
                      </div>
                    </div>
                  )
                }
                return null
              })()}

              {selectedContent.status === 'scheduled' && canPublish && hasConnectedAccount && (
                <div className="mt-6 rounded-2xl border border-[var(--color-info)]/20 bg-[var(--color-info)]/5 p-4">
                  <div className="flex items-center gap-2">
                    <Zap className="h-4 w-4 text-[var(--color-info)] shrink-0" />
                    <p className="text-[13px] font-medium text-[var(--color-text-primary)]">Ready to publish</p>
                  </div>
                  <p className="mt-1 text-[13px] text-[var(--color-text-muted)]">
                    Publish this post to {getPlatformLabel(selectedContent.platform)} now.
                  </p>
                  <button
                    onClick={() => handlePublishNow(selectedContent)}
                    disabled={publishingMeta === selectedContent.id}
                    className="mt-2 text-[13px] font-medium text-[var(--color-primary)] hover:underline cursor-pointer disabled:opacity-50"
                  >
                    {publishingMeta === selectedContent.id ? 'Publishing…' : 'Publish now →'}
                  </button>
                </div>
              )}

              {selectedContent.status === 'scheduled' && canPublish && !hasConnectedAccount && (
                <div className="mt-6 rounded-2xl border border-[var(--color-warning)]/20 bg-[var(--color-warning)]/5 p-4">
                  <div className="flex items-center gap-2">
                    <Zap className="h-4 w-4 text-[var(--color-warning)] shrink-0" />
                    <p className="text-[13px] font-medium text-[var(--color-text-primary)]">Publishing unavailable</p>
                  </div>
                  <p className="mt-1 text-[13px] text-[var(--color-text-muted)]">
                    No connected {getPlatformLabel(selectedContent.platform)} account.
                  </p>
                  <div className="mt-2 flex items-center gap-4">
                    <button
                      onClick={() => router.push('/settings')}
                      className="text-[13px] font-medium text-[var(--color-primary)] hover:underline cursor-pointer"
                    >
                      Connect account →
                    </button>
                    <button
                      onClick={() => handleMarkPublished(selectedContent)}
                      disabled={publishing === selectedContent.id}
                      className="text-[13px] font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:underline cursor-pointer disabled:opacity-50"
                    >
                      {publishing === selectedContent.id ? 'Marking…' : 'Mark as published'}
                    </button>
                  </div>
                </div>
              )}

              {selectedContent.status === 'scheduled' && !canPublish && (
                <div className="mt-6 rounded-2xl border border-[var(--color-warning)]/20 bg-[var(--color-warning)]/5 p-4">
                  <div className="flex items-center gap-2">
                    <Zap className="h-4 w-4 text-[var(--color-warning)] shrink-0" />
                    <p className="text-[13px] font-medium text-[var(--color-text-primary)]">Publishing unavailable</p>
                  </div>
                  <p className="mt-1 text-[13px] text-[var(--color-text-muted)]">
                    Publishing requires a Starter or Pro plan.
                  </p>
                  <button
                    onClick={() => router.push('/plans')}
                    className="mt-2 text-[13px] font-medium text-[var(--color-primary)] hover:underline cursor-pointer"
                  >
                    View plans →
                  </button>
                </div>
              )}

              <div className="mt-6">
                <Button
                  variant="primary"
                  className="w-full h-11"
                  onClick={() => router.push(`/content/${selectedContent.id}`)}
                >
                  <PenLine className="h-4 w-4" />
                  Edit Post
                </Button>
              </div>

              <div className="mt-2.5 flex items-center gap-2">
                <Button
                  variant="secondary"
                  className="flex-1 h-10"
                  loading={duplicating}
                  onClick={handleDuplicate}
                >
                  <Copy className="h-4 w-4" />
                  Duplicate
                </Button>
                <Button
                  variant="secondary"
                  className="flex-1 h-10"
                  onClick={() => openMove(selectedContent)}
                >
                  <Move className="h-4 w-4" />
                  Move
                </Button>
                <Button
                  variant="ghost"
                  className="flex-1 h-10 border border-[var(--color-danger)]/25 text-[var(--color-danger)] hover:bg-[var(--color-danger)]/10 hover:text-[var(--color-danger)]"
                  onClick={() => setConfirmDelete(true)}
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </Button>
              </div>

              {moving && (
                <div className="mt-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)] p-4 space-y-3">
                  <p className="text-[13px] font-medium text-[var(--color-text-primary)]">Move to a new date</p>
                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      label="Date"
                      type="date"
                      value={moveDate}
                      onChange={(e) => setMoveDate(e.target.value)}
                    />
                    <Input
                      label="Time"
                      type="time"
                      value={moveTime}
                      onChange={(e) => setMoveTime(e.target.value)}
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" className="flex-1 h-10" onClick={() => setMoving(false)} disabled={savingMove}>
                      Cancel
                    </Button>
                    <Button variant="secondary" className="flex-1 h-10" loading={savingMove} onClick={handleMove}>
                      <Move className="h-4 w-4" />
                      Move post
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {quickCreate && (
        <QuickCreateModal
          open
          workspaceId={workspaceId}
          defaultDate={quickCreate}
          onClose={() => setQuickCreate(null)}
          onCreated={() => fetchContents(currentRange.start, currentRange.end)}
        />
      )}

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={handleDelete}
        title="Delete post?"
        message="This will move the post to trash. You can restore it later from the content library."
        confirmLabel="Delete"
        loading={deleting}
      />

      <style>{`
        .publish-status-published .fc-event-title::after {
          content: ' ✓';
          color: var(--color-success);
          font-size: 0.7em;
        }
        .publish-status-failed .fc-event-title::after {
          content: ' ✗';
          color: var(--color-danger);
          font-size: 0.7em;
        }
        .publish-status-queued .fc-event-title::after {
          content: ' ⟳';
          color: var(--color-warning);
          font-size: 0.7em;
        }
      `}</style>
    </>
  )
}
