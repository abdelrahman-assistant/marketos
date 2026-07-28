'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import {
  ChevronLeft, ChevronRight, CalendarDays,
  Clock, X, ExternalLink, CheckCircle, Send,
} from 'lucide-react'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import interactionPlugin from '@fullcalendar/interaction'
import { Button } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Skeleton'
import { StatusBadge } from './StatusBadge'
import { UpgradeOverlay } from './UpgradeOverlay'
import { useToast } from '@/components/ui/Toast'
import { getPlatformLabel, getPlatformColor } from './PlatformSelector'
import { getScheduledContent, updateContent } from '@/lib/actions/content'
import { publishSingleItem, getConnectedAccounts } from '@/lib/actions/publishing'
import type { Content, ConnectedAccount } from '@/types'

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

interface CalendarViewProps {
  workspaceId: string
  canPublish?: boolean
}

function contentToEvent(c: Content) {
  return {
    id: c.id,
    title: c.title || 'Untitled',
    start: c.scheduled_at || undefined,
    allDay: true as const,
    extendedProps: { content: c },
    backgroundColor: getPlatformColor(c.platform),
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
  const [currentRange, setCurrentRange] = useState<{ start: string; end: string }>(defaultRange)
  const [connectedAccounts, setConnectedAccounts] = useState<ConnectedAccount[]>([])
  const { toast } = useToast()

  const fetchContents = useCallback(async (start: string, end: string) => {
    try {
      const data = await getScheduledContent(workspaceId, start, end)
      setContents(data)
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
  }, [])

  const goPrev = () => calendarRef.current?.getApi()?.prev()
  const goNext = () => calendarRef.current?.getApi()?.next()
  const goToday = () => calendarRef.current?.getApi()?.today()

  const handleEventClick = useCallback((arg: { event: { extendedProps: { content: Content } } }) => {
    setSelectedContent(arg.event.extendedProps.content)
  }, [])

  const refreshFCEvent = useCallback((content: Content) => {
    const api = calendarRef.current?.getApi()
    if (!api) return
    const existing = api.getEventById(content.id)
    if (existing) existing.remove()
    if (content.scheduled_at) {
      api.addEvent(contentToEvent(content))
    }
  }, [])

  const hasConnectedAccount = connectedAccounts.some((a) => a.status === 'connected')

  const handlePublishNow = useCallback(async (content: Content) => {
    setPublishingMeta(content.id)
    try {
      await publishSingleItem(content.id, workspaceId)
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

  const scheduledCount = contents.filter((c) => c.status === 'scheduled').length
  const publishedCount = contents.filter((c) => c.status === 'published').length
  const draftCount = contents.filter((c) => c.status === 'draft' || c.status === 'idea' || c.status === 'ready').length
  const events = contents.map(contentToEvent)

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
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <button
            onClick={goPrev}
            aria-label="Previous month"
            className="cursor-pointer p-1.5 rounded-[var(--radius-sm)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] transition-colors"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            onClick={goNext}
            aria-label="Next month"
            className="cursor-pointer p-1.5 rounded-[var(--radius-sm)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] transition-colors"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
          <Button variant="ghost" onClick={goToday} aria-label="Go to today">
            <CalendarDays className="h-4 w-4" />
            Today
          </Button>
      </div>

      <div className="flex items-center gap-4 mb-4 text-xs text-[var(--color-text-muted)]">
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-[var(--color-info)]" />
          {scheduledCount} scheduled
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-[var(--color-primary)]" />
          {publishedCount} published
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-[var(--color-text-muted)]" />
          {draftCount} drafts
        </span>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        <div className="flex-1 min-w-0">
          <FullCalendar
            ref={calendarRef}
            plugins={[dayGridPlugin as any, interactionPlugin as any]}
            initialView="dayGridMonth"
            headerToolbar={false}
            events={events as any}
            datesSet={handleDatesSet as any}
            eventClick={handleEventClick as any}
            height="auto"
            dayMaxEventRows={3}
            moreLinkText={(n) => `+${n} more`}
            moreLinkClick="popover"
            eventDisplay="block"
            displayEventTime={false}
            fixedWeekCount={false}
            firstDay={0}
            locale="en"
            dayHeaderFormat={{ weekday: 'short' }}
            noEventsText="Nothing scheduled"
          />
        </div>

        {selectedContent && (
          <div
            className="fixed inset-0 z-50 flex lg:static lg:z-auto"
            onClick={() => setSelectedContent(null)}
          >
            <div className="hidden lg:block lg:static lg:z-auto lg:grow" />
            <div
              onClick={(e) => e.stopPropagation()}
              className="ml-auto w-full max-w-sm bg-[var(--color-surface)] shadow-[var(--shadow-xl)] lg:shadow-[var(--shadow-md)] lg:border lg:border-[var(--color-border)] lg:rounded-[var(--radius-lg)] lg:w-80 lg:shrink-0 lg:sticky lg:top-6 lg:self-start overflow-y-auto"
            >
              <div className="p-5">
                <div className="flex items-center justify-between mb-4">
                  <StatusBadge status={selectedContent.status} />
                  <button
                    onClick={() => setSelectedContent(null)}
                    className="cursor-pointer text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors"
                    aria-label="Close preview"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <h3 className="font-semibold text-[var(--color-text-primary)] mb-2">
                  {selectedContent.title || 'Untitled'}
                </h3>

                {selectedContent.caption && (
                  <p className="text-sm text-[var(--color-text-secondary)] mb-3 line-clamp-4">
                    {selectedContent.caption}
                  </p>
                )}

                <div className="space-y-2 text-xs text-[var(--color-text-muted)] mb-4">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: getPlatformColor(selectedContent.platform) }}
                    />
                    {getPlatformLabel(selectedContent.platform)}
                  </div>
                  {selectedContent.scheduled_at && (
                    <div className="flex items-center gap-2">
                      <Clock className="h-3.5 w-3.5" />
                      {new Date(selectedContent.scheduled_at).toLocaleDateString('en-US', {
                        weekday: 'short', month: 'short', day: 'numeric',
                        hour: 'numeric', minute: '2-digit',
                      })}
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  <Button
                    variant="secondary"
                    onClick={() => router.push(`/content?selected=${selectedContent.id}`)}
                  >
                    <ExternalLink className="h-4 w-4" />
                    Edit in Studio
                  </Button>

                  {selectedContent.status === 'scheduled' && (canPublish ? (
                    <>
                      {hasConnectedAccount && (
                        <Button
                          variant="primary"
                          loading={publishingMeta === selectedContent.id}
                          onClick={() => handlePublishNow(selectedContent)}
                        >
                          <Send className="h-4 w-4" />
                          Publish now
                        </Button>
                      )}
                      <Button
                        variant={hasConnectedAccount ? 'secondary' : 'primary'}
                        loading={publishing === selectedContent.id}
                        onClick={() => handleMarkPublished(selectedContent)}
                      >
                        <CheckCircle className="h-4 w-4" />
                        Mark as published
                      </Button>
                    </>
                  ) : (
                    <div className="relative">
                      <Button variant="primary" disabled className="w-full opacity-50">
                        <CheckCircle className="h-4 w-4" />
                        Mark as published
                      </Button>
                      <div className="absolute inset-0 cursor-pointer">
                        <UpgradeOverlay
                          title="Publishing requires a paid plan"
                          description="Upgrade to Starter or Pro to mark posts as published."
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
