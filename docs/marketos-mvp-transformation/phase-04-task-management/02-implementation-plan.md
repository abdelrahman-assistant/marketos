# Phase 04 — Task Management — Implementation Plan

---

## 1. Overview

This phase builds the **task management module** — the center of team collaboration in the MarketOS MVP. Tasks replace comments/mentions (deferred) as the primary way teams track, assign, and manage marketing work.

**Guiding rules for this phase:**
- Tasks are workspace-scoped, living under `src/app/(dashboard)/workspace/[id]/...`.
- Role model: `admin` (org owner) and `manager` (workspace leader) can CRUD **any** task in their workspace; `employee` can **view and update only tasks assigned to them**.
- Tasks support optional links to Content, Campaigns, Strategy, and Planning Items — but the task module itself must not depend on Campaigns (Phase 08), Strategy/Planning (Phase 07), or the Calendar (Phase 06).
- No comments, attachments, templates, automation, or dependencies in this phase — all deferred.

---

## 2. Frontend Changes

### Routes (all under workspace scope `src/app/(dashboard)/workspace/[id]/...`)

| Route | Page | File | Notes |
|-------|------|------|-------|
| `/workspace/[id]/tasks` | Task List | `src/app/(dashboard)/workspace/[id]/tasks/page.tsx` | NEW — List view (filterable, sortable) |
| `/workspace/[id]/tasks/kanban` | Kanban Board | `src/app/(dashboard)/workspace/[id]/tasks/kanban/page.tsx` | NEW — drag-and-drop board |
| `/workspace/[id]/tasks/[taskId]` | Task Detail | `src/app/(dashboard)/workspace/[id]/tasks/[taskId]/page.tsx` | NEW — view/edit single task |

### Pages
| Page | Change | File | Notes |
|------|--------|------|-------|
| Task list | NEW | workspace `tasks` page | Default landing view for Tasks nav item |
| Kanban board | NEW | workspace `tasks/kanban` page | 5 columns: Backlog, Todo, In Progress, In Review, Done |

### Components
| Component | Change | File | Notes |
|-----------|--------|------|-------|
| TaskCard | NEW | `04/components/tasks/TaskCard.tsx` | Title, assignee avatar, priority, due date, tags |
| TaskBoard | NEW | `04/components/tasks/TaskBoard.tsx` | Status columns + drag-drop wiring |
| TaskList | NEW | `04/components/tasks/TaskList.tsx` | Table: title, status, priority, assignee, due date |
| TaskForm | NEW | `04/components/tasks/TaskForm.tsx` | Create/edit task (modal reused on both views) |
| TaskFilters | NEW | `04/components/tasks/TaskFilters.tsx` | Status, priority, assignee, due date, tags |
| TaskSearch | NEW | `04/components/tasks/TaskSearch.tsx` | Title/tag search input (debounced) |
| AssigneeSelect | NEW | `04/components/tasks/AssigneeSelect.tsx` | Lists workspace members |
| TaskBarrel | NEW | `04/components/tasks/index.ts` | Barrel export |

### Navigation
Tasks joins the **WORK** group of the sidebar (structure from Phase 02 — no group changes):
```
WORK
├── Dashboard
├── Tasks          ← NEW
├── Content
└── Media
```
No calendar, strategy, campaign, or publishing items are added by this phase.

---

## 3. Backend Changes

### Server Actions (`src/lib/actions/tasks.ts` — NEW)

Every action calls `requireWorkspaceAccess(workspaceId, 'manager')` (admin/manager) or `requireWorkspaceAccess(workspaceId, 'viewer')` + assignee check (employee), per the Phase 03 permission utilities.

| Action | Description | Permissions |
|--------|-------------|-------------|
| `createTask(input)` | Insert task (title, description, priority, due_date, assignee_id, tags, optional links) | admin, manager |
| `updateTask(taskId, fields)` | Update any task fields | admin, manager any task; employee only own assigned task |
| `moveTask(taskId, newStatus, orderIndex)` | Status change + reorder (Kanban drag-drop) | admin, manager; employee: own assigned task only |
| `reorderTasks(workspaceId, status, orderedIds)` | Batch reorder within a column | admin, manager |
| `deleteTask(taskId)` | Soft delete (`deleted_at = now()`) | admin, manager |
| `getTasks(workspaceId, filters, search)` | List with filters/search/pagination | all members (employee: assigned only) |
| `getTaskById(taskId)` | Single task detail | all members |
| `getAssignableMembers(workspaceId)` | Members for AssigneeSelect | admin, manager |

### Validation rules (shared: `src/lib/tasks/validation.ts`)
- `title` required, ≤ 200 chars; `description` max 10,000 chars.
- `status` ∈ `backlog | todo | in_progress | in_review | done`.
- `priority` ∈ `low | medium | high`, default `medium`.
- `assignee_id` must belong to the same workspace (rejects cross-workspace assignment).
- `order_num` managed by `moveTask`/`reorderTasks`, default `0`.

---

## 4. Database Changes

### Migration: `supabase/migrations/XX_tasks_table.sql`

```sql
-- 04 - NEW
-- Consumers: Phase 06 (requires Phase 06), Phase 08, Phase 09
-- NOTE: tasks.campaign_id and strategy_id cascade from the migration -- no quoting

CREATE TABLE IF NOT EXISTS public.tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'todo'
    CHECK (status IN ('backlog', 'todo', 'in_progress', 'in_review', 'done')),
  priority TEXT NOT NULL DEFAULT 'medium'
    CHECK (priority IN ('low', 'medium', 'high')),
  due_date TIMESTAMPTZ,
  assignee_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  content_id UUID REFERENCES public.content(id) ON DELETE SET NULL,
  campaign_id UUID REFERENCES public.campaigns(id) ON DELETE SET NULL,
  strategy_id UUID REFERENCES public.strategy(id) ON DELETE SET NULL,
  planning_item_id UUID REFERENCES public.planning_items(id) ON DELETE SET NULL,
  tags TEXT[] NOT NULL DEFAULT '{}',
  order_num INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

-- Indexes
CREATE INDEX IF NOT EXISTS tasks_workspace_idx     ON public.tasks (workspace_id);
CREATE INDEX IF NOT EXISTS tasks_status_idx        ON public.tasks (workspace_id, status);
CREATE INDEX IF NOT EXISTS tasks_assignee_idx      ON public.tasks (workspace_id, assignee_id);
CREATE INDEX IF NOT EXISTS tasks_due_date_idx      ON public.tasks (workspace_id, due_date);
CREATE INDEX IF NOT EXISTS tasks_deleted_idx       ON public.tasks (deleted_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS tasks_tags_idx          ON public.tasks USING GIN (tags);

-- ANY member can see tasks; employees are further scoped to assigned rows (see RLS below).
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
```

### RLS — role-aware policies (new role model)

```sql
-- SELECT: admin/manager see all workspace tasks (via shared helper for membership)
DROP POLICY IF EXISTS "tasks select admin manager" ON public.tasks;
CREATE POLICY "tasks select admin manager" ON public.tasks
  FOR SELECT
  USING (
    public.user_has_workspace_access(workspace_id, 'viewer')
    AND EXISTS (
      SELECT 1 FROM public.workspace_members wm
      WHERE wm.workspace_id = public.tasks.workspace_id
        AND wm.user_id = auth.uid()
        AND wm.role IN ('admin', 'manager')
    )
  );

-- SELECT: employees see only tasks assigned to them
DROP POLICY IF EXISTS "tasks select assigned employee" ON public.tasks;
CREATE POLICY "tasks select assigned employee" ON public.tasks
  FOR SELECT
  USING (
    public.user_has_workspace_access(workspace_id, 'viewer')
    AND assignee_id = auth.uid()
  );

-- INSERT/UPDATE/DELETE: admin/manager manage any task in the workspace
DROP POLICY IF EXISTS "tasks manage admin manager" ON public.tasks;
CREATE POLICY "tasks manage admin manager" ON public.tasks
  FOR ALL
  USING (
    public.user_has_workspace_access(workspace_id, 'viewer')
    AND EXISTS (
      SELECT 1 FROM public.workspace_members wm
      WHERE wm.workspace_id = public.tasks.workspace_id
        AND wm.user_id = auth.uid()
        AND wm.role IN ('admin', 'manager')
    )
  )
  WITH CHECK (
    public.user_has_workspace_access(workspace_id, 'viewer')
    AND EXISTS (
      SELECT 1 FROM public.workspace_members wm
      WHERE wm.workspace_id = public.tasks.workspace_id
        AND wm.user_id = auth.uid()
        AND wm.role IN ('admin', 'manager')
    )
  );

-- UPDATE: employees update only tasks assigned to them (cannot transfer to another)
DROP POLICY IF EXISTS "tasks update own employee" ON public.tasks;
CREATE POLICY "tasks update own employee" ON public.tasks
  FOR UPDATE
  USING (
    public.user_has_workspace_access(workspace_id, 'viewer')
    AND assignee_id = auth.uid()
  )
  WITH CHECK (
    public.user_has_workspace_access(workspace_id, 'viewer')
    AND assignee_id = auth.uid()
  );

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.set_tasks_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS tasks_set_updated_at ON public.tasks;
CREATE TRIGGER tasks_set_updated_at
  BEFORE UPDATE ON public.tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.set_tasks_updated_at();
```

> The shared helper `public.user_has_workspace_access(workspace_id, 'viewer')` is the Phase 03 helper — a minimum-level membership check. Under the new model it accepts every member (`viewer` level = any member; the higher internal levels map to `admin`/`manager` only). The explicit `wm.role IN ('admin','manager')` subqueries above encode the new role names directly.

---

## 5. Permission Matrix (target — used by all later phases)

| Action | Admin | Manager | Employee | Unauthenticated |
|--------|-------|---------|----------|-----------------|
| View workspace tasks | ✅ | ✅ | ✅ (assigned only) | ❌ |
| Create task | ✅ | ✅ | ❌ | ❌ |
| Edit any task | ✅ | ✅ | ❌ | ❌ |
| Edit own assigned task | ✅ | ✅ | ✅ | ❌ |
| Move task between statuses | ✅ | ✅ | ✅ (assigned only) | ❌ |
| Assign/reassign task | ✅ | ✅ | ❌ | ❌ |
| Delete task (soft) | ✅ | ✅ | ❌ | ❌ |
| Search + filter tasks | ✅ | ✅ | ✅ (assigned only) | ❌ |
| Link task → Content/Campaign/Strategy/Planning | ✅ | ✅ | ❌ | ❌ |

**Security rule:** Employees never see tasks they are not assigned to — enforced by RLS and the query layer (list/get actions scope by `assignee_id = auth.uid()` for `employee`).

---

## 6. Data Flow

```
Manager (or Admin) opens Workspace → WORK → Tasks
   ↓
List view default; Manager switches to Kanban
   ↓
Create task (title, description, priority, due date, assignee, tags)
   ↓
Task visible to Members; Employee sees only tasks with assignee_id = me
   ↓
Drag card to another status → moveTask() → order_num updated
   ↓
Task done → column Done (soft-deleted tasks hidden everywhere)
   ↓
All permission checks go through src/lib/permissions.ts (Phase 3)
```

---

## 7. Files Likely Affected

| File | Change | Reason |
|------|--------|--------|
| `src/types/index.ts` | MODIFY | Add `Task`, `TaskStatus`, `TaskPriority` types |
| `src/lib/supabase/server.ts` | MODIFY | Add task queries (filters, pagination) |
| `src/lib/permissions.ts` | MODIFY | Referenced for capability checks |
| `src/components/Sidebar.tsx` | MODIFY | Add Tasks under WORK group |
| `src/components/ui/*` | MODIFY (if used) | Shared primitives (dialog, select, badge) |

## 8. Files To Create

| File | Description | Notes |
|------|-------------|-------|
| `src/lib/actions/tasks.ts` | Server actions (CRUD, move, search) | |
| `src/lib/tasks/validation.ts` | Validation & allowed-status map | |
| `src/app/(dashboard)/workspace/[id]/tasks/page.tsx` | List page (default) | |
| `src/app/(dashboard)/workspace/[id]/tasks/kanban/page.tsx` | Kanban page | |
| `src/app/(dashboard)/workspace/[id]/tasks/[taskId]/page.tsx` | Task detail/edit | |
| `src/components/tasks/*` | Task components + barrel | |
| `supabase/migrations/XX_tasks_table.sql` | DB schema + RLS | |

## 9. Files To Remove

**None** — task module is net-new; no existing files are deleted.

---

## 10. Exit Criteria — Gate to Next Phase

**Phase 06 must NOT start until:**
- [ ] `tasks` table live with schema, indexes, RLS as above.
- [ ] Kanban + List views functional; drag-and-drop persists status + order.
- [ ] Search (title/tags) and filters (status, priority, assignee, due date) work.
- [ ] Employees see/update only their assigned tasks; admin/manager full CRUD.
- [ ] Workspace isolation enforced (RLS + query layer) for all task reads/writes.
- [ ] Full test suite below passes (unit → integration → permission → isolation → regression → E2E).

Phase 04 also provides `content_id`/`campaign_id`/`strategy_id`/`planning_item_id` FK columns that Phase 08 (Campaigns) relies on — those links are optional and defensive (SET NULL) until those phases ship.

---

## 11. Migration / Compatibility Considerations

- No existing task data — no data migration.
- Adding a table is additive; nothing existing breaks.
- Rollback: drop `public.tasks`, remove task files, revert Sidebar diff — all changes isolated in this phase.
- Flag:
```typescript
// In .env
NEXT_PUBLIC_TASKS_ENABLED=true
// In code
const tasksEnabled = process.env.NEXT_PUBLIC_TASKS_ENABLED === 'true'
```

---

## 12. Testing Plan (summary — full details in `03-testing-and-acceptance.md`)

Unit (with `vi.mock` of Supabase client) — snapshot:

```typescript
// __tests__/tasks/tasks.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockFrom = vi.fn()
vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(() => ({ from: (...args) => mockFrom(...args) })),
}))

import { createTask, listTasks } from '@/lib/actions/tasks'

describe('tasks actions', () => {
  beforeEach(() => mockFrom.mockReset())

  it('creates a task via the tasks table', async () => {
    mockFrom.mockReturnValue({
      insert: vi.fn().mockResolvedValue({ data: { id: 't-1' }, error: null }),
      select: vi.fn().mockResolvedValue({ data: [], error: null }),
    })
    const res = await createTask({ workspaceId: 'ws-1', title: 'Design q3 hero' })
    expect(res.success).toBe(true)
  })

  it('rejects employee creating a task', async () => {
    // role returned by mocked session is 'employee'
    await expect(
      createTask({ workspaceId: 'ws-1', title: 'x' })
    ).rejects.toThrow(/permission/i)
  })
})
```

- Integration: tasks ↔ workspace members (assignee), tasks ↔ content links (nullable at this phase).
- E2E: create → assign → drag on Kanban → complete; filters/search.
- Permission matrix test; Workspace isolation test.
- Regression: existing phases' flows unchanged.

---

## 13. Acceptance Criteria (checklist — full in `03-testing-and-acceptance.md`)

### Functional
- [ ] Task CRUD works for admin/manager; soft-delete hides rows.
- [ ] Kanban columns: backlog, todo, in_progress, in_review, done.
- [ ] Drag-drop persists status + order_num.
- [ ] Search + filters + sorting work.
- [ ] Employees see/update only assigned tasks (UI + server + RLS).
- [ ] Task ↔ Content (optional), Task ↔ Campaign/Strategy/Planning (defensive NULL links).

### Non-Functional
- [ ] ESLint + TypeScript pass.
- [ ] All test suites pass. Mobile responsive; accessible; no perf regression.

### User Stories (from 01-phase-overview)
1. Manager creates task with fields, assigns member ✓
2. Manager drags tasks on Kanban, changes saved ✓
3. Employee sees ONLY assigned tasks, can update status, cannot see others ✓
4. Manager searches/filters by title, status, priority, assignee, due date ✓

---

*Document Version: 1.0*
*Last Updated: August 8, 2026*
*Status: Ready for Implementation*