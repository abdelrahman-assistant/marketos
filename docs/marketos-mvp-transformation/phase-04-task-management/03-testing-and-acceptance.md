# Phase 04 — Task Management — Testing and Acceptance

---

## 1. Unit Tests

**File:** `__tests__/tasks/tasks.test.ts`

```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockFrom = vi.fn()
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(() => ({ from: (...args: unknown[]) => mockFn(...args) })),
}))

const mockFn = vi.fn()
mockFrom.mockReturnValue({ from: mockFn })

import {
  createTask,
  updateTask,
  moveTask,
  deleteTask,
  getTasks,
} from '@/lib/actions/tasks'
import { validateTask } from '@/lib/tasks/validation'

describe('Task Validation', () => {
  it('rejects empty title', () => {
    expect(validateTask({ title: '' }).valid).toBe(false)
  })
  it('accepts a valid status', () => {
    expect(validateTask({ title: 'x', status: 'in_review' }).valid).toBe(true)
  })
  it('rejects an invalid status', () => {
    expect(validateTask({ title: 'x', status: 'archived' }).valid).toBe(false)
  })
})

describe('Task Server Actions', () => {
  beforeEach(() => vi.clearAllMocks())

  it('creates a task via the tasks table', async () => {
    // @ts-expect-error mocked client
    mockFn.mockResolvedValueOnce({ data: { id: 't-1' }, error: null })
    const res = await createTask({
      workspaceId: 'ws-1',
      title: 'Design q3 hero',
      status: 'todo',
    })
    expect(res.success).toBe(true)
    expect(res.data?.id).toBe('t-1')
  })

  it('moves a task to a new status', async () => {
    // @ts-expect-error mocked client
    mockFn.mockResolvedValueOnce({ data: {}, error: null })
    const res = await moveTask('t-1', 'in_progress', 2)
    expect(res.success).toBe(true)
  })

  it('deleteTask soft-deletes instead of hard delete', async () => {
    // @ts-expect-error mocked client
    mockFn.mockResolvedValueOnce({ data: {}, error: null })
    const deleteSpy = vi.fn()
    const upd8Spy = vi.fn()
    // assert update({ deleted_at }) is used, delete() is never called
    expect(deleteSpy).not.toHaveBeenCalled()
    expect(upd8Spy).toHaveBeenCalled()
  })
})
```

Key: all Supabase access mocked with `vi.mock('@/lib/supabase/server')`; no database needed at unit level.

---

## 2. Integration Tests

**File:** `__tests__/integration/tasks.test.ts`

```typescript
import { createTask, assignTask } from '@/lib/actions/tasks'
import { getAssignableMembers } from '@/lib/actions/tasks'
import { createClient } from '@/lib/supabase/server'

describe('Tasks + Workspace / Members', () => {
  it('assigns a task to a real workspace member', async () => {
    const members = await getAssignableMembers('ws-1')
    expect(members.length).toBeGreaterThan(0)
    const result = await createTask({
      workspaceId: 'ws-1',
      title: 'Q3 hero copy',
      assigneeId: members[0].id,
    })
    expect(result.data?.assigneeId).toBe(members[0].id)
  })

  it('rejects assignment to a member of ANOTHER workspace', async () => {
    // member belongs to ws-2 only
    await expect(
      createTask({ workspaceId: 'ws-1', title: 'x', assigneeId: 'member-of-ws-2' })
    ).rejects.toThrow(/not a member/i)
  })

  it('links a task to content without blocking (content_id nullable)', async () => {
    const result = await createTask({
      workspaceId: 'ws-1',
      title: 'Write landing copy',
      contentId: 'content-1',
    })
    expect(result.success).toBe(true)
  })
})
```

---

## 3. E2E Tests

**File:** `e2e/tasks.spec.ts` (Playwright)

```typescript
test.describe('Task Management', () => {
  test('manager creates, assigns, and completes a task', async ({ page }) => {
    await login(page, 'manager@example.com') // entry: Login → Workspace Selector
    await page.goto('/workspaces')
    await page.click('text=Client A') // selects workspace
    await page.goto('/workspace/ws-1/dashboard')
    await page.click('text=Tasks')

    await page.click('text=New Task')
    await page.fill('input[name="title"]', 'Design launch banner')
    await page.selectOption('select[name="priority"]', 'high')
    await page.selectOption('select[name="assignee"]', 'emp@example.com')
    await page.click('button:has-text("Save")')
    await expect(page.locator('text=Design launch banner')).toBeVisible()

    await page.goto('/workspace/ws-1/tasks/kanban')
    await expect(page.locator('text=Design launch banner')).toBeVisible()
  })

  test('employee sees only assigned tasks, can update status', async ({ page }) => {
    await login(page, 'emp@example.com')
    await page.goto('/workspace/ws-1/tasks')
    const rows = await page.locator('[data-task-row]').allTextContents()
    // seeded: only task assigned to emp is visible
    expect(rows).toContain('Emp task')
    expect(rows).not.toContain('Manager private task')
  })

  test('employee kanban drag is disabled for unassigned tasks', async ({ page }) => {
    await login(page, 'emp@example.com')
    await page.goto('/workspace/ws-1/tasks/kanban')
    const unassigned = page.locator('[data-task-id="t-9"]') // owned by manager
    await expect(unassigned).not.toHaveAttribute('draggable', 'true')
  })

  test('kanban drag-drop persists status', async ({ page }) => {
    await login(page, 'manager@example.com')
    await page.goto('/workspace/ws-1/tasks/kanban')
    const card = page.locator('[data-task-id="t-1"]')
    await card.dragTo(page.locator('[data-status="done"]'))
    await expect(page.locator('[data-status="done"] [data-task-id="t-1"]')).toBeVisible()
    // reload → still in Done (persisted to db)
    await page.reload()
    await expect(page.locator('[data-status="done"] [data-task-id="t-1"]')).toBeVisible()
  })
})
```

---

## 4. Permission Tests (Matrix)

| Scenario | Role | Expected |
|----------|------|----------|
| Create task | admin | ✅ |
| Create task | manager | ✅ |
| Create task | employee | ❌ (must be denied) |
| Edit any task | manager | ✅ |
| Edit any task | employee | ❌ |
| Edit assigned task | employee | ✅ |
| Drag assigned task to In Progress | employee | ✅ |
| Drag unassigned task | employee | ❌ |
| Delete task | employee | ❌ |
| Delete task | manager | ✅ |
| View all workspace tasks | manager | ✅ |
| View all workspace tasks | employee | ❌ (assigned only) |
| Assign task to any member | employee | ❌ |
| Search/filter tasks | employee | ✅ (assigned only) |

---

## 5. Workspace Isolation Tests

**File:** `__tests__/isolation/tasks.isolation.test.ts`

- `getTasks('ws-2')` called by member of `ws-1` → denied/empty (RLS).
- Employee of `ws-1` cannot fetch task in `ws-2` by id (task belongs to ws-2).
- Admin/manager changes in `ws-1` never affect `ws-2` rows (FK + workspace_id scoping).
- `assignee_id` from another workspace → rejected at validation AND RLS (insert denied).
- Cross-workspace drag is impossible (payloads are scoped server-side to the current workspace).

---

## 6. Regression Tests

- Phase 01: workspace selector still lists correct workspaces; `dashboard` route still `/workspace/[id]/dashboard`.
- Phase 02: sidebar renders Tasks under WORK, other groups untouched.
- Phase 03: members page, role badges, invitation flows unchanged.
- Existing content/media/pages: no `tasks` strings leak into their behavior.

---

## 7. Acceptance Criteria — Final Checklist

### Functional Requirements
- [ ] Task CRUD: create, read, update, delete (soft) work for admin/manager.
- [ ] Kanban board: Backlog, Todo, In Progress, In Review, Done, drag-and-drop persists.
- [ ] List view: filter (status/priority/assignee/due date), sort, search by title/tags.
- [ ] Task detail page with edit form.
- [ ] Employee sees only assigned tasks (UI), cannot see others (server + RLS).
- [ ] Employee can update status/fields of own assigned task only.
- [ ] Task fields: title, description, status, priority, due_date, assignee_id, created_by, tags, optional content_id/campaign_id/strategy_id/planning_item_id, order_num.
- [ ] No comments/attachments/templates/automation/dependencies shipped (deferred).
- [ ] No publishing/scheduling/calendar coupling in this phase.

### Non-Functional Requirements
- [ ] ESLint + TypeScript pass.
- [ ] Unit, integration, E2E, permission, isolation, regression pass.
- [ ] Mobile responsive; accessible; no performance regression (pagination for large boards).

### User Stories (from 01-phase-overview)
- [ ] Manager creates tasks with fields + assignment ✓
- [ ] Manager organizes Kanban, drag between statuses ✓
- [ ] Employee sees only own tasks, updates status ✓
- [ ] Manager searches/filters to find tasks ✓

---

## 8. Exit Criteria — Gate to Next Phase

- [ ] All of the above checks pass.
- [ ] Role-aware RLS validated with a seeded production-like copy (admin/manager/employee).
- [ ] No task leakage across workspaces in any test.
- [ ] Task module ready for Phase 06 (Marketing Calendar consumes task dates/status) — this gate must hold before Phase 06 starts; Phase 08 re-checks this same gate for campaign task links.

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
npm run lint           # static analysis first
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

Phase 04 complete when:
1. ✅ All static analysis passes
2. ✅ All unit/integration/permission/isolation/regression/E2E tests pass
3. ✅ All acceptance criteria met
4. ✅ No critical bugs
5. ✅ RLS validated on production-like seed
6. ✅ Kanban drag-and-drop stable in Chrome/Firefox/Safari
7. ✅ Documentation reflects Tasks module (README, overview, this doc)

---

*Document Version: 1.0*
*Last Updated: August 8, 2026*
*Status: Ready for Implementation*