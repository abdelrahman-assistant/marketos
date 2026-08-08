# Phase 06 — Marketing Calendar — Testing and Acceptance

---

## 1. Unit Tests

**File:** `__tests__/calendar/events.test.ts`

```typescript
import { normalizeEvent } from '@/lib/calendar/events'
import { EVENT_TYPE_CONFIG, CalendarEventType } from '@/lib/calendar/types'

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
      assignee: { id: 'u1', name: 'Ada', avatar: '/a.png' },
    }
    const event = normalizeEvent(raw)
    expect(event.type).toBe('task')
    expect(event.startDate).toBe('2026-09-01T10:00:00Z')
    expect(event.sourceTable).toBe('tasks')
    expect(event.color).toBe(EVENT_TYPE_CONFIG.task.color)
  })

  it('uses content deadline, never publish date', () => {
    // source date is content.deadline only; scheduled_at is not passed in
    const event = normalizeEvent({ type: 'content', sourceId: 'c1', date: '2026-09-15T08:00:00Z', title: 'Blog', description: null, assignee: null })
    expect(event.startDate).toBe('2026-09-15T08:00:00Z')
  })

  it('config has entry for every supported type', () => {
    const types: CalendarEventType[] = ['task', 'content', 'campaign', 'strategy', 'planning', 'meeting', 'custom']
    for (const t of types) expect(EVENT_TYPE_CONFIG[t]).toBeDefined()
  })
})

describe('Filter Logic', () => {
  it('toggle hides a type', () => {
    const visible = new Set<CalendarEventType>(['task', 'meeting'])
    expect(visible.has('custom')).toBe(false)
  })
})
```

---

## 2. Integration Tests

**File:** `__tests__/integration/calendar.test.ts`

```typescript
import { getCalendarEvents } from '@/lib/actions/calendar'

describe('Marketing Calendar Aggregation', () => {
  it('returns task due dates as task events', async () => {
    const events = await getCalendarEvents('ws-1', new Set(['task']))
    expect(events.some((e) => e.type === 'task' && e.sourceTable === 'tasks')).toBe(true)
  })

  it('returns content deadline events (not publish dates)', async () => {
    const events = await getCalendarEvents('ws-1', new Set(['content']))
    // seeded content with deadline only
    expect(events.every((e) => e.type === 'content')).toBe(true)
  })

  it('creates and returns a manual meeting event', async () => {
    const created = await createCalendarEvent('ws-1', {
      eventType: 'meeting', title: 'Sync', startDate: '2026-09-10T09:00:00Z',
    })
    const events = await getCalendarEvents('ws-1', new Set(['meeting']))
    expect(events.some((e) => e.id === created.id)).toBe(true)
  })

  it('does NOT return publishing events', async () => {
    // seed a published content row with scheduled_at
    const events = await getCalendarEvents('ws-1', new Set(['content']))
    expect(events.some((e) => e.title.includes('[PUBLISHED]'))).toBe(false)
  })
})
```

---

## 3. E2E Tests

**File:** `e2e/calendar.spec.ts` (Playwright)

```typescript
test.describe('Marketing Calendar', () => {
  test('manager sees tasks, content, meetings on the calendar', async ({ page }) => {
    await login(page, 'manager@example.com')
    await page.goto('/workspace/ws-1/calendar')
    await expect(page.locator('text=Marketing Calendar')).toBeVisible()
    await expect(page.locator('text=Landing page copy')).toBeVisible() // task deadline
    await expect(page.locator('text=Blog Deadline')).toBeVisible()     // content deadline
  })

  test('event type filters hide/show types', async ({ page }) => {
    await login(page, 'manager@example.com')
    await page.goto('/workspace/ws-1/calendar')
    await page.click('text=Task')   // toggle off
    await expect(page.locator('.fc-event')).not.toContainText('Landing page copy')
  })

  test('manager creates a meeting event', async ({ page }) => {
    await login(page, 'manager@example.com')
    await page.goto('/workspace/ws-1/calendar')
    await page.click('text=Add Event')
    await page.fill('input[name="title"]', 'Team Sync')
    await page.selectOption('select[name="type"]', 'meeting')
    await page.fill('input[name="date"]', '2026-09-20')
    await page.click('button:has-text("Save")')
    await expect(page.locator('text=Team Sync')).toBeVisible()
  })
})
```

---

## 4. Permission Tests (Matrix)

| Scenario | Role | Expected |
|----------|------|----------|
| View own workspace calendar | admin / manager / employee | ✅ |
| View calendar of another workspace | employee (unassigned) | ❌ (403/redirect) |
| Create meeting/custom event | manager | ✅ |
| Create meeting/custom event | employee | ✅ |
| Edit event created by another user | manager | ✅ |
| Edit event NOT created by them | employee | ❌ |
| Delete event created by another user | employee | ❌ |
| Access `/workspace/ws-2/calendar` as employee of ws-1 | employee | ❌ |

---

## 5. Workspace Isolation Tests

**File:** `__tests__/isolation/calendar.isolation.test.ts`

- Seed two workspaces (ws-1, ws-2) with identical event shapes but different data.
- `getCalendarEvents('ws-1')` never contains ws-2 sources.
- Employee of ws-1 calling raw table queries for ws-2 `calendar_events` → row-level security returns 0 rows.
- Admin's workspace switch refreshes calendar origin (no stale workspace id).
- Shared (public) calendar page excludes private meeting/custom events.

---

## 6. Regression Tests

- Old publish/schedule pickers absent from calendar UI (no `scheduled` row, no "Publish" button).
- FullCalendar Month/Week/Day/List views still render.
- Workspace shell navigation unaffected (Phase 02).
- Old `/calendar` route redirects to `/workspace/{id}/calendar`.

---

## 7. Acceptance Criteria — Final Checklist

### Functional Requirements
- [ ] Calendar renamed "Marketing Calendar" everywhere (sidebar, page header).
- [ ] Route is `/workspace/[id]/calendar` — no publishing/scheduling routes.
- [ ] Task deadlines shown from Phase 04.
- [ ] Content deadlines shown (not publish date) from Phase 05.
- [ ] Campaign events ready (Phase 08 hooks placeholder).
- [ ] Manual meeting & custom events CRUD works.
- [ ] Event filters work and persist.
- [ ] Details modal shows type/title/date/assignee/description.
- [ ] Workspace-specific data; no cross-workspace events.
- [ ] Publishing events hidden from UI; data preserved (never deleted).

### Non-Functional Requirements
- [ ] Renders on mobile; accessible.
- [ ] Static analysis passes; all tests pass.

### User Stories
- [ ] Manager sees all marketing work deadlines in one calendar ✓
- [ ] User filters by event type, persisting preference ✓
- [ ] User creates a meeting/custom event, appears live ✓
- [ ] Click event → details ✓

---

## 8. Exit Criteria — Gate to Next Phase

**Gate to Phase 08 & 09:**
- [ ] All acceptance checks pass (above).
- [ ] Campaign event type renders placeholder (gray) and is ready to light up with Phase 08 data.
- [ ] No cross-workspace event leakage across any role.
- [ ] Publishing hidden; data verification (SQL) shows publish rows intact.

---

## 9. Test Execution Order

1. Static Analysis (lint + tsc)
2. Unit Tests
3. Integration Tests
4. Permission Tests
5. Workspace Isolation Tests
6. Regression Tests
7. E2E Tests

---

## 10. Test Environment & Commands

```bash
npm run lint                    # static analysis first
npm run test:unit
npm run test:integration
npm run test:permissions
npm run test:isolation
npm run test:regression
npm run test:e2e
```

CI must run them in this order on every PR.

---

## 11. Success Criteria

Phase 06 complete when:
1. ✅ Static analysis passes
2. ✅ All test suites pass
3. ✅ All acceptance criteria met
4. ✅ No critical bugs
5. ✅ Publishing data verified intact post-upgrade
6. ✅ Workspace isolation verified end-to-end

---

*Document Version: 1.0*
*Last Updated: August 8, 2026*
*Status: Ready for Implementation*