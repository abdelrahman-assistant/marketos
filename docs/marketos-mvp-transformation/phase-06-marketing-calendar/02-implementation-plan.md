# Phase 06 — Marketing Calendar — Implementation Plan

---

## Overview

This phase transforms the current publishing-centric **Calendar** into the **Marketing Calendar** — a unified, workspace-scoped view of all marketing work that provides value **without scheduling**. It aggregates events from Tasks (Phase 04), Content (Phase 05), Campaigns (Phase 08), and Strategy & Planning (Phase 07), plus manually created meeting and custom events stored in a new `calendar_events` table.

**Guiding rules for this phase:**
- Only the three roles exist: `admin` (org owner), `manager` (workspace leader), `employee` (assigned work only).
- The Calendar lives under the workspace shell at `/workspace/[id]/calendar`. No publishing/scheduling routes are ever added in the MVP — Publishing remains DEFERRED.
- Task **deadlines** (`tasks.due_date`) and content **deadlines** (not publish dates) appear as events.
- Publishing events remain in the database but their UI is hidden; `scheduled`/`published` content data is preserved untouched.
- All calendar data is workspace-scoped; RLS enforces isolation between workspaces.

---

## 1. Frontend Changes

### Routes
| Route | Component | File | Notes |
|-------|-----------|------|-------|
| `/workspace/[id]/calendar` | Marketing Calendar Page | `src/app/(dashboard)/workspace/[id]/calendar/page.tsx` | NEW — moves calendar into the workspace shell |
| `/share/calendar/[slug]/page.tsx` | Public share page | `src/app/share/calendar/[slug]/page.tsx` | MODIFY — shareable types only; private meeting/custom events excluded |

### Pages
| Page | Change | File | Notes |
|------|--------|------|-------|
| Calendar page | MOVE + RENAME | `src/app/(dashboard)/workspace/[id]/calendar/page.tsx` | "Marketing Calendar" title/breadcrumb, event-type filters, Month/Week/Day/List |

### Components
| Component | Change | File | Notes |
|-----------|--------|------|-------|
| MarketingCalendarView | NEW | `src/components/calendar/MarketingCalendarView.tsx` | FullCalendar wrapper over normalized events |
| MarketingCalendarEvent | NEW | `src/components/calendar/MarketingCalendarEvent.tsx` | Renders type color + icon + title; click → details |
| EventTypeFilter | NEW | `src/components/calendar/EventTypeFilter.tsx` | Toggle chips per event type (persisted) |
| EventDetailsModal | NEW | `src/components/calendar/EventDetailsModal.tsx` | Type, title, date, description, source module, assignee |
| CreateEventModal | NEW | `src/components/calendar/CreateEventModal.tsx` | Creates meeting/custom events (role-gated) |
| EditEventModal | NEW | `src/components/calendar/EditEventModal.tsx` | Edits meeting/custom events (manager; creator own) |
| CalendarView | REMOVE | `src/components/CalendarView.tsx` | Superseded by MarketingCalendarView |
| CalendarEventContent | REMOVE | `src/components/CalendarEventContent.tsx` | Superseded, kept only as reference |

### Navigation
Sidebar (inside workspace shell, Phase 02):
```
MARKETING
├── Calendar          →  Marketing Calendar   (RENAMED)
└── Content
```

---

## 2. Backend Changes

### Server Actions (`src/lib/actions/calendar.ts` — MODIFY)

| Action | Change | Permission | Files |
|--------|--------|-----------|-------|
| `getCalendarEvents(workspaceId, filters)` | MODIFY | All workspace members | Aggregates all event sources |
| `createCalendarEvent()` | MODIFY | manager, admin; employee meeting/custom only | INSERT into `calendar_events` |
| `updateCalendarEvent()` | MODIFY | manager, admin; creator | Only manual `calendar_events` |
| `deleteCalendarEvent()` | MODIFY | manager; admin; creator | Soft-delete (`deleted_at`) |
| `getEventSources(workspaceId)` | NEW | All workspace members | Queries `tasks`, `content`, `campaigns`, `strategy`, `planning_documents`, `planning_items` |

### Event Normalization (`src/lib/calendar/events.ts` — NEW)

```typescript
// src/lib/calendar/events.ts
import { CalendarEvent } from '@/lib/calendar/types'

export type EventSource =
  | { type: 'task'; id: string; workspaceId: string; sourceId: string; title: string; description: string | null; date: string; endDate?: string | null; assignee: { id: string; name: string; avatar: string } | null; hidden?: false }
  | { type: 'content'; id: string; workspaceId: string; sourceId: string; title: string; description: string | null; date: string; endDate?: string | null; assignee: { id: string; name: string; avatar: string } | null; hidden?: false }
  | { type: 'campaign'; id: string; workspaceId: string; sourceId: string; title: string; description: string | null; date: string; endDate?: string | null; assignee: null; hidden?: false }
  | { type: 'strategy' | 'planning'; id: string; workspaceId: string; sourceId: string; title: string; description: string | null; date: string; endDate?: string | null; assignee: null; hidden?: false }
  | { type: 'meeting' | 'custom'; id: string; workspaceId: string; sourceId: string; title: string; description: string | null; date: string; endDate?: string | null; assignee: { id: string; name: string; avatar: string } | null; hidden?: false }

export function normalizeEvent(source: EventSource): CalendarEvent {
  return {
    id: source.id,
    type: source.type,
    title: source.title,
    startDate: source.date,
    endDate: source.endDate ?? null,
    allDay: source.type === 'meeting' || source.type === 'custom' ? false : true,
    color: EVENT_TYPE_CONFIG[source.type].color,
    icon: EVENT_TYPE_CONFIG[source.type].icon,
    sourceId: source.sourceId,
    sourceTable: SOURCE_TABLE[source.type],
    assignee: source.assignee,
    description: source.description,
  }
}
```

**Source → event mapping (unchanged from 01 doc):**

| Source | Type | Date used | Notes |
|--------|------|-----------|-------|
| `tasks.due_date` | `task` | Due date (deadline) | Assigned tasks only for employees |
| `content.deadline` (Phase 05) | `content` | Content deadline | NOT publish date |
| `planning_documents.updated_at` / `planning_items.target_date` | `planning` | Milestone/deadline | |
| `campaigns.start_date` / `campaigns.end_date` | `campaign` (Phase 08) | Start / end | Added when Phase 08 lands |
| `calendar_events` | `meeting`, `custom` | start_date | Manual events |

**Important:** Publishing data (`content.scheduled_at`, `published_at`, `scheduled` status etc.) stays in the database and is preserved. Publishing events are simply never selected into the normalized stream — hidden from the UI, not destroyed.

### Event Type Filters & Colors (`src/lib/calendar/types.ts` — NEW)

```typescript
import { Calendar, ClipboardList, FileText, Flag, Lightbulb, Target, Users } from 'lucide-react'

export type CalendarEventType =
  | 'task' | 'content' | 'campaign' | 'strategy' | 'planning' | 'meeting' | 'custom'

export interface CalendarEvent {
  id: string
  type: CalendarEventType
  title: string
  startDate: string
  endDate: string | null
  allDay: boolean
  color: string
  icon: React.ComponentType
  sourceId: string | null            // ID in source table
  sourceTable: string | null         // Source table name
  assignee: { id: string; name: string; avatar: string } | null
  description: string | null
}

export const EVENT_TYPE_CONFIG: Record<CalendarEventType, {
  color: string
  icon: React.ComponentType
  label: string
}> = {
  task:     { color: '#3b82f6', icon: ClipboardList, label: 'Task' },
  content:  { color: '#8b5cf6', icon: FileText,      label: 'Content Deadline' },
  campaign: { color: '#10b981', icon: Target,        label: 'Campaign' },
  strategy: { color: '#f59e0b', icon: Lightbulb,     label: 'Strategy' },
  planning: { color: '#ef4444', icon: Calendar,      label: 'Planning' },
  meeting:  { color: '#6b7280', icon: Users,         label: 'Meeting' },
  custom:   { color: '#9ca3af', icon: Flag,          label: 'Custom' },
}
```

---

## 3. Database Changes

### New Table: `calendar_events` (workspace-scoped manual events)

```sql
CREATE TABLE IF NOT EXISTS public.calendar_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (event_type IN ('meeting', 'custom')),
  title TEXT NOT NULL,
  description TEXT,
  start_date TIMESTAMPTZ NOT NULL,
  end_date TIMESTAMPTZ,
  all_day BOOLEAN NOT NULL DEFAULT false,
  color TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

-- Indexes
CREATE INDEX IF NOT EXISTS calendar_events_workspace_idx ON public.calendar_events (workspace_id);
CREATE INDEX IF NOT EXISTS calendar_events_date_idx ON public.calendar_events (workspace_id, start_date);
CREATE INDEX IF NOT EXISTS calendar_events_deleted_idx ON public.calendar_events (deleted_at);

-- RLS Policies (note: uses Phase 03 permission model)
ALTER TABLE public.calendar_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Members can view calendar events" ON public.calendar_events;
CREATE POLICY "Members can view calendar events" ON public.calendar_events
  FOR SELECT
  USING (public.user_has_workspace_access(workspace_id, 'viewer'));

DROP POLICY IF EXISTS "Editors can create calendar events" ON public.calendar_events;
CREATE POLICY "Editors can create calendar events" ON public.calendar_events
  FOR INSERT
  WITH CHECK (public.user_has_workspace_access(workspace_id, 'editor'));

DROP POLICY IF EXISTS "Editors can update calendar events" ON public.calendar_events;
CREATE POLICY "Editors can update calendar events" ON public.calendar_events
  FOR UPDATE
  USING (public.user_has_workspace_access(workspace_id, 'editor'))
  WITH CHECK (public.user_has_workspace_access(workspace_id, 'editor'));

DROP POLICY IF EXISTS "Editors can delete calendar events" ON public.calendar_events;
CREATE POLICY "Editors can delete calendar events" ON public.calendar_events
  FOR DELETE
  USING (public.user_has_workspace_access(workspace_id, 'editor'));
```

> `event_type CHECK` intentionally omits `milestone` from 01 — milestones are derived from source modules (campaign, planning, strategy) and are not stored in `calendar_events`.

### Backward Compatibility
- Existing calendar data & published events untouched (soft deletes used).
- Employees: view only; managers: create/edit/delete; guide roles map to new model (viewer→employee, editor→manager, admin).

---

## 4. Permission Matrix

| Action | Admin | Manager | Employee | Unauthenticated |
|--------|-------|---------|----------|-----------------|
| View Marketing Calendar (workspace) | ✅ | ✅ | ✅ | ❌ |
| View task/deadline events | ✅ | ✅ | ✅ (own tasks) | ❌ |
| Create meeting/custom event | ✅ | ✅ | ✅ | ❌ |
| Edit/delete any meeting/custom event | ✅ | ✅ | ❌ | ❌ |
| Edit/delete own meeting/custom event | ✅ | ✅ | ✅ | ❌ |
| Save filter preferences | ✅ | ✅ | ✅ | ❌ |
| Access other workspaces' events | ❌ | ❌ (own workspace only) | ❌ (assigned only) | ❌ |
| View publishing/scheduled events (hidden) | ❌ (hidden) | ❌ (hidden) | ❌ (hidden) | ❌ |

---

## 5. Data Flow

```
Login → Workspace Selector → /workspace/[id]/calendar
  → getCalendarEvents(workspaceId)
    → tasks.due_date → normalizeEvent → CalendarEvent (type: task)
    → content.deadline → normalizeEvent → CalendarEvent (type: content)
    → planning_items.target_date → normalizeEvent → (type: planning)
    → campaign start/end (Phase 08+) → (type: campaign)
    → calendar_events → (type: meeting | custom)
  → EventTypeFilter → visible EVENT_TYPE_CONFIG entries
  → MarketingCalendarView (Month/Week/Day/List) renders only selected types
```

---

## 6. Files Likely Affected

| File | Change | Reason |
|------|--------|--------|
| `src/app/(dashboard)/workspace/[id]/calendar/page.tsx` | MODIFY | Rename title, integrate new components |
| `src/components/CalendarView.tsx` | MODIFY | Accept normalized event list, filters |
| `src/components/CalendarEventContent.tsx` | MODIFY | Type-aware rendering |
| `src/lib/actions/calendar.ts` | MODIFY | Aggregate query + new manual-event actions |
| `src/components/Sidebar.tsx` | MODIFY | Label → "Marketing Calendar" |

## 7. Files To Create

| File | Description |
|------|-------------|
| `src/lib/calendar/events.ts` | Normalization + querying |
| `src/lib/calendar/types.ts` | Event types + config |
| `src/components/calendar/MarketingCalendarEvent.tsx` | Unified event rendering |
| `src/components/calendar/EventTypeFilter.tsx` | Filter component |
| `src/components/calendar/EventDetailsModal.tsx` | Details modal |
| `src/components/calendar/CreateEventModal.tsx` | Create any event type (manual) |
| `src/components/calendar/EditEventModal.tsx` | Edit manual events |
| `src/components/calendar/EventTypeLegend.tsx` | Legend for colors/icons |
| `src/app/(dashboard)/workspace/[id]/calendar/page.tsx` | Workspace-scoped calendar route (final location) |

## 8. Files To Remove

**None** — the old `(dashboard)/calendar` route may be removed after the workspace-scoped route is confirmed (keep a redirect for safety).

---

## 9. Exit Gate — Gate to Next Phase

**Gate to Phase 08 & 09:** Phase 06 must be complete and *already rendering* campaign `start_date`/`end_date` (ready to light up when Phase 08 lands) before Phase 09 starts. No build may begin Phase 09 until:

- [ ] Marketing Calendar renders all supported event types (task deadline, content deadline, custom/meeting; campaign/strategy/planning types ready for Phase 07/08 data).
- [ ] Publishing events hidden from the UI; publishing data preserved.
- [ ] Workspace isolation verified — no cross-workspace event leakage.
- [ ] Permission matrix enforced on all calendar actions.
- [ ] All phases 01–05 regression tests pass.

---

## 10. Migration / Compatibility Considerations

### Backward Compatibility
1. Existing calendar events remain; old `calendar` route redirects to `/workspace/[id]/calendar`.
2. Publishing data retained in DB; UI hides all publish/schedule UI.
3. FullCalendar views, sharing, and event rendering preserved.

### Rollback Plan
1. Revert `calendar_events` table (drop table, restore manual-event queries).
2. Revert calendar page to previous implementation.
3. Revert `getCalendarEvents` aggregation.

### Feature Flag
```
NEXT_PUBLIC_NEW_CALENDAR=true
```

---

## 10. Files To Create (final route summary)

See §7 above.

---

## 11. Testing Plan (summary — full details in `03-testing-and-acceptance.md`)

- **Unit:** normalization, event type config, filter logic.
- **Integration:** calendar + tasks/content/strategy-planning/campaigns integration.
- **E2E:** all types visible, filters, details, create/edit manual events.
- **Permission:** full matrix (above).
- **Workspace isolation:** no cross-workspace events.
- **Regression:** existing calendar features, existing publishing data untouched.

---

## 12. Acceptance Criteria (full checklists in `03-testing-and-acceptance.md`)

- Marketing Calendar renamed and routes under `/workspace/[id]/calendar`.
- All event types visible with colors/icons; task deadlines + content deadlines shown (NOT publish dates).
- Manual events (meeting/custom) CRUD via `calendar_events`.
- Filters persist; detail modal; all views (Month/Week/Day/List).
- Publishing UI hidden everywhere; data preserved.
- Permission matrix enforced; workspace isolation verified.

---

*Document Version: 1.0*
*Last Updated: August 8, 2026*
*Status: Ready for Implementation*