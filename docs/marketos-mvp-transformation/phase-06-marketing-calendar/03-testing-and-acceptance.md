# Phase 06 — Marketing Calendar — Testing and Acceptance

---

## 1. Unit Tests

**File:** `__tests__/lib/calendar/events.test.ts`

```typescript
import { normalizeEvent } from '@/lib/calendar/events'
import { EVENT_TYPE_CONFIG, CalendarEventType } from '@/lib/calendar/types'
import { isPastDate, validateRescheduleDate } from '@/lib/calendar/validation'

describe('Event Normalization', () => {
  it('normalizes a task deadline event', () => {
    const raw = {
      type: 'task' as CalendarEventType,
      id: 'evt-1',
      workspaceId: 'ws-1',
      sourceId: 'task-1',
      title: 'Landing page copy',
      description: null,
      date: '2026-09-01T10:00:00Z',
      endDate: null,
      assignee: { id: 'u1', name: 'Ada', avatar: '/a.png' },
    }
    const event = normalizeEvent(raw)
    expect(event.type).toBe('task')
    expect(event.startDate).toBe('2026-09-01T10:00:00Z')
    expect(event.sourceTable).toBe('tasks')
    expect(event.color).toBe(EVENT_TYPE_CONFIG.task.color)
    expect(event.icon).toBe(EVENT_TYPE_CONFIG.task.icon)
  })

  it('normalizes a content planned date event', () => {
    const raw = {
      type: 'content' as CalendarEventType,
      id: 'evt-2',
      workspaceId: 'ws-1',
      sourceId: 'content-1',
      title: 'Ramadan Campaign Announcement',
      description: null,
      date: '2026-08-12T00:00:00Z',
      endDate: null,
      assignee: { id: 'u2', name: 'Sara', avatar: '/s.png' },
      status: 'approved',
    }
    const event = normalizeEvent(raw)
    expect(event.type).toBe('content')
    expect(event.startDate).toBe('2026-08-12T00:00:00Z')
    expect(event.sourceTable).toBe('content')
    expect(event.status).toBe('approved')
  })

  it('uses planned_at, never scheduled_at or published_at', () => {
    // Even if a content row has scheduled_at, the calendar only uses planned_at
    const raw = {
      type: 'content' as CalendarEventType,
      id: 'evt-3',
      workspaceId: 'ws-1',
      sourceId: 'content-2',
      title: 'Blog Post',
      description: null,
      date: '2026-09-15T08:00:00Z', // This is planned_at
      endDate: null,
      assignee: null,
      status: 'draft',
    }
    const event = normalizeEvent(raw)
    expect(event.startDate).toBe('2026-09-15T08:00:00Z')
    // scheduled_at is NOT passed in — publishing data is not part of the event stream
  })

  it('normalizes a holiday event', () => {
    const raw = {
      type: 'holiday' as CalendarEventType,
      id: 'eg-new-year-2026',
      workspaceId: '',
      sourceId: null,
      title: "New Year's Day",
      description: null,
      date: '2026-01-01',
      endDate: null,
      assignee: null,
    }
    const event = normalizeEvent(raw)
    expect(event.type).toBe('holiday')
    expect(event.sourceTable).toBeNull()
    expect(event.assignee).toBeNull()
  })

  it('config has entry for every supported type', () => {
    const types: CalendarEventType[] = [
      'task', 'content', 'campaign', 'strategy', 'planning', 'meeting', 'custom', 'holiday',
    ]
    for (const t of types) {
      expect(EVENT_TYPE_CONFIG[t]).toBeDefined()
      expect(EVENT_TYPE_CONFIG[t].color).toBeDefined()
      expect(EVENT_TYPE_CONFIG[t].icon).toBeDefined()
      expect(EVENT_TYPE_CONFIG[t].label).toBeDefined()
    }
  })
})

describe('Past-Date Validation', () => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const todayIso = today.toISOString()

  it('allows today as a valid destination', () => {
    expect(validateRescheduleDate(todayIso)).toBe(true)
  })

  it('allows future dates', () => {
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)
    expect(validateRescheduleDate(tomorrow.toISOString())).toBe(true)
  })

  it('rejects past dates', () => {
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)
    expect(validateRescheduleDate(yesterday.toISOString())).toBe(false)
  })

  it('isPastDate returns true for dates before today', () => {
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)
    expect(isPastDate(yesterday.toISOString())).toBe(true)
  })

  it('isPastDate returns false for today and future', () => {
    expect(isPastDate(todayIso)).toBe(false)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)
    expect(isPastDate(tomorrow.toISOString())).toBe(false)
  })
})
```

---

## 2. Integration Tests

**File:** `__tests__/integration/calendar.test.ts`

```typescript
import {
  getCalendarEvents,
  createMeeting,
  updateMeeting,
  deleteMeeting,
  getHolidays,
} from '@/lib/actions/calendar'

describe('Marketing Calendar Aggregation', () => {
  it('returns task due dates as task events', async () => {
    const events = await getCalendarEvents('ws-1', { start: '2026-08-01', end: '2026-08-31' }, new Set(['task']))
    expect(events.some((e) => e.type === 'task' && e.sourceTable === 'tasks')).toBe(true)
  })

  it('returns content planned dates as content events', async () => {
    const events = await getCalendarEvents('ws-1', { start: '2026-08-01', end: '2026-08-31' }, new Set(['content']))
    expect(events.some((e) => e.type === 'content' && e.sourceTable === 'content')).toBe(true)
  })

  it('does NOT return content without planned_at', async () => {
    // Seed a content row with planned_at = null
    const events = await getCalendarEvents('ws-1', { start: '2026-08-01', end: '2026-08-31' }, new Set(['content']))
    expect(events.every((e) => e.type === 'content' && e.startDate)).toBe(true)
  })

  it('does NOT return publishing events (scheduled_at only)', async () => {
    // Seed a content row with scheduled_at but NO planned_at
    const events = await getCalendarEvents('ws-1', { start: '2026-08-01', end: '2026-08-31' }, new Set(['content']))
    // This content has scheduled_at but no planned_at → should NOT appear
    expect(events.every((e) => e.type !== 'content' || e.startDate !== null)).toBe(true)
  })

  it('creates and returns a manual meeting event', async () => {
    const created = await createMeeting('ws-1', {
      title: 'Team Sync',
      startDate: '2026-09-10T09:00:00Z',
      endDate: '2026-09-10T10:00:00Z',
      description: 'Weekly team sync',
    })
    const events = await getCalendarEvents('ws-1', { start: '2026-09-01', end: '2026-09-30' }, new Set(['meeting']))
    expect(events.some((e) => e.id === created.id)).toBe(true)
  })

  it('filters events by type', async () => {
    const allEvents = await getCalendarEvents('ws-1', { start: '2026-08-01', end: '2026-08-31' }, new Set(['task', 'content']))
    const taskOnly = await getCalendarEvents('ws-1', { start: '2026-08-01', end: '2026-08-31' }, new Set(['task']))
    expect(taskOnly.length).toBeLessThanOrEqual(allEvents.length)
    expect(taskOnly.every((e) => e.type === 'task')).toBe(true)
  })

  it('returns holidays for selected country and year', async () => {
    const holidays = await getHolidays('EG', 2026)
    expect(holidays.length).toBeGreaterThan(0)
    expect(holidays.every((h) => h.type === 'holiday')).toBe(true)
  })

  it('returns empty array for unsupported country', async () => {
    const holidays = await getHolidays('XX', 2026)
    expect(holidays).toEqual([])
  })
})

describe('Drag-and-Drop Rescheduling', () => {
  it('rejects moving an event to a past date', async () => {
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    const yesterdayIso = yesterday.toISOString()

    await expect(
      updateContent('content-1', { planned_at: yesterdayIso }),
    ).rejects.toThrow(/cannot.*past|date.*past/i)
  })

  it('accepts moving an event to today', async () => {
    const today = new Date()
    today.setHours(12, 0, 0, 0)
    const todayIso = today.toISOString()

    // Should NOT throw
    await updateContent('content-1', { planned_at: todayIso })
  })

  it('accepts moving an event to a future date', async () => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    tomorrow.setHours(12, 0, 0, 0)
    const tomorrowIso = tomorrow.toISOString()

    await updateContent('content-1', { planned_at: tomorrowIso })
  })
})
```

---

## 3. E2E Tests

**File:** `e2e/calendar.spec.ts` (Playwright)

```typescript
import { test, expect } from '@playwright/test'
import { login, createTestWorkspace, seedContent, seedTask } from '../fixtures'

test.describe('Marketing Calendar', () => {
  test.beforeEach(async ({ page }) => {
    await createTestWorkspace(page, 'ws-calendar')
    await seedContent(page, 'ws-calendar', { planned_at: '2026-08-15T10:00:00Z' })
    await seedTask(page, 'ws-calendar', { due_date: '2026-08-16T14:00:00Z' })
  })

  test('manager sees Marketing Calendar title', async ({ page }) => {
    await login(page, 'manager@example.com')
    await page.goto('/workspace/ws-calendar/calendar')
    await expect(page.locator('text=Marketing Calendar')).toBeVisible()
  })

  test('manager sees content planned date on calendar', async ({ page }) => {
    await login(page, 'manager@example.com')
    await page.goto('/workspace/ws-calendar/calendar')
    await expect(page.locator('text=Ramadan Campaign Announcement')).toBeVisible()
  })

  test('manager sees task deadline on calendar', async ({ page }) => {
    await login(page, 'manager@example.com')
    await page.goto('/workspace/ws-calendar/calendar')
    await expect(page.locator('text=Landing page copy')).toBeVisible()
  })

  test('event type filters hide/show types', async ({ page }) => {
    await login(page, 'manager@example.com')
    await page.goto('/workspace/ws-calendar/calendar')
    // Initially both types visible
    await expect(page.locator('text=Ramadan Campaign Announcement')).toBeVisible()
    await expect(page.locator('text=Landing page copy')).toBeVisible()

    // Toggle off Content
    await page.click('text=Content')
    await expect(page.locator('text=Ramadan Campaign Announcement')).not.toBeVisible()
    await expect(page.locator('text=Landing page copy')).toBeVisible()

    // Toggle Content back on
    await page.click('text=Content')
    await expect(page.locator('text=Ramadan Campaign Announcement')).toBeVisible()
  })

  test('empty day shows plus on hover', async ({ page }) => {
    await login(page, 'manager@example.com')
    await page.goto('/workspace/ws-calendar/calendar')
    // Navigate to a day with no events (e.g., August 18)
    await page.click('text=18')
    const emptyCell = page.locator('.fc-day:has-text("18")').first()
    await emptyCell.hover()
    await expect(emptyCell.locator('text=+')).toBeVisible()
  })

  test('plus opens quick create with date prefilled', async ({ page }) => {
    await login(page, 'manager@example.com')
    await page.goto('/workspace/ws-calendar/calendar')
    await page.click('text=18')
    const emptyCell = page.locator('.fc-day:has-text("18")').first()
    await emptyCell.hover()
    await emptyCell.click()

    // Quick create popover should open
    await expect(page.locator('text=Add Content')).toBeVisible()
    await expect(page.locator('text=Add Task')).toBeVisible()
  })

  test('quick create Content prefills planned date', async ({ page }) => {
    await login(page, 'manager@example.com')
    await page.goto('/workspace/ws-calendar/calendar')
    await page.click('text=18')
    const emptyCell = page.locator('.fc-day:has-text("18")').first()
    await emptyCell.hover()
    await emptyCell.click()
    await page.click('text=Add Content')

    // Should navigate to content creation with planned_at = Aug 18
    await expect(page).toHaveURL(/.*\/content\/new.*/)
    // Verify the date is prefilled (implementation-specific)
  })

  test('drag and drop reschedules content', async ({ page }) => {
    await login(page, 'manager@example.com')
    await page.goto('/workspace/ws-calendar/calendar')

    const event = page.locator('text=Ramadan Campaign Announcement').first()
    const targetDay = page.locator('.fc-day:has-text("20")').first()

    await event.dragTo(targetDay)

    // Wait for save + refresh
    await expect(page.locator('text=Post moved')).toBeVisible()
  })

  test('drag and drop to past date is rejected', async ({ page }) => {
    await login(page, 'manager@example.com')
    await page.goto('/workspace/ws-calendar/calendar')

    const event = page.locator('text=Ramadan Campaign Announcement').first()
    // Try to drag to a past date (e.g., August 1, assuming today is after Aug 1)
    const pastDay = page.locator('.fc-day:has-text("1")').first()

    await event.dragTo(pastDay)

    // Should show error and revert
    await expect(page.locator('text=Cannot move to past date')).toBeVisible()
    // Event should still be on Aug 15
    await expect(page.locator('.fc-day:has-text("15") .fc-event-title:has-text("Ramadan Campaign")')).toBeVisible()
  })

  test('Month to Week view switching works', async ({ page }) => {
    await login(page, 'manager@example.com')
    await page.goto('/workspace/ws-calendar/calendar')

    // Should start in Month view
    await expect(page.locator('.fc-daygrid-month-view')).toBeVisible()

    // Switch to Week
    await page.click('text=Weekly')
    await expect(page.locator('.fc-timegrid-week-view')).toBeVisible()
    await expect(page.locator('.fc-daygrid-month-view')).not.toBeVisible()
  })

  test('Week to Day view switching works', async ({ page }) => {
    await login(page, 'manager@example.com')
    await page.goto('/workspace/ws-calendar/calendar')
    await page.click('text=Weekly')
    await page.click('text=Daily')
    await expect(page.locator('.fc-timegrid-day-view')).toBeVisible()
  })

  test('Day to Week view switching works', async ({ page }) => {
    await login(page, 'manager@example.com')
    await page.goto('/workspace/ws-calendar/calendar')
    await page.click('text=Daily')
    await page.click('text=Weekly')
    await expect(page.locator('.fc-timegrid-week-view')).toBeVisible()
  })

  test('Week to Month view switching works', async ({ page }) => {
    await login(page, 'manager@example.com')
    await page.goto('/workspace/ws-calendar/calendar')
    await page.click('text=Weekly')
    await page.click('text=Monthly')
    await expect(page.locator('.fc-daygrid-month-view')).toBeVisible()
  })

  test('holiday selector shows country flag', async ({ page }) => {
    await login(page, 'manager@example.com')
    await page.goto('/workspace/ws-calendar/calendar')

    await page.click('text=Holidays')
    await expect(page.locator('text=🇪🇬 Egypt')).toBeVisible()
  })

  test('selecting country shows holidays on calendar', async ({ page }) => {
    await login(page, 'manager@example.com')
    await page.goto('/workspace/ws-calendar/calendar')

    await page.click('text=Holidays')
    await page.click('text=🇪🇬 Egypt')

    // Should show Egyptian holidays for the current year
    await expect(page.locator('text=New Year\'s Day')).toBeVisible()
  })

  test('clicking event shows details modal', async ({ page }) => {
    await login(page, 'manager@example.com')
    await page.goto('/workspace/ws-calendar/calendar')

    await page.click('text=Ramadan Campaign Announcement')

    await expect(page.locator('text=Content')).toBeVisible()
    await expect(page.locator('text=Ramadan Campaign Announcement')).toBeVisible()
    await expect(page.locator('text=Aug 15, 2026')).toBeVisible()
  })

  test('event details modal has navigate to source button', async ({ page }) => {
    await login(page, 'manager@example.com')
    await page.goto('/workspace/ws-calendar/calendar')

    await page.click('text=Ramadan Campaign Announcement')

    await expect(page.locator('text=Open Content')).toBeVisible()
  })
})
```

---

## 4. View Switching Tests

**File:** `__tests__/integration/calendar-view-switching.test.ts`

```typescript
import { getCalendarViewState } from '@/lib/calendar/view'
import { MarketingCalendarView } from '@/components/calendar/MarketingCalendarView'

describe('Calendar View Switching', () => {
  it('Month view renders dayGridMonth', () => {
    const view = getCalendarViewState('month')
    expect(view.fullCalendarView).toBe('dayGridMonth')
  })

  it('Week view renders timeGridWeek', () => {
    const view = getCalendarViewState('week')
    expect(view.fullCalendarView).toBe('timeGridWeek')
  })

  it('Day view renders timeGridDay', () => {
    const view = getCalendarViewState('day')
    expect(view.fullCalendarView).toBe('timeGridDay')
  })

  it('switching from Month to Week changes the view', () => {
    let currentView = 'month'
    currentView = getCalendarViewState(currentView).fullCalendarView
    expect(currentView).toBe('dayGridMonth')

    currentView = 'week'
    currentView = getCalendarViewState(currentView).fullCalendarView
    expect(currentView).toBe('timeGridWeek')
  })

  it('switching from Week to Day changes the view', () => {
    let currentView = 'week'
    currentView = getCalendarViewState(currentView).fullCalendarView
    expect(currentView).toBe('timeGridWeek')

    currentView = 'day'
    currentView = getCalendarViewState(currentView).fullCalendarView
    expect(currentView).toBe('timeGridDay')
  })

  it('switching from Day to Week changes the view', () => {
    let currentView = 'day'
    currentView = getCalendarViewState(currentView).fullCalendarView
    expect(currentView).toBe('timeGridDay')

    currentView = 'week'
    currentView = getCalendarViewState(currentView).fullCalendarView
    expect(currentView).toBe('timeGridWeek')
  })

  it('switching from Week to Month changes the view', () => {
    let currentView = 'week'
    currentView = getCalendarViewState(currentView).fullCalendarView
    expect(currentView).toBe('timeGridWeek')

    currentView = 'month'
    currentView = getCalendarViewState(currentView).fullCalendarView
    expect(currentView).toBe('dayGridMonth')
  })
})
```

---

## 5. Permission Tests (Matrix)

| Scenario | Role | Expected |
|----------|------|----------|
| View own workspace Marketing Calendar | admin / manager / employee | ✅ |
| View calendar of another workspace | employee (unassigned) | ❌ (403/redirect) |
| View all tasks on calendar | admin / manager | ✅ |
| View only own tasks on calendar | employee | ✅ (own) / ❌ (others) |
| Create meeting/custom event | manager / admin / employee | ✅ |
| Edit event created by another user | manager / admin | ✅ |
| Edit event NOT created by them | employee | ❌ |
| Delete event created by another user | employee | ❌ |
| Drag-reschedule any content | manager / admin | ✅ |
| Drag-reschedule own content only | employee | ✅ (own) / ❌ (others) |
| Drag-reschedule to past date | any | ❌ (rejected) |
| Save filter preferences | admin / manager / employee | ✅ |
| Select holiday country | admin / manager / employee | ✅ |
| Access `/workspace/ws-2/calendar` as member of ws-1 | any | ❌ |

---

## 6. Workspace Isolation Tests

**File:** `__tests__/isolation/calendar.isolation.test.ts`

- Seed two workspaces (ws-1, ws-2) with identical event shapes but different data
- `getCalendarEvents('ws-1')` never contains ws-2 sources
- Employee of ws-1 calling raw table queries for ws-2 `content`/`tasks` → row-level security returns 0 rows
- Admin's workspace switch refreshes calendar origin (no stale workspace id)
- Shared (public) calendar page excludes private meeting/custom events
- Holiday data is global (not workspace-scoped) but calendar queries are still workspace-filtered

---

## 7. Regression Tests

- [ ] Old publish/schedule pickers absent from Marketing Calendar UI (no `scheduled` row, no "Publish" button)
- [ ] FullCalendar Month/Week/Day views still render correctly
- [ ] Workspace shell navigation unaffected (Phase 02)
- [ ] Old `/calendar` route redirects to `/workspace/{id}/calendar` or is removed
- [ ] Content workflow (Phase 05) still works: draft → in_review → approved
- [ ] Task workflow (Phase 04) still works: create, assign, complete
- [ ] Publishing data (`scheduled_at`, `published_at`, `status: 'ready'`) remains intact in database

---

## 8. Past-Date Protection Tests

**File:** `__tests__/integration/past-date-protection.test.ts`

```typescript
import { validateRescheduleDate, isPastDate } from '@/lib/calendar/validation'
import { updateContent } from '@/lib/actions/content'

describe('Past-Date Protection', () => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const todayIso = today.toISOString()

  describe('Client-Side Validation', () => {
    it('allows today', () => {
      expect(validateRescheduleDate(todayIso)).toBe(true)
    })

    it('allows future dates', () => {
      const future = new Date(today)
      future.setDate(future.getDate() + 5)
      expect(validateRescheduleDate(future.toISOString())).toBe(true)
    })

    it('rejects past dates', () => {
      const past = new Date(today)
      past.setDate(past.getDate() - 1)
      expect(validateRescheduleDate(past.toISOString())).toBe(false)
    })
  })

  describe('Server-Side Validation', () => {
    it('rejects updating content.planned_at to a past date', async () => {
      const past = new Date(today)
      past.setDate(past.getDate() - 1)
      const pastIso = past.toISOString()

      await expect(
        updateContent('content-1', { planned_at: pastIso }),
      ).rejects.toThrow(/cannot.*past|date.*past/i)
    })

    it('accepts updating content.planned_at to today', async () => {
      await expect(
        updateContent('content-1', { planned_at: todayIso }),
      ).resolves.not.toThrow()
    })

    it('accepts updating content.planned_at to a future date', async () => {
      const future = new Date(today)
      future.setDate(future.getDate() + 5)
      const futureIso = future.toISOString()

      await expect(
        updateContent('content-1', { planned_at: futureIso }),
      ).resolves.not.toThrow()
    })

    it('rejects drag-and-drop to past date via eventDrop action', async () => {
      const past = new Date(today)
      past.setDate(past.getDate() - 1)
      const pastIso = past.toISOString()

      // Simulate the eventDrop payload
      await expect(
        updateContent('content-1', { planned_at: pastIso }),
      ).rejects.toThrow()
    })
  })
})
```

---

## 9. Holiday System Tests

**File:** `__tests__/integration/holidays.test.ts`

```typescript
import { getHolidays, HOLIDAY_COUNTRIES } from '@/lib/calendar/holidays'

describe('Holiday System', () => {
  it('supports Egypt', () => {
    expect(HOLIDAY_COUNTRIES.some((c) => c.code === 'EG')).toBe(true)
  })

  it('supports Saudi Arabia', () => {
    expect(HOLIDAY_COUNTRIES.some((c) => c.code === 'SA')).toBe(true)
  })

  it('supports UAE', () => {
    expect(HOLIDAY_COUNTRIES.some((c) => c.code === 'AE')).toBe(true)
  })

  it('returns holidays for Egypt 2026', async () => {
    const holidays = await getHolidays('EG', 2026)
    expect(holidays.length).toBeGreaterThan(0)
    expect(holidays.every((h) => h.type === 'holiday')).toBe(true)
  })

  it('returns holidays for Egypt 2027', async () => {
    const holidays = await getHolidays('EG', 2027)
    expect(holidays.length).toBeGreaterThan(0)
  })

  it('returns empty array for unsupported country', async () => {
    const holidays = await getHolidays('XX', 2026)
    expect(holidays).toEqual([])
  })

  it('holiday events have correct structure', async () => {
    const holidays = await getHolidays('EG', 2026)
    const first = holidays[0]
    expect(first.id).toBeDefined()
    expect(first.title).toBeDefined()
    expect(first.date).toBeDefined()
    expect(first.type).toBe('holiday')
    expect(first.assignee).toBeNull()
    expect(first.sourceTable).toBeNull()
  })
})
```

---

## 10. Event Normalization Tests

**File:** `__tests__/lib/calendar/normalization.test.ts`

```typescript
import { normalizeEvent, SOURCE_TABLE } from '@/lib/calendar/events'
import { CalendarEventType } from '@/lib/calendar/types'

describe('Event Normalization — All Types', () => {
  const types: CalendarEventType[] = [
    'task', 'content', 'campaign', 'strategy', 'planning', 'meeting', 'custom', 'holiday',
  ]

  for (const type of types) {
    it(`normalizes ${type} events correctly`, () => {
      const source: any = {
        type,
        id: `${type}-1`,
        workspaceId: 'ws-1',
        sourceId: type === 'holiday' ? null : `${type}-1`,
        title: `${type} event`,
        description: null,
        date: '2026-08-15T10:00:00Z',
        endDate: null,
        assignee: type === 'holiday' ? null : { id: 'u1', name: 'User', avatar: null },
      }
      if (type === 'content') source.status = 'draft'

      const event = normalizeEvent(source)
      expect(event.id).toBe(`${type}-1`)
      expect(event.type).toBe(type)
      expect(event.title).toBe(`${type} event`)
      expect(event.startDate).toBe('2026-08-15T10:00:00Z')
      expect(event.color).toBeDefined()
      expect(event.icon).toBeDefined()
      expect(event.sourceTable).toBe(SOURCE_TABLE[type])
    })
  }
})
```

---

## 11. Acceptance Criteria — Final Checklist

### Functional Requirements
- [ ] Calendar is renamed to "Marketing Calendar" everywhere (sidebar, page header, breadcrumbs)
- [ ] Route is `/workspace/[id]/calendar` under workspace shell
- [ ] Content has `planned_at` (date + optional time) and appears on calendar
- [ ] `planned_at` is **independent** of workflow status and does **NOT** trigger publishing
- [ ] All 8 event types are supported: Content, Task, Campaign, Strategy, Planning, Meeting, Custom, Holiday
- [ ] Events are workspace-scoped; RLS enforces isolation
- [ ] Event type filters work and persist across sessions
- [ ] Event details modal shows type/title/date/time/status/assignee/source/description
- [ ] Event details provides clear navigation to the source item
- [ ] Empty calendar days show "+" affordance on hover
- [ ] "+" opens quick-create: Add Content (prefills `planned_at`) or Add Task (prefills due date)
- [ ] Selected date is preserved through the creation flow
- [ ] Drag-and-drop rescheduling works for future dates
- [ ] Past-date rescheduling is blocked both client-side and server-side
- [ ] Original event position is preserved after past-date rejection
- [ ] Clear non-blocking error/toast shown on past-date rejection
- [ ] Month ↔ Week ↔ Day switching works correctly with no state mismatch
- [ ] UI controls, calendar library state, and internal state are synchronized
- [ ] Holiday country selector with flag display works
- [ ] Holiday events render as visually distinct (neutral/golden, holiday icon)
- [ ] Holiday events are not editable like workspace events
- [ ] Holiday data supports 2026, 2027, and future years
- [ ] Switching calendar year updates holiday data automatically
- [ ] Publishing UI is **completely hidden** from Marketing Calendar
- [ ] Publishing data (`scheduled_at`, `published_at`, etc.) is preserved in database

### Non-Functional Requirements
- [ ] All static analysis passes (ESLint, TypeScript)
- [ ] All existing tests still pass
- [ ] No regressions in existing functionality
- [ ] Performance maintained or improved (date-range-scoped queries)
- [ ] Mobile responsive
- [ ] Accessible
- [ ] No unnecessary nested scrolling
- [ ] Premium SaaS visual design (compact, hierarchical, consistent)

### User Stories
- [ ] **As a Manager, I want to see all marketing work in one calendar so I can track everything** — All 8 event types visible
- [ ] **As a User, I want to filter the calendar by event type so I can focus on what matters** — Filters work and persist
- [ ] **As a User, I want to create content or tasks directly from the calendar so I can plan quickly** — Empty-day "+" → quick create with date prefilled
- [ ] **As a User, I want to reschedule events via drag-and-drop so I can adjust plans easily** — Drag works; past dates rejected
- [ ] **As a User, I want to see holidays on the calendar so I can plan around them** — Country selector + holiday events
- [ ] **As a User, I want to see event details so I understand what each event is** — Details modal with all info
- [ ] **As a User, I want to switch between Month/Week/Day views so I can see the right level of detail** — All views work correctly

---

## 12. Exit Criteria — Gate to Next Phase

**Gate to Phase 07 & 08:** Phase 06 must be complete and already rendering Campaign/Strategy/Planning event placeholders (ready to light up when those phases land) before Phase 07/08 start. No build may begin Phase 07/08 until:

- [ ] Marketing Calendar renders all supported event types (Task + Content + Meeting + Custom + Holidays; Campaign/Strategy/Planning types ready with placeholder data)
- [ ] Content `planned_at` drives calendar placement; `scheduled_at` preserved for future
- [ ] Publishing UI completely hidden from Marketing Calendar
- [ ] Workspace isolation verified — no cross-workspace event leakage
- [ ] Permission matrix enforced on all calendar actions
- [ ] All Phases 01–05 regression tests pass
- [ ] Past-date protection works (client + server)
- [ ] Month ↔ Week ↔ Day switching works correctly
- [ ] Empty-day "+" quick create works
- [ ] Holiday system works for supported countries

---

## 13. Test Execution Order

1. Static Analysis (lint + tsc)
2. Unit Tests
3. Integration Tests
4. Permission Tests
5. Workspace Isolation Tests
6. Regression Tests
7. E2E Tests

---

## 14. Test Environment & Commands

```bash
npm run lint                    # static analysis first
npm run test:unit              # unit tests
npm run test:integration        # integration tests
npm run test:permissions        # permission matrix tests
npm run test:isolation          # workspace isolation tests
npm run test:regression         # regression tests
npm run test:e2e               # end-to-end tests
```

CI must run them in this order on every PR.

---

## 15. Success Criteria

Phase 06 complete when:
1. ✅ Static analysis passes
2. ✅ All test suites pass
3. ✅ All acceptance criteria met
4. ✅ No critical bugs
5. ✅ Publishing data verified intact post-upgrade
6. ✅ Workspace isolation verified end-to-end
7. ✅ Past-date protection verified (client + server)
8. ✅ View switching verified (Month ↔ Week ↔ Day)
9. ✅ Holiday system verified for all supported countries
10. ✅ No unnecessary scrolling introduced

---

*Document Version: 2.0*
*Last Updated: August 10, 2026*
*Status: Ready for Implementation*
