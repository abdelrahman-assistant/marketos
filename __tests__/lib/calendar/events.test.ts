import { describe, it, expect } from 'vitest'
import { normalizeEvent, SOURCE_TABLE } from '@/lib/calendar/events'
import { EVENT_TYPE_CONFIG, CALENDAR_EVENT_TYPES } from '@/lib/calendar/types'
import type { CalendarEventType } from '@/lib/calendar/types'

describe('Event Normalization', () => {
  it('normalizes a task deadline event', () => {
    const event = normalizeEvent({
      type: 'task',
      id: 'evt-1',
      sourceId: 'task-1',
      title: 'Landing page copy',
      date: '2026-09-01T10:00:00Z',
      description: null,
      assignee: { id: 'u1', name: 'Ada', avatar: '/a.png' },
    })
    expect(event.type).toBe('task')
    expect(event.startDate).toBe('2026-09-01T10:00:00Z')
    expect(event.sourceTable).toBe('tasks')
    expect(event.color).toBe(EVENT_TYPE_CONFIG.task.color)
    expect(event.assignee?.name).toBe('Ada')
  })

  it('normalizes a content planned date event with status', () => {
    const event = normalizeEvent({
      type: 'content',
      id: 'evt-2',
      sourceId: 'content-1',
      title: 'Ramadan Campaign Announcement',
      date: '2026-08-12T00:00:00Z',
      assignee: { id: 'u2', name: 'Sara', avatar: null },
      status: 'approved',
    })
    expect(event.type).toBe('content')
    expect(event.startDate).toBe('2026-08-12T00:00:00Z')
    expect(event.sourceTable).toBe('content')
    expect(event.status).toBe('approved')
  })

  it('normalizes a holiday event', () => {
    const event = normalizeEvent({
      type: 'holiday',
      id: 'eg-new-year-2026',
      sourceId: null,
      title: "New Year's Day",
      date: '2026-01-01',
      allDay: true,
    })
    expect(event.type).toBe('holiday')
    expect(event.sourceTable).toBeNull()
    expect(event.assignee).toBeNull()
    expect(event.allDay).toBe(true)
  })

  it('normalizes a meeting with end date', () => {
    const event = normalizeEvent({
      type: 'meeting',
      id: 'meet-1',
      sourceId: 'meet-1',
      title: 'Team Sync',
      date: '2026-09-10T09:00:00Z',
      endDate: '2026-09-10T10:00:00Z',
      description: 'Weekly sync',
    })
    expect(event.endDate).toBe('2026-09-10T10:00:00Z')
    expect(event.description).toBe('Weekly sync')
    expect(event.sourceTable).toBe('calendar_events')
  })

  it('config has an entry for every supported type', () => {
    for (const t of CALENDAR_EVENT_TYPES) {
      expect(EVENT_TYPE_CONFIG[t]).toBeDefined()
      expect(EVENT_TYPE_CONFIG[t].color).toBeDefined()
      expect(EVENT_TYPE_CONFIG[t].icon).toBeDefined()
      expect(EVENT_TYPE_CONFIG[t].label).toBeDefined()
    }
  })

  it('maps every type to its source table', () => {
    expect(SOURCE_TABLE.task).toBe('tasks')
    expect(SOURCE_TABLE.content).toBe('content')
    expect(SOURCE_TABLE.campaign).toBe('campaigns')
    expect(SOURCE_TABLE.planning).toBe('planning_items')
    expect(SOURCE_TABLE.meeting).toBe('calendar_events')
    expect(SOURCE_TABLE.custom).toBe('calendar_events')
    expect(SOURCE_TABLE.holiday).toBeNull()
  })

  it('normalizes all 8 types uniformly', () => {
    const types: CalendarEventType[] = [
      'task', 'content', 'campaign', 'strategy', 'planning', 'meeting', 'custom', 'holiday',
    ]
    for (const type of types) {
      const event = normalizeEvent({
        type,
        id: `${type}-1`,
        sourceId: type === 'holiday' ? null : `${type}-1`,
        title: `${type} event`,
        date: '2026-08-15T10:00:00Z',
      })
      expect(event.id).toBe(`${type}-1`)
      expect(event.type).toBe(type)
      expect(event.startDate).toBe('2026-08-15T10:00:00Z')
      expect(event.color).toBeDefined()
      expect(event.sourceTable).toBe(SOURCE_TABLE[type])
    }
  })
})
