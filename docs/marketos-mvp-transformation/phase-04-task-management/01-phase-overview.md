# Phase 04 — Task Management

---

## Objective

Implement a **full task management system** as a core work module for MarketOS, enabling teams to track, assign, and manage marketing work.

---

## Why This Phase Exists

### Current Problem
MarketOS currently has **no task management system**. Teams cannot:
- Track work items
- Assign responsibilities
- Manage workflows
- Track progress
- Collaborate on execution

This is a **critical gap** for a Marketing Operating System.

### Solution
Build a complete task management module with:
- Kanban Board view (Backlog, Todo, In Progress, In Review, Done)
- List view (filterable, sortable)
- Full CRUD operations
- Task assignment to workspace members
- Task status workflow
- Task priority, due dates, tags
- Task relationships (optional: link to Content/Campaigns/Strategy)
- Task search and filters

---

## Current State

### What Exists Today

| Component | Status | Location | Notes |
|-----------|--------|----------|-------|
| Task Module | ❌ Not Implemented | N/A | Does not exist |
| Task Table | ❌ Not Implemented | N/A | Does not exist |
| Task Actions | ❌ Not Implemented | N/A | Does not exist |
| Task Pages | ❌ Not Implemented | N/A | Does not exist |
| Task Components | ❌ Not Implemented | N/A | Does not exist |

### Related Functionality
- **Planning Items** (`planning_items` table) - Similar concept, but tied to content planning
- **Content Status** - Has workflow states, but publishing-centric
- **Workspace Members** - Can assign users to workspaces

---

## Target State

### What Should Exist After This Phase

1. **Task Database**
   - `tasks` table with proper schema
   - Workspace-scoped
   - Soft deletes
   - Proper indexes

2. **Task CRUD**
   - Create, Read, Update, Delete tasks
   - Server actions for all operations
   - Proper validation

3. **Task Views**
   - **Kanban Board**: Drag-and-drop board with columns:
     - Backlog
     - Todo
     - In Progress
     - In Review
     - Done
   - **List View**: Table view with filtering and sorting
   - **Task Detail**: Individual task view/edit

4. **Task Fields**
   - Title
   - Description (rich text)
   - Status (Backlog, Todo, In Progress, In Review, Done)
   - Priority (Low, Medium, High)
   - Due Date
   - Assignee (workspace member)
   - Created By
   - Tags (array)
   - Workspace ID
   - Content ID (optional link)
   - Campaign ID (optional link)
   - Strategy ID (optional link)
   - Planning Item ID (optional link)

5. **Task Features**
   - Search by title, tags, assignee
   - Filter by status, priority, assignee, due date
   - Sort by created date, due date, priority
   - Drag-and-drop reordering within status
   - Task relationships to other modules

---

## Scope

### Included in Phase 04

| Item | Description | Type |
|------|-------------|------|
| Task Table | Database table with schema | NEW |
| Task Server Actions | CRUD operations | NEW |
| Task List Page | Table view of tasks | NEW |
| Task Kanban Page | Drag-and-drop board | NEW |
| Task Detail Page | Individual task view | NEW |
| Task Components | Card, Board, List, Form | NEW |
| Task Search | Search functionality | NEW |
| Task Filters | Filter by status, priority, etc. | NEW |
| Task Relationships | Links to Content/Campaigns | NEW |

### Out of Scope

| Item | Description | Why |
|------|-------------|-----|
| Task Comments | Generic comments system | DEFER (use task description) |
| Task Attachments | File attachments | DEFER (use media library) |
| Task Templates | Pre-built task templates | DEFER (nice-to-have) |
| Task Automation | Auto-assignment, triggers | DEFER (advanced) |
| Task Dependencies | Task dependencies | DEFER (complex) |

---

## Dependencies

### Required Before This Phase
- Phase 01 (Workspace Entry) - Entry flow must be complete
- Phase 02 (Workspace Shell) - Workspace layout must exist
- Phase 03 (Team Roles) - Role model must be implemented

### Required for This Phase
- Existing workspace system
- Existing member system
- Existing component library

### Blocks Next Phase
- Phase 05 (Content Workflow) can run in parallel
- Phase 06 (Marketing Calendar) depends on Tasks
- Phase 08 (Campaigns) depends on Task relationships

---

## Risks

### Technical Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Complex new module | High | Start with simplest version, iterate |
| Drag-and-drop complexity | Medium | Use existing library (react-beautiful-dnd or similar) |
| Performance with many tasks | Medium | Implement pagination, virtualization |
| Data model complexity | Medium | Keep schema simple, add relationships incrementally |

### Product Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Task module feels generic | Medium | Add marketing-specific fields and workflows |
| Users confused by new module | Medium | Clear onboarding, intuitive UI |

---

## Definition of Done

### Functional Requirements
- [ ] Task table exists in database with proper schema
- [ ] Task CRUD operations work (create, read, update, delete)
- [ ] Task list view works (filterable, sortable)
- [ ] Task Kanban view works (drag-and-drop between statuses)
- [ ] Task detail/edit works
- [ ] Task status transitions work (Backlog → Todo → In Progress → In Review → Done)
- [ ] Task assignment works (assign to workspace members)
- [ ] Task priority, due dates, tags work
- [ ] Task search works
- [ ] Task filters work (status, priority, assignee, due date)
- [ ] Task sorting works (created date, due date, priority)
- [ ] Task relationships work (optional: link to Content/Campaigns/Strategy)
- [ ] All permission checks work
- [ ] All workspace isolation works

### Non-Functional Requirements
- [ ] All static analysis passes (ESLint, TypeScript)
- [ ] All existing tests still pass
- [ ] No regressions in existing functionality
- [ ] Performance is maintained or improved
- [ ] Mobile responsive
- [ ] Accessible

### Acceptance Criteria

#### User Stories
1. **As a Manager, I want to create tasks so I can track work that needs to be done**
   - [ ] I can create a new task
   - [ ] I can set task title, description, priority, due date
   - [ ] I can assign task to a workspace member
   - [ ] The task is saved and appears in the list

2. **As a Manager, I want to organize tasks on a Kanban board so I can see work progress**
   - [ ] I can see tasks organized by status
   - [ ] I can drag tasks between status columns
   - [ ] The status change is saved
   - [ ] I can see all tasks at a glance

3. **As an Employee, I want to see my assigned tasks so I know what to work on**
   - [ ] I can see tasks assigned to me
   - [ ] I can filter tasks by assignee
   - [ ] I can update task status
   - [ ] I cannot see tasks not assigned to me

4. **As a Manager, I want to search and filter tasks so I can find what I need**
   - [ ] I can search tasks by title
   - [ ] I can filter by status
   - [ ] I can filter by priority
   - [ ] I can filter by assignee
   - [ ] I can filter by due date

---

## Expected Result

After this phase, users will have:

1. **Complete Task Management**
   - Full CRUD operations
   - Kanban and List views
   - Assignment and workflow

2. **Marketing-Specific Features**
   - Task relationships to Content, Campaigns, Strategy
   - Marketing-specific status workflow
   - Priority system for marketing work

3. **Foundation for Collaboration**
   - Clear assignment of work
   - Progress tracking
   - Team visibility

---

## Files Likely Affected

| File | Change | Reason |
|------|--------|--------|
| `src/types/index.ts` | MODIFY | Add Task type |
| `src/lib/supabase/server.ts` | MODIFY | Add task table queries |

---

## Files to Create

| File | Description | Notes |
|------|-------------|-------|
| `src/lib/actions/tasks.ts` | Task server actions | CRUD, search, filters |
| `src/app/(dashboard)/workspace/[id]/tasks/page.tsx` | Task list page | Table view |
| `src/app/(dashboard)/workspace/[id]/tasks/kanban/page.tsx` | Kanban page | Drag-and-drop board |
| `src/app/(dashboard)/workspace/[id]/tasks/[id]/page.tsx` | Task detail page | Individual task |
| `src/components/tasks/TaskCard.tsx` | Task card component | For Kanban and List |
| `src/components/tasks/TaskBoard.tsx` | Kanban board component | Status columns |
| `src/components/tasks/TaskList.tsx` | List view component | Table view |
| `src/components/tasks/TaskForm.tsx` | Task form component | Create/edit |
| `src/components/tasks/TaskFilters.tsx` | Filter component | Filter controls |
| `src/components/tasks/index.ts` | Barrel export | Export all task components |
| `supabase/migrations/XX_tasks_table.sql` | Task table migration | Database schema |

---

## Database Schema

```sql
-- tasks table
CREATE TABLE IF NOT EXISTS public.tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('backlog', 'todo', 'in_progress', 'in_review', 'done')),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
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
CREATE INDEX IF NOT EXISTS tasks_workspace_idx ON public.tasks (workspace_id);
CREATE INDEX IF NOT EXISTS tasks_status_idx ON public.tasks (workspace_id, status);
CREATE INDEX IF NOT EXISTS tasks_assignee_idx ON public.tasks (workspace_id, assignee_id);
CREATE INDEX IF NOT EXISTS tasks_due_date_idx ON public.tasks (workspace_id, due_date);
CREATE INDEX IF NOT EXISTS tasks_deleted_idx ON public.tasks (deleted_at);

-- RLS Policies
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Members can view tasks" ON public.tasks;
CREATE POLICY "Members can view tasks" ON public.tasks
  FOR SELECT
  USING (public.user_has_workspace_access(workspace_id, 'viewer'));

DROP POLICY IF EXISTS "Editors can create tasks" ON public.tasks;
CREATE POLICY "Editors can create tasks" ON public.tasks
  FOR INSERT
  WITH CHECK (public.user_has_workspace_access(workspace_id, 'editor'));

DROP POLICY IF EXISTS "Editors can update tasks" ON public.tasks;
CREATE POLICY "Editors can update tasks" ON public.tasks
  FOR UPDATE
  USING (public.user_has_workspace_access(workspace_id, 'editor'))
  WITH CHECK (public.user_has_workspace_access(workspace_id, 'editor'));

DROP POLICY IF EXISTS "Editors can delete tasks" ON public.tasks;
CREATE POLICY "Editors can delete tasks" ON public.tasks
  FOR DELETE
  USING (public.user_has_workspace_access(workspace_id, 'editor'));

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

---

## Migration / Compatibility Considerations

### Backward Compatibility
- **No existing tasks** - This is a new module, no migration needed
- **Existing modules** - All existing functionality remains unchanged

### Rollback Plan
If issues arise:
1. Drop tasks table
2. Remove task-related files
3. Revert any modifications to existing files

### Feature Flag
Consider adding a feature flag to toggle the task module:
```typescript
// In .env
NEXT_PUBLIC_TASKS_ENABLED=true

// In code
const tasksEnabled = process.env.NEXT_PUBLIC_TASKS_ENABLED === 'true'
```

---

## Testing Strategy

### Unit Tests
- Test task CRUD operations
- Test task validation
- Test task status transitions
- Test task search and filters

### Integration Tests
- Test tasks + workspace integration
- Test tasks + members integration
- Test tasks + content integration (if implemented)
- Test tasks + campaigns integration (if implemented)

### E2E Tests
- Test full task workflow (create, assign, update status, complete)
- Test Kanban drag-and-drop
- Test task search and filters
- Test task relationships

### Permission Tests
- Test task access control (Admin, Manager, Employee)
- Test task assignment permissions
- Test task editing permissions

### Workspace Isolation Tests
- Test that tasks are workspace-scoped
- Test that users only see their workspace's tasks
- Test that users only see assigned tasks (Employees)

### Regression Tests
- Test all existing functionality still works

---

*Document Version: 1.0*
*Last Updated: August 8, 2026*
*Status: Ready for Implementation*
