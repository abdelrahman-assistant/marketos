'use server'

import { revalidatePath } from 'next/cache'
import { requireUser, requireWorkspaceAccess } from '@/lib/actions/auth'
import { getHolidays } from '@/lib/calendar/holidays'
import { assertNotPast } from '@/lib/calendar/validation'
import { normalizeEvent, type EventSourceInput } from '@/lib/calendar/events'
import type { CalendarEvent, CalendarEventType } from '@/lib/calendar/types'

const INDUSTRY_SUGGESTIONS: Record<string, { day: string; hour: number }[]> = {
  technology: [
    { day: 'Tuesday', hour: 9 }, { day: 'Wednesday', hour: 10 }, { day: 'Thursday', hour: 8 },
  ],
  healthcare: [
    { day: 'Monday', hour: 10 }, { day: 'Wednesday', hour: 9 }, { day: 'Friday', hour: 11 },
  ],
  education: [
    { day: 'Tuesday', hour: 9 }, { day: 'Thursday', hour: 10 }, { day: 'Saturday', hour: 11 },
  ],
  ecommerce: [
    { day: 'Wednesday', hour: 12 }, { day: 'Friday', hour: 18 }, { day: 'Saturday', hour: 15 },
  ],
  finance: [
    { day: 'Tuesday', hour: 8 }, { day: 'Wednesday', hour: 9 }, { day: 'Thursday', hour: 10 },
  ],
}

const DEFAULT_SUGGESTIONS = [
  { day: 'Wednesday', hour: 12 },
  { day: 'Thursday', hour: 9 },
  { day: 'Saturday', hour: 10 },
]

export interface TimeSuggestion {
  day: string
  hour: number
  label: string
}

export async function getAiTimeSuggestions(workspaceId: string): Promise<TimeSuggestion[]> {
  const { supabase } = await requireUser()

  const { data: strategy } = await supabase
    .from('strategy')
    .select('industry')
    .eq('workspace_id', workspaceId)
    .maybeSingle()

  const industry = (strategy?.industry || '').toLowerCase()
  const slots = INDUSTRY_SUGGESTIONS[industry] || DEFAULT_SUGGESTIONS

  return slots.map((s) => ({
    day: s.day,
    hour: s.hour,
    label: `${s.day} ${s.hour > 12 ? s.hour - 12 : s.hour}${s.hour >= 12 ? 'PM' : 'AM'}`,
  }))
}

// ---------------------------------------------------------------------------
// Marketing Calendar — unified event aggregation
// ---------------------------------------------------------------------------

export interface CalendarRange {
  start: string
  end: string
}

export interface CalendarEventOptions {
  /** Holiday country code (ISO alpha-2). Holidays are omitted when null. */
  country?: string | null
}

interface ProfileRef {
  id: string
  display_name: string | null
  avatar_url: string | null
}

export async function getCalendarEvents(
  workspaceId: string,
  range: CalendarRange,
  options: CalendarEventOptions = {},
): Promise<CalendarEvent[]> {
  await requireWorkspaceAccess(workspaceId)
  const { supabase } = await requireUser()

  const [contentRes, taskRes, planningRes, eventRes, campaignRes] = await Promise.all([
    supabase
      .from('content')
      .select('id, title, caption, planned_at, status, assigned_to, platforms, platform')
      .eq('workspace_id', workspaceId)
      .is('deleted_at', null)
      .gte('planned_at', range.start)
      .lt('planned_at', range.end),
    supabase
      .from('tasks')
      .select('id, title, description, due_date, assignee_id')
      .eq('workspace_id', workspaceId)
      .is('deleted_at', null)
      .gte('due_date', range.start)
      .lt('due_date', range.end),
    supabase
      .from('planning_items')
      .select('id, topic, notes, planned_date')
      .eq('workspace_id', workspaceId)
      .is('deleted_at', null)
      .gte('planned_date', range.start)
      .lt('planned_date', range.end),
    supabase
      .from('calendar_events')
      .select('id, event_type, title, description, start_date, end_date, all_day, created_by')
      .eq('workspace_id', workspaceId)
      .is('deleted_at', null)
      .gte('start_date', range.start)
      .lt('start_date', range.end),
    supabase
      .from('campaigns')
      .select('id, name, start_date, end_date')
      .eq('workspace_id', workspaceId)
      .is('deleted_at', null)
      .not('start_date', 'is', null)
      .lt('start_date', range.end)
      .or(`end_date.is.null,end_date.gte.${range.start}`),
  ])

  const firstError = [contentRes, taskRes, planningRes, eventRes, campaignRes]
    .map((r) => r.error)
    .find(Boolean)
  if (firstError) throw new Error(firstError.message)

  const contents = contentRes.data || []
  const tasks = taskRes.data || []
  const planningItems = planningRes.data || []
  const events = eventRes.data || []
  const campaigns = campaignRes.data || []

  const profileIds = [
    ...new Set<string>([
      ...contents.map((c) => c.assigned_to).filter(Boolean),
      ...tasks.map((t) => t.assignee_id).filter(Boolean),
      ...events.map((e) => e.created_by).filter(Boolean),
    ]),
  ]

  const profileMap = new Map<string, ProfileRef>()
  if (profileIds.length > 0) {
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, display_name, avatar_url')
      .in('id', profileIds)
    for (const p of profiles || []) profileMap.set(p.id, p)
  }

  const assignee = (id: string | null) => {
    if (!id) return null
    const p = profileMap.get(id)
    if (!p) return null
    return { id: p.id, name: p.display_name || 'Unknown', avatar: p.avatar_url }
  }

  const sources: EventSourceInput[] = [
    ...contents.map((c) => ({
      type: 'content' as const,
      id: c.id,
      sourceId: c.id,
      title: c.title || c.caption || 'Untitled',
      date: c.planned_at,
      status: c.status,
      platforms: c.platforms?.length ? c.platforms : c.platform ? [c.platform] : undefined,
      assignee: assignee(c.assigned_to),
    })),
    ...tasks.map((t) => ({
      type: 'task' as const,
      id: t.id,
      sourceId: t.id,
      title: t.title,
      date: t.due_date,
      description: t.description || null,
      assignee: assignee(t.assignee_id),
    })),
    ...planningItems.map((p) => ({
      type: 'planning' as const,
      id: p.id,
      sourceId: p.id,
      title: p.topic || 'Planned post',
      date: p.planned_date,
      description: p.notes || null,
    })),
    ...events.map((e) => ({
      type: e.event_type as CalendarEventType,
      id: e.id,
      sourceId: e.id,
      title: e.title,
      date: e.start_date,
      endDate: e.end_date,
      allDay: e.all_day,
      description: e.description || null,
      assignee: assignee(e.created_by),
    })),
    ...campaigns.flatMap((c) => {
      const out: EventSourceInput[] = [{
        type: 'campaign' as const,
        id: `campaign-start:${c.id}`,
        sourceId: c.id,
        title: c.name,
        date: c.start_date,
      }]
      if (c.end_date) {
        out.push({
          type: 'campaign' as const,
          id: `campaign-end:${c.id}`,
          sourceId: c.id,
          title: `${c.name} ends`,
          date: c.end_date,
        })
      }
      return out
    }),
  ]

  const holidays: CalendarEvent[] = []
  if (options.country) {
    const startYear = new Date(range.start).getFullYear()
    const endYear = new Date(range.end).getFullYear()
    for (let year = startYear; year <= endYear; year++) {
      holidays.push(...getHolidays(options.country, year))
    }
  }

  const normalized = sources.map(normalizeEvent)
  const merged = [...normalized, ...holidays]
    .filter((e) => e.startDate)
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
  return merged
}

// ---------------------------------------------------------------------------
// Meetings & custom events (calendar_events table)
// ---------------------------------------------------------------------------

export interface CalendarEventInput {
  title: string
  description?: string
  startDate: string
  endDate?: string | null
  allDay?: boolean
}

export type CalendarEventKind = 'meeting' | 'custom'

async function getEventRow(id: string) {
  const { supabase } = await requireUser()
  const { data: row } = await supabase
    .from('calendar_events')
    .select('*')
    .eq('id', id)
    .is('deleted_at', null)
    .single()
  return { supabase, row }
}

function canManageEvent(role: string, createdBy: string | null, userId: string): boolean {
  return role === 'manager' || role === 'admin' || createdBy === userId
}

export async function createCalendarEvent(
  workspaceId: string,
  kind: CalendarEventKind,
  input: CalendarEventInput,
) {
  await requireWorkspaceAccess(workspaceId)
  const { supabase, user } = await requireUser()

  const title = input.title.trim()
  if (!title) throw new Error('Title is required')
  assertNotPast(input.startDate, 'date')

  const { data, error } = await supabase
    .from('calendar_events')
    .insert({
      workspace_id: workspaceId,
      event_type: kind,
      title,
      description: input.description?.trim() ?? '',
      start_date: input.startDate,
      end_date: input.endDate || null,
      all_day: input.allDay ?? false,
      created_by: user.id,
    })
    .select()
    .single()

  if (error || !data) throw new Error(error?.message || 'Failed to create event')
  revalidatePath('/calendar')
  return data
}

export async function updateCalendarEvent(id: string, input: Partial<CalendarEventInput>) {
  const { supabase, row } = await getEventRow(id)
  if (!row) throw new Error('Event not found')

  const { role } = await requireWorkspaceAccess(row.workspace_id)
  const { user } = await requireUser()
  if (!canManageEvent(role, row.created_by, user.id)) throw new Error('Forbidden')

  if (input.title !== undefined && input.title.trim() === '') throw new Error('Title is required')
  if (input.startDate !== undefined) assertNotPast(input.startDate, 'date')

  const updates: Record<string, unknown> = {}
  if (input.title !== undefined) updates.title = input.title.trim()
  if (input.description !== undefined) updates.description = input.description.trim()
  if (input.startDate !== undefined) updates.start_date = input.startDate
  if (input.endDate !== undefined) updates.end_date = input.endDate || null
  if (input.allDay !== undefined) updates.all_day = input.allDay

  const { data, error } = await supabase
    .from('calendar_events')
    .update(updates)
    .eq('id', id)
    .select()
    .single()

  if (error || !data) throw new Error(error?.message || 'Failed to update event')
  revalidatePath('/calendar')
  return data
}

export async function deleteCalendarEvent(id: string) {
  const { supabase, row } = await getEventRow(id)
  if (!row) throw new Error('Event not found')

  const { role } = await requireWorkspaceAccess(row.workspace_id)
  const { user } = await requireUser()
  if (!canManageEvent(role, row.created_by, user.id)) throw new Error('Forbidden')

  const { error } = await supabase
    .from('calendar_events')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id)

  if (error) throw new Error(error.message)
  revalidatePath('/calendar')
}

export async function createMeeting(workspaceId: string, input: CalendarEventInput) {
  return createCalendarEvent(workspaceId, 'meeting', input)
}

export async function createCustomEvent(workspaceId: string, input: CalendarEventInput) {
  return createCalendarEvent(workspaceId, 'custom', input)
}

// ---------------------------------------------------------------------------
// Holidays
// ---------------------------------------------------------------------------

export async function getHolidaysForCountry(country: string, year: number): Promise<CalendarEvent[]> {
  return getHolidays(country, year)
}
