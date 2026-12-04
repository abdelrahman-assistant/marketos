
import { prisma } from '@/lib/prisma'
import { getHolidaysResolved } from '@/lib/calendar/holidays-server'
import { getUserLang } from '@/lib/i18n/user-lang'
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


import type { ApiCtx } from '../context'
import { requireUserCtx, requireWorkspaceAccessCtx } from '../guards'
import type { MemberPermission } from '@/lib/member-permissions'
import type { Handler } from '../rpc'
export async function getAiTimeSuggestions(ctx: ApiCtx | null, workspaceId: string): Promise<TimeSuggestion[]> {
  await requireWorkspaceAccessCtx(ctx, workspaceId)

  const strategy = await prisma.strategy.findFirst({
    where: { workspaceId },
    select: { industry: true },
  })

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
  /** UI language, so holiday names match what the user is reading right now. */
  lang?: 'ar' | 'en' | null
}

export interface ProfileRef {
  id: string
  display_name: string | null
  avatar_url: string | null
}

export async function getCalendarEvents(ctx: ApiCtx | null, 
  workspaceId: string,
  range: CalendarRange,
  options: CalendarEventOptions = {},
): Promise<CalendarEvent[]> {
  await requireWorkspaceAccessCtx(ctx, workspaceId)
  requireUserCtx(ctx)

  const rangeStart = new Date(range.start)
  const rangeEnd = new Date(range.end)

  const [contents, planningItems, events, campaigns] = await Promise.all([
    prisma.content.findMany({
      // A post belongs on the calendar by whichever date it actually has: the plan date,
      // the scheduled time, or the moment it went out. Matching only plannedAt hid every
      // post that was scheduled through the scheduler or published straight away.
      where: {
        workspaceId,
        deletedAt: null,
        OR: [
          { plannedAt: { gte: rangeStart, lt: rangeEnd } },
          { scheduledAt: { gte: rangeStart, lt: rangeEnd } },
          { publishedAt: { gte: rangeStart, lt: rangeEnd } },
        ],
      },
      select: { id: true, title: true, caption: true, plannedAt: true, scheduledAt: true, publishedAt: true, status: true, assignedTo: true, platforms: true, platform: true },
    }),
    prisma.planningItem.findMany({
      where: { workspaceId, deletedAt: null, plannedDate: { gte: rangeStart, lt: rangeEnd } },
      select: { id: true, topic: true, notes: true, plannedDate: true },
    }),
    prisma.calendarEvent.findMany({
      where: { workspaceId, deletedAt: null, startAt: { gte: rangeStart, lt: rangeEnd } },
      select: { id: true, eventType: true, title: true, description: true, startAt: true, endAt: true, allDay: true, createdById: true },
    }),
    prisma.campaign.findMany({
      where: {
        workspaceId,
        deletedAt: null,
        startDate: { not: null, lt: rangeEnd },
        OR: [{ endDate: null }, { endDate: { gte: rangeStart } }],
      },
      select: { id: true, name: true, startDate: true, endDate: true },
    }),
  ])

  const profileIds = [
    ...new Set<string>([
      ...contents.map((c) => c.assignedTo).filter(Boolean),
      ...events.map((e) => e.createdById).filter(Boolean),
    ] as string[]),
  ]

  const profileMap = new Map<string, ProfileRef>()
  if (profileIds.length > 0) {
    const profiles = await prisma.profile.findMany({
      where: { userId: { in: profileIds } },
      select: { userId: true, displayName: true, avatarUrl: true },
    })
    for (const p of profiles) {
      profileMap.set(p.userId, { id: p.userId, display_name: p.displayName ?? null, avatar_url: p.avatarUrl ?? null })
    }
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
      date: (c.plannedAt ?? c.scheduledAt ?? c.publishedAt)?.toISOString() ?? (null as unknown as string),
      status: c.status,
      platforms: (c.platforms as string[] | undefined)?.length
        ? (c.platforms as string[])
        : c.platform
          ? [c.platform]
          : undefined,
      assignee: assignee(c.assignedTo),
    })),
    ...planningItems.map((p) => ({
      type: 'planning' as const,
      id: p.id,
      sourceId: p.id,
      title: p.topic || 'Planned post',
      date: p.plannedDate ? p.plannedDate.toISOString() : (null as unknown as string),
      description: p.notes || null,
    })),
    ...events.map((e) => ({
      type: e.eventType as CalendarEventType,
      id: e.id,
      sourceId: e.id,
      title: e.title,
      date: e.startAt.toISOString(),
      endDate: e.endAt ? e.endAt.toISOString() : null,
      allDay: e.allDay,
      description: e.description || null,
      assignee: assignee(e.createdById),
    })),
    ...campaigns.flatMap((c) => {
      if (!c.startDate) return []
      const out: EventSourceInput[] = [{
        type: 'campaign' as const,
        id: `campaign-start:${c.id}`,
        sourceId: c.id,
        title: c.name,
        date: c.startDate.toISOString(),
      }]
      if (c.endDate) {
        out.push({
          type: 'campaign' as const,
          id: `campaign-end:${c.id}`,
          sourceId: c.id,
          title: `${c.name} ends`,
          date: c.endDate.toISOString(),
        })
      }
      return out
    }),
  ]

  const holidays: CalendarEvent[] = []
  if (options.country) {
    const startYear = new Date(range.start).getFullYear()
    const endYear = new Date(range.end).getFullYear()
    const hLang = options.lang ?? (ctx?.user?.id ? await getUserLang(ctx.user.id) : 'ar')
    for (let year = startYear; year <= endYear; year++) {
      // The holiday library returns a whole year; keep only the visible range so
      // the filter counts and the mini month describe this period, not the year.
      holidays.push(
        ...getHolidaysResolved(options.country, year, hLang).filter((h) => {
          const at = new Date(h.startDate).getTime()
          return at >= rangeStart.getTime() && at < rangeEnd.getTime()
        }),
      )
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
  const row = await prisma.calendarEvent.findUnique({
    where: { id },
    select: { id: true, workspaceId: true, createdById: true },
  })
  return { row }
}

function canManageEvent(permissions: MemberPermission[], createdBy: string | null, userId: string): boolean {
  return permissions.includes('publish') || createdBy === userId
}

export async function createCalendarEvent(ctx: ApiCtx | null, 
  workspaceId: string,
  kind: CalendarEventKind,
  input: CalendarEventInput,
) {
  await requireWorkspaceAccessCtx(ctx, workspaceId)
  const { user } = requireUserCtx(ctx)

  const title = input.title.trim()
  if (!title) throw new Error('Title is required')
  assertNotPast(input.startDate, 'date')

  const data = await prisma.calendarEvent.create({
    data: {
      workspaceId,
      eventType: kind,
      title,
      description: input.description?.trim() ?? null,
      startAt: new Date(input.startDate),
      endAt: input.endDate ? new Date(input.endDate) : null,
      allDay: input.allDay ?? false,
      createdById: user.id,
    },
  })
  return data
}

export async function updateCalendarEvent(ctx: ApiCtx | null, id: string, input: Partial<CalendarEventInput>) {
  const { row } = await getEventRow(id)
  if (!row) throw new Error('Event not found')

  const { permissions } = await requireWorkspaceAccessCtx(ctx, row.workspaceId)
  const { user } = requireUserCtx(ctx)
  if (!canManageEvent(permissions, row.createdById, user.id)) throw new Error('Forbidden')

  if (input.title !== undefined && input.title.trim() === '') throw new Error('Title is required')
  if (input.startDate !== undefined) assertNotPast(input.startDate, 'date')

  const updates: Record<string, unknown> = {}
  if (input.title !== undefined) updates.title = input.title.trim()
  if (input.description !== undefined) updates.description = input.description?.trim() ?? null
  if (input.startDate !== undefined) updates.startAt = new Date(input.startDate)
  if (input.endDate !== undefined) updates.endAt = input.endDate ? new Date(input.endDate) : null
  if (input.allDay !== undefined) updates.allDay = input.allDay

  const data = await prisma.calendarEvent.update({ where: { id }, data: updates })
  return data
}

export async function deleteCalendarEvent(ctx: ApiCtx | null, id: string) {
  const { row } = await getEventRow(id)
  if (!row) throw new Error('Event not found')

  const { permissions } = await requireWorkspaceAccessCtx(ctx, row.workspaceId)
  const { user } = requireUserCtx(ctx)
  if (!canManageEvent(permissions, row.createdById, user.id)) throw new Error('Forbidden')

  await prisma.calendarEvent.update({
    where: { id },
    data: { deletedAt: new Date() },
  })
}

export async function createMeeting(ctx: ApiCtx | null, workspaceId: string, input: CalendarEventInput) {
  return createCalendarEvent(ctx, workspaceId, 'meeting', input)
}

export async function createCustomEvent(ctx: ApiCtx | null, workspaceId: string, input: CalendarEventInput) {
  return createCalendarEvent(ctx, workspaceId, 'custom', input)
}

// ---------------------------------------------------------------------------
// Holidays
// ---------------------------------------------------------------------------

export async function getHolidaysForCountry(country: string, year: number): Promise<CalendarEvent[]> {
  return getHolidaysResolved(country, year, 'en')
}

export const calendarHandlers: Record<string, Handler> = {
  getAiTimeSuggestions: getAiTimeSuggestions as unknown as Handler,
  getCalendarEvents: getCalendarEvents as unknown as Handler,
  createCalendarEvent: createCalendarEvent as unknown as Handler,
  updateCalendarEvent: updateCalendarEvent as unknown as Handler,
  deleteCalendarEvent: deleteCalendarEvent as unknown as Handler,
  createMeeting: createMeeting as unknown as Handler,
  createCustomEvent: createCustomEvent as unknown as Handler,
  getHolidaysForCountry: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((getHolidaysForCountry) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
}
