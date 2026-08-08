'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import {
  ChevronLeft, ChevronRight, CalendarDays,
  Clock, Plus, Image as ImageIcon, ChevronRight as ChevronRightIcon,
} from 'lucide-react'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import interactionPlugin from '@fullcalendar/interaction'
import { Button } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Skeleton'
import { StatusBadge } from './StatusBadge'
import { PlatformIcon } from './PlatformIcon'
import { QuickCreateModal } from './QuickCreateModal'
import { CalendarEventContent } from './CalendarEventContent'
import { CalendarPostDrawer, type CalendarPostDrawerActions } from './CalendarPostDrawer'
import { useToast } from '@/components/ui/Toast'
import { getPlatformLabel } from './PlatformSelector'
import {
  getScheduledContent, updateContent, duplicateContent, softDeleteContent,
} from '@/lib/actions/content'
import { listPlanningItemsInRange, updatePlanningItem } from '@/lib/actions/planning'
import { publishSingleItem, getConnectedAccounts, getPublishLogsByWorkspace } from '@/lib/actions/publishing'
import { wsContentPath, wsPlanningPath } from '@/lib/workspace-paths'
import { getWorkspaces } from '@/lib/actions/workspace'
import { contentToEvent, planningToEvent, formatTime, isSameDay } from '@/lib/calendar-utils'
import type { Content, ConnectedAccount, PlanningItem, PublishLog, Workspace } from '@/types'

const VIEWS = ['month', 'week', 'day'] as const
type ViewType = typeof VIEWS[number]

const viewConfig: Record<ViewType, string> = {
  month: 'dayGridMonth',
  week: 'timeGridWeek',
  day: 'timeGridDay',
}

function defaultRange() {
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth(), 1)
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 1)
  return { start: start.toISOString(), end: end.toISOString() }
}

interface CalendarViewProps {
  workspaceId: string
  canPublish?: boolean
}

export function CalendarView({ workspaceId, canPublish = false }: CalendarViewProps) {
  const router = useRouter()
  const calendarRef = useRef<FullCalendar>(null)
  const [contents, setContents] = useState<Content[]>([])
  const [planningItems, setPlanningItems] = useState<PlanningItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedContent, setSelectedContent] = useState<Content | null>(null)
  const [publishing, setPublishing] = useState<string | null>(null)
  const [publishingMeta, setPublishingMeta] = useState<string | null>(null)
  const [duplicating, setDuplicating] = useState(false)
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
      const [data, logs, planning] = await Promise.all([
        getScheduledContent(workspaceId, start, end),
        getPublishLogsByWorkspace(workspaceId),
        listPlanningItemsInRange(workspaceId, start, end),
      ])
      setContents(data)
      setPlanningItems(planning)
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

  const handleEventClick = useCallback((arg: {
    event: { extendedProps: { content?: Content; planningItem?: PlanningItem } }
  }) => {
    const planning = arg.event.extendedProps.planningItem
    if (planning) {
      if (planning.content_id) {
        router.push(wsContentPath(workspaceId, planning.content_id))
      } else {
        router.push(wsPlanningPath(workspaceId, planning.document_id))
      }
      return
    }
    const content = arg.event.extendedProps.content
    if (content) setSelectedContent(content)
  }, [router, workspaceId])

  const handleEventDrop = useCallback(async (arg: any) => {
    const eventId = arg.event.id
    const newDate = arg.event.start
    if (!newDate) return
    const updated = newDate.toISOString()
    const previous = arg.oldEvent?.start ? arg.oldEvent.start.toISOString() : null

    // Planning placeholder — just reschedule the planned date
    if (eventId.startsWith('planning:')) {
      const planningId = eventId.slice('planning:'.length)
      const existing = planningItems.find((p) => p.id === planningId)
      if (existing?.planned_date === updated) {
        arg.revert()
        return
      }
      setPlanningItems((prev) =>
        prev.map((p) => p.id === planningId ? { ...p, planned_date: updated } : p),
      )
      try {
        await updatePlanningItem(planningId, { planned_date: updated })
        toast('success', 'Planned date moved')
      } catch {
        arg.revert()
        toast('error', 'Failed to save new date')
        fetchContents(currentRange.start, currentRange.end)
      }
      return
    }

    const contentId = eventId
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
  }, [contents, planningItems, fetchContents, currentRange, toast])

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
    try {
      await softDeleteContent(selectedContent.id)
      setContents((prev) => prev.filter((c) => c.id !== selectedContent.id))
      setSelectedContent(null)
      toast('success', 'Post deleted')
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to delete post')
    }
  }, [selectedContent, toast])

  function getPublishStatus(contentId: string) {
    return publishLogs.get(contentId)?.status || null
  }

  function eventClassNames(arg: { event: { id: string } }) {
    const status = getPublishStatus(arg.event.id)
    if (status === 'published') return ['publish-status-published']
    if (status === 'failed') return ['publish-status-failed']
    if (status === 'publishing' || status === 'queued') return ['publish-status-queued']
    return []
  }

  const handleMoved = useCallback((content: Content) => {
    setContents((prev) => prev.map((c) => c.id === content.id ? content : c))
    setSelectedContent(content)
    refreshFCEvent(content)
  }, [refreshFCEvent])

  const drawerActions: CalendarPostDrawerActions | undefined = {
    canPublish,
    hasConnectedAccount,
    onEdit: () => {
      if (selectedContent) router.push(wsContentPath(workspaceId, selectedContent.id))
    },
    onPublishNow: handlePublishNow,
    publishingNow: !!publishingMeta,
    onMarkPublished: handleMarkPublished,
    markingPublished: !!publishing,
    onDuplicate: handleDuplicate,
    duplicating,
    onDelete: handleDelete,
  }

  const selectedWorkspaceName = selectedContent
    ? workspaces.find((w) => w.id === selectedContent.workspace_id)?.name || null
    : null

  const scheduledCount = contents.filter((c) => c.status === 'scheduled').length
  const publishedCount = contents.filter((c) => c.status === 'published').length
  const draftCount = contents.filter((c) => c.status === 'draft').length
  const plannedCount = planningItems.length
  const events = [...contents.map(contentToEvent), ...planningItems.map(planningToEvent)]

  const dayContents = view === 'day'
    ? contents
        .filter((c) => isSameDay(c.scheduled_at, viewDate))
        .sort((a, b) => (a.scheduled_at || '').localeCompare(b.scheduled_at || ''))
    : []

  const dayPlanningItems = view === 'day'
    ? planningItems.filter((p) => isSameDay(p.planned_date, viewDate))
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
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full border border-dashed border-[var(--color-text-muted)] bg-transparent" />
          {plannedCount} planned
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
                {dayPlanningItems.length > 0 ? ` · ${dayPlanningItems.length} planned` : ''}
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
                <ChevronRightIcon className="h-4 w-4 text-[var(--color-text-muted)] group-hover:text-[var(--color-primary)] transition-colors shrink-0" />
              </button>
            ))}

            {dayPlanningItems.map((p) => (
              <button
                key={p.id}
                onClick={() => router.push(p.content_id ? wsContentPath(workspaceId, p.content_id) : wsPlanningPath(workspaceId, p.document_id))}
                className="group flex items-center gap-4 p-4 rounded-[var(--radius-lg)] bg-[var(--color-surface)] border border-dashed border-[var(--color-border)] hover:border-[var(--color-primary)]/40 hover:shadow-[var(--shadow-md)] transition-all duration-150 text-left cursor-pointer"
              >
                <div className="h-20 w-20 rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] flex items-center justify-center shrink-0">
                  <CalendarDays className="h-7 w-7 text-[var(--color-text-muted)]" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="flex items-center gap-1.5 text-xs font-medium text-[var(--color-text-secondary)]">
                      <PlatformIcon platform={p.platform} className="h-3.5 w-3.5" />
                      {getPlatformLabel(p.platform)}
                    </span>
                    <span className="flex items-center gap-1 text-xs text-[var(--color-text-muted)]">
                      <Clock className="h-3 w-3" />
                      {formatTime(p.planned_date)}
                    </span>
                    <span className="ml-auto rounded-full bg-[var(--color-text-muted)]/10 px-2 py-0.5 text-[10px] font-semibold text-[var(--color-text-muted)]">
                      Planned
                    </span>
                  </div>
                  <p className="font-medium text-sm text-[var(--color-text-primary)] truncate">
                    {p.topic || 'Planned post'}
                  </p>
                  {p.notes && (
                    <p className="text-xs text-[var(--color-text-muted)] line-clamp-1 mt-0.5">
                      {p.notes}
                    </p>
                  )}
                </div>
                <ChevronRightIcon className="h-4 w-4 text-[var(--color-text-muted)] group-hover:text-[var(--color-primary)] transition-colors shrink-0" />
              </button>
            ))}

            {dayContents.length === 0 && dayPlanningItems.length === 0 && (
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
            eventContent={(arg) => {
              const planning = arg.event.extendedProps?.planningItem
              if (planning) {
                return (
                  <CalendarEventContent
                    content={{
                      id: planning.id,
                      workspace_id: planning.workspace_id,
                      title: planning.topic || 'Planned post',
                      caption: planning.notes ?? '',
                      platform: planning.platform as Content['platform'],
                      status: 'draft',
                      campaign_id: null,
                      media_urls: [],
                      scheduled_at: planning.planned_date,
                      published_at: null,
                      created_at: planning.created_at,
                      updated_at: planning.updated_at,
                      deleted_at: null,
                    }}
                    viewType={arg.view.type}
                  />
                )
              }
              return (
                <CalendarEventContent
                  content={arg.event.extendedProps?.content}
                  viewType={arg.view.type}
                />
              )
            }}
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
        <CalendarPostDrawer
          key={selectedContent.id}
          content={selectedContent}
          onClose={() => setSelectedContent(null)}
          workspaceName={selectedWorkspaceName}
          publishLog={publishLogs.get(selectedContent.id) || null}
          onMoved={handleMoved}
          actions={drawerActions}
        />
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
        .planning-placeholder {
          opacity: 0.85;
          box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.25);
        }
        .planning-placeholder .fc-event-title::after {
          content: ' (planned)';
          font-size: 0.75em;
          opacity: 0.8;
        }
      `}</style>
    </>
  )
}
