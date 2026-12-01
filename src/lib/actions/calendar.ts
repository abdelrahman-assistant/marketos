'use server'

import { revalidatePath } from 'next/cache'
import { rpc } from '@/lib/api-client'
import { safe, type ActionResult } from '@/lib/action-result'
import type * as H from '@/api/handlers/calendar'
import type { CalendarEvent } from '@/lib/calendar/types'
import type { TimeSuggestion, CalendarRange, CalendarEventOptions, CalendarEventInput, CalendarEventKind } from '@/api/handlers/calendar'
export type { TimeSuggestion, CalendarRange, CalendarEventOptions, ProfileRef, CalendarEventInput, CalendarEventKind } from '@/api/handlers/calendar'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function getAiTimeSuggestions(workspaceId: string): Promise<ActionResult<R<typeof H.getAiTimeSuggestions>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.getAiTimeSuggestions>>('calendar', 'getAiTimeSuggestions', workspaceId)
    return result
  })
}

export async function getCalendarEvents(
  workspaceId: string,
  range: CalendarRange,
  options: CalendarEventOptions = {},
): Promise<ActionResult<R<typeof H.getCalendarEvents>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.getCalendarEvents>>('calendar', 'getCalendarEvents', workspaceId, range, options)
    return result
  })
}

export async function createCalendarEvent(
  workspaceId: string,
  kind: CalendarEventKind,
  input: CalendarEventInput,
): Promise<ActionResult<R<typeof H.createCalendarEvent>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.createCalendarEvent>>('calendar', 'createCalendarEvent', workspaceId, kind, input)
  revalidatePath('/calendar')
    return result
  })
}

export async function updateCalendarEvent(id: string, input: Partial<CalendarEventInput>): Promise<ActionResult<R<typeof H.updateCalendarEvent>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.updateCalendarEvent>>('calendar', 'updateCalendarEvent', id, input)
  revalidatePath('/calendar')
    return result
  })
}

export async function deleteCalendarEvent(id: string): Promise<ActionResult<R<typeof H.deleteCalendarEvent>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.deleteCalendarEvent>>('calendar', 'deleteCalendarEvent', id)
  revalidatePath('/calendar')
    return result
  })
}

export async function createMeeting(workspaceId: string, input: CalendarEventInput): Promise<ActionResult<R<typeof H.createMeeting>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.createMeeting>>('calendar', 'createMeeting', workspaceId, input)
    return result
  })
}

export async function createCustomEvent(workspaceId: string, input: CalendarEventInput): Promise<ActionResult<R<typeof H.createCustomEvent>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.createCustomEvent>>('calendar', 'createCustomEvent', workspaceId, input)
    return result
  })
}

export async function getHolidaysForCountry(country: string, year: number): Promise<ActionResult<R<typeof H.getHolidaysForCountry>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.getHolidaysForCountry>>('calendar', 'getHolidaysForCountry', country, year)
    return result
  })
}

