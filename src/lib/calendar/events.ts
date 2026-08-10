import type { CalendarAssignee, CalendarEvent, CalendarEventType } from './types'
import { EVENT_TYPE_CONFIG } from './types'

/** Maps an event type to its source table for navigation. Holidays have none. */
export const SOURCE_TABLE: Record<CalendarEventType, string | null> = {
  task: 'tasks',
  content: 'content',
  campaign: 'campaigns',
  strategy: 'strategy_documents',
  planning: 'planning_items',
  meeting: 'calendar_events',
  custom: 'calendar_events',
  holiday: null,
}

/** Raw shape produced by the calendar aggregation queries. */
export interface EventSourceInput {
  type: CalendarEventType
  id: string
  sourceId: string | null
  title: string
  date: string
  endDate?: string | null
  allDay?: boolean
  description?: string | null
  assignee?: CalendarAssignee | null
  /** Content workflow status (content events only). */
  status?: string
  /** Social platforms (content events only). */
  platforms?: string[]
}

/** Normalizes any source row into the unified, serializable CalendarEvent. */
export function normalizeEvent(source: EventSourceInput): CalendarEvent {
  return {
    id: source.id,
    type: source.type,
    title: source.title,
    startDate: source.date,
    endDate: source.endDate ?? null,
    allDay: source.allDay ?? false,
    color: EVENT_TYPE_CONFIG[source.type].color,
    sourceId: source.sourceId,
    sourceTable: SOURCE_TABLE[source.type],
    assignee: source.assignee ?? null,
    description: source.description ?? null,
    ...(source.status ? { status: source.status } : {}),
    ...(source.platforms?.length ? { platforms: source.platforms } : {}),
  }
}
