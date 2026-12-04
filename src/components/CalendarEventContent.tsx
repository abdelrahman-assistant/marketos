'use client'

import { CheckCircle2, Clock, Pencil } from 'lucide-react'
import { EVENT_TYPE_CONFIG } from '@/lib/calendar/types'
import type { CalendarEvent } from '@/lib/calendar/types'
import { formatTime } from '@/lib/calendar-utils'
import { PlatformTile } from './platform-icons'
import { useI18n } from '@/components/I18nProvider'

/** Legacy row shape used by the public share page. */
export interface LegacyCalendarContent {
  id: string
  title: string | null
  caption: string | null
  planned_at?: string | null
  scheduled_at?: string | null
  status?: string
  platform?: string | null
  platforms?: string[]
}

interface CalendarEventContentProps {
  /** Normalized event (Marketing Calendar). */
  event?: CalendarEvent
  /** Legacy content row (public share page). */
  content?: LegacyCalendarContent | null
  viewType: string
}

function formatTimeRange(startIso: string, endIso: string | null, allDay: boolean): string {
  if (allDay) return 'All day'
  const startTime = formatTime(startIso)
  if (!endIso) return startTime
  const endTime = formatTime(endIso)
  return `${startTime} – ${endTime}`
}

/**
 * Where a post stands, shown on the card so a marketer can tell at a glance what
 * already went out, what is queued, and what is still a draft. Null for events
 * that have no workflow (meetings, holidays, campaigns).
 */
function postState(status: string | undefined): 'published' | 'scheduled' | 'draft' | null {
  if (!status) return null
  if (status === 'published') return 'published'
  if (status === 'scheduled') return 'scheduled'
  if (status === 'ready' || status === 'approved') return 'scheduled'
  if (status === 'draft' || status === 'in_review' || status === 'changes_requested' || status === 'failed') return 'draft'
  return null
}

const STATE_COLOR: Record<'published' | 'scheduled' | 'draft', string> = {
  published: '#16a34a',
  scheduled: '#2563eb',
  draft: '#94a3b8',
}

export function CalendarEventContent({ event, content, viewType }: CalendarEventContentProps) {
  const { t, lang } = useI18n()
  // FullCalendar renders event content in its own LTR container, so pick the accent
  // side from the page language instead of inline-start (which would always be left).
  const accent = (width: string, color: string) => (lang === 'ar' ? { borderRight: `${width} solid ${color}` } : { borderLeft: `${width} solid ${color}` })
  const evt = event ?? (content ? legacyToEvent(content) : undefined)
  if (!evt) return null

  const config = EVENT_TYPE_CONFIG[evt.type] || EVENT_TYPE_CONFIG.custom
  const Icon = config.icon
  const platforms = evt.type === 'content' && evt.platforms?.length ? evt.platforms : null
  const isHoliday = evt.type === 'holiday'
  const isTimeGrid = viewType === 'timeGridWeek' || viewType === 'timeGridDay'
  const state = evt.type === 'content' ? postState(evt.status) : null
  const stateLabel = state === 'published' ? t('Published') : state === 'scheduled' ? t('Scheduled') : state === 'draft' ? t('Draft') : ''
  const StateIcon = state === 'published' ? CheckCircle2 : state === 'scheduled' ? Clock : Pencil

  // Week & Day view: compact two-line card. One-hour blocks are short, so the
  // type label and the time share one small line and never push the title out.
  if (isTimeGrid) {
    const timeRangeStr = formatTimeRange(evt.startDate, evt.endDate, evt.allDay)

    return (
      <div
        className="fc-custom-event-card flex h-full min-w-0 flex-col justify-start gap-0.5 overflow-hidden rounded-[8px] px-1.5 py-1 transition-all select-none group"
        style={{
          backgroundColor: isHoliday
            ? 'color-mix(in srgb, #f59e0b 16%, var(--color-surface, #ffffff))'
            : `color-mix(in srgb, ${evt.color} 15%, var(--color-surface, #ffffff))`,
          border: `1px solid color-mix(in srgb, ${evt.color} 30%, transparent)`,
          ...accent('3.5px', evt.color),
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        <div className="flex min-w-0 items-center gap-1">
          {platforms && (
            <span className="flex shrink-0 items-center gap-0.5">
              {platforms.slice(0, 3).map((p) => (
                <PlatformTile key={p} platform={p} className="h-3.5 w-3.5 rounded-[3px]" />
              ))}
            </span>
          )}
          {!platforms && <Icon className="h-3 w-3 shrink-0" style={{ color: evt.color }} aria-hidden />}
          <span className="fc-event-title min-w-0 flex-1 truncate text-[11px] font-semibold leading-tight text-[var(--color-text-primary)]">
            {evt.title}
          </span>
          {state && (
            <span
              className="flex shrink-0 items-center"
              style={{ color: STATE_COLOR[state] }}
              title={stateLabel}
              aria-label={stateLabel}
              data-qa={`cal-state-${state}`}
            >
              <StateIcon className="h-3 w-3" />
            </span>
          )}
        </div>
        <span className="flex min-w-0 items-center gap-1 text-[10px] font-medium leading-none text-[var(--color-text-muted)]">
          <span className="shrink-0 tabular-nums">{timeRangeStr}</span>
          {state && <span className="truncate">· {stateLabel}</span>}
        </span>
      </div>
    )
  }

  // Month view: one clean pill per event.
  return (
    <div
      className={`fc-custom-event-card group flex min-w-0 flex-1 items-center gap-1.5 rounded-md px-1.5 py-1 text-xs font-medium transition-all select-none ${
        isHoliday ? 'fc-holiday-card' : ''
      }`}
      style={{
        backgroundColor: isHoliday
          ? 'color-mix(in srgb, #f59e0b 26%, var(--color-surface, #ffffff))'
          : `color-mix(in srgb, ${evt.color} 26%, var(--color-surface, #ffffff))`,
        border: `1px solid color-mix(in srgb, ${evt.color} 40%, transparent)`,
        ...accent('4px', evt.color),
        boxShadow: 'var(--shadow-sm)',
      }}
    >
      {platforms ? (
        <span className="flex shrink-0 items-center gap-0.5">
          {platforms.slice(0, 1).map((p) => (
            <PlatformTile key={p} platform={p} className="h-4 w-4 rounded-[3px]" />
          ))}
        </span>
      ) : (
        <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: evt.color }} aria-hidden />
      )}

      <span className="fc-event-title min-w-0 flex-1 truncate text-start text-[11px] font-semibold leading-tight text-[var(--color-text-primary)]">
        {evt.title}
      </span>

      {state && (
        <span
          className="flex shrink-0 items-center"
          style={{ color: STATE_COLOR[state] }}
          title={stateLabel}
          aria-label={stateLabel}
          data-qa={`cal-state-${state}`}
        >
          <StateIcon className="h-3.5 w-3.5" />
        </span>
      )}
    </div>
  )
}

function legacyToEvent(content: LegacyCalendarContent): CalendarEvent {
  const platforms = content.platforms?.length
    ? content.platforms
    : content.platform
      ? [content.platform]
      : undefined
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
    platforms,
  }
}
