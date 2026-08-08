# Phase 06 — Marketing Calendar

---

## Objective

Expand the **Calendar** to support **all marketing event types**, not just publishing. Transform it into a true **Marketing Calendar** that shows deadlines, milestones, and events from across all modules.

---

## Why This Phase Exists

### Current Problem
The current Calendar is **publishing-centric**:
1. **Only shows content events** - Scheduled posts
2. **Tied to publishing** - Only valuable when publishing
3. **Limited event types** - No tasks, campaigns, strategy, etc.
4. **Publishing UI** - Schedule picker, publish buttons

This doesn't align with the new MVP direction where the calendar should be a **unified view of all marketing work**.

### Solution
Transform Calendar into **Marketing Calendar** with:
1. **Multiple Event Types**
   - Task deadlines
   - Content deadlines (separate from publishing)
   - Campaign milestones (start, end, key dates)
   - Strategy milestones
   - Planning milestones
   - Meetings
   - Important marketing dates

2. **Unified Event System**
   - Query events from multiple tables (tasks, content, campaigns, strategy, planning_items)
   - Normalize event data for display
   - Support all event types in calendar views

3. **Enhanced UI**
   - Event type filters
   - Event type colors/icons
   - Event details (type, title, date, assignee)
   - Event creation for all types

4. **Hidden Publishing UI**
   - Keep publishing data for future
   - Hide publishing-specific UI elements

---

## Current State

### What Exists Today

| Component | Status | Location | Notes |
|-----------|--------|----------|-------|
| Calendar Page | ✅ Implemented | `src/app/(dashboard)/calendar/page.tsx` | FullCalendar integration |
| Calendar View | ✅ Implemented | `src/components/CalendarView.tsx` | Month/Week/Day views |
| Calendar Event Content | ✅ Implemented | `src/components/CalendarEventContent.tsx` | Event rendering |
| Calendar Share | ✅ Implemented | `src/app/share/calendar/[slug]/page.tsx` | Public sharing |
| Calendar Actions | ✅ Implemented | `src/lib/actions/calendar.ts` | Event queries |
| Publishing Gating | ✅ Implemented | `canPublish` flag | Plan-based |

### Current Event Types
- Content events (scheduled posts)
- Publishing queue items

---

## Target State

### What Should Exist After This Phase

1. **Marketing Calendar**
   - Renamed from "Calendar" to "Marketing Calendar"
   - Shows all marketing event types
   - Unified view of work across modules

2. **Event Types**
   - **Task Events**: Task due dates, deadlines
   - **Content Events**: Content deadlines (not publishing dates)
   - **Campaign Events**: Campaign start/end dates, milestones
   - **Strategy Events**: Strategy deadlines, milestones
   - **Planning Events**: Planning item deadlines, milestones
   - **Meeting Events**: User-created meetings
   - **Custom Events**: Important marketing dates

3. **Event Data Model**
   - Normalized event structure for all types
   - Event type identifier
   - Event source (table, ID)
   - Event title, date, description
   - Event color (by type)
   - Event icon (by type)

4. **Calendar Features**
   - Event type filters (toggle event types on/off)
   - Event type colors (visual distinction)
   - Event type icons (visual indicators)
   - Event details (click to see more)
   - Event creation (create any event type)
   - Event editing (edit any event type)
   - All calendar views (Month, Week, Day, List)

5. **Hidden Publishing UI**
   - Publishing events still in database
   - Publishing-specific UI hidden from calendar

---

## Scope

### Included in Phase 06

| Item | Description | Type |
|------|-------------|------|
| Calendar Rename | "Calendar" → "Marketing Calendar" | RENAME |
| Event Type System | Support multiple event types | NEW |
| Event Normalization | Normalize events from all sources | NEW |
| Event Query | Query events from multiple tables | NEW |
| Event Type Filters | Filter by event type | NEW |
| Event Type Styling | Colors and icons by type | NEW |
| Event Details | Show event details | NEW |
| Event Creation | Create any event type | NEW |
| Event Editing | Edit any event type | NEW |
| Publishing UI Removal | Hide publishing elements | MODIFY |

### Out of Scope

| Item | Description | Why |
|------|-------------|-----|
| Calendar Sharing | Public calendar sharing | Already exists |
| Calendar Sync | External calendar sync | DEFER (nice-to-have) |
| Recurring Events | Repeating events | DEFER (nice-to-have) |
| Calendar Notifications | Event reminders | DEFER (Phase 03 covers notifications) |

---

## Dependencies

### Required Before This Phase
- Phase 01 (Workspace Entry) - Entry flow must be complete
- Phase 02 (Workspace Shell) - Workspace layout must exist
- Phase 04 (Tasks) - Task module must be implemented (for task events)
- Phase 05 (Content) - Content workflow must be implemented (for content events)

### Can Run in Parallel With
- Phase 07 (Strategy + Planning) - Can start if Phase 04 and 05 are underway
- Phase 08 (Campaigns) - Can start if Phase 04 and 05 are underway

### Blocks Next Phase
- Phase 09 (Analytics) can use calendar data

---

## Risks

### Technical Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Complex event aggregation | High | Start with simple queries, optimize later |
| Performance with many events | Medium | Implement pagination, lazy loading |
| Event normalization complexity | Medium | Keep event structure simple |
| Calendar library limitations | Medium | Verify FullCalendar supports all needs |

### Product Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Calendar feels cluttered | Medium | Good filters, clear visual hierarchy |
| Users confused by new event types | Medium | Clear labels, onboarding hints |

---

## Definition of Done

### Functional Requirements
- [ ] Calendar is renamed to "Marketing Calendar"
- [ ] All event types are supported (Tasks, Content, Campaigns, Strategy, Planning, Meetings)
- [ ] Events are queried from all relevant tables
- [ ] Event normalization works (all events have same structure)
- [ ] Event type filters work (toggle event types on/off)
- [ ] Event type styling works (colors and icons by type)
- [ ] Event details work (click to see more information)
- [ ] Event creation works for all types
- [ ] Event editing works for all types
- [ ] All calendar views work (Month, Week, Day, List)
- [ ] Publishing UI is hidden
- [ ] All existing calendar functionality still works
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
1. **As a Manager, I want to see all marketing deadlines in one calendar so I can track everything**
   - [ ] I can see task deadlines in the calendar
   - [ ] I can see content deadlines in the calendar
   - [ ] I can see campaign milestones in the calendar
   - [ ] I can see strategy deadlines in the calendar
   - [ ] I can see planning milestones in the calendar

2. **As a User, I want to filter the calendar by event type so I can focus on what matters**
   - [ ] I can toggle event types on/off
   - [ ] Only selected event types are shown
   - [ ] I can save my filter preferences

3. **As a User, I want to create calendar events for meetings and important dates so I can track everything**
   - [ ] I can create meeting events
   - [ ] I can create custom events
   - [ ] I can set event dates, times, descriptions
   - [ ] Events appear in the calendar

4. **As a User, I want to see event details so I understand what each event is**
   - [ ] I can click on an event to see details
   - [ ] I can see event type, title, date, description
   - [ ] I can see who the event is assigned to (if applicable)

---

## Expected Result

After this phase, users will have:

1. **Unified Marketing Calendar**
   - Single view of all marketing work
   - Deadlines, milestones, events all together
   - No dependency on publishing

2. **Flexible Event Management**
   - Multiple event types
   - Event type filters
   - Event creation for all types

3. **Clear Visual Hierarchy**
   - Event type colors
   - Event type icons
   - Easy to distinguish event types

---

## Files Likely Affected

| File | Change | Reason |
|------|--------|--------|
| `src/app/(dashboard)/calendar/page.tsx` | MODIFY | Rename to Marketing Calendar, update event types |
| `src/components/CalendarView.tsx` | MODIFY | Support multiple event types |
| `src/components/CalendarEventContent.tsx` | MODIFY | Update for new event types |
| `src/lib/actions/calendar.ts` | MODIFY | Query events from multiple tables |

---

## Files to Create

| File | Description | Notes |
|------|-------------|-------|
| `src/lib/calendar/events.ts` | Event utilities | Normalization, querying |
| `src/lib/calendar/types.ts` | Event types | Type definitions |
| `src/components/calendar/MarketingCalendarEvent.tsx` | Event component | Unified event rendering |
| `src/components/calendar/EventTypeFilter.tsx` | Filter component | Event type filters |
| `src/components/calendar/EventDetailsModal.tsx` | Details modal | Event details display |
| `src/components/calendar/CreateEventModal.tsx` | Create modal | Create any event type |
| `src/components/calendar/EditEventModal.tsx` | Edit modal | Edit any event type |

---

## Database Changes

### New Tables

```sql
-- Calendar events table (optional - for non-content events)
-- If we want to support manual events (meetings, custom dates)
-- that aren't tied to other modules

CREATE TABLE IF NOT EXISTS public.calendar_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (event_type IN ('meeting', 'custom', 'milestone')),
  title TEXT NOT NULL,
  description TEXT,
  start_date TIMESTAMPTZ NOT NULL,
  end_date TIMESTAMPTZ,
  all_day BOOLEAN NOT NULL DEFAULT false,
  color TEXT,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

-- Indexes
CREATE INDEX IF NOT EXISTS calendar_events_workspace_idx ON public.calendar_events (workspace_id);
CREATE INDEX IF NOT EXISTS calendar_events_date_idx ON public.calendar_events (workspace_id, start_date);
CREATE INDEX IF NOT EXISTS calendar_events_deleted_idx ON public.calendar_events (deleted_at);

-- RLS Policies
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

### Event Type Definitions

```typescript
// src/lib/calendar/types.ts
export type CalendarEventType = 
  | 'task'
  | 'content'
  | 'campaign'
  | 'strategy'
  | 'planning'
  | 'meeting'
  | 'custom'

export interface CalendarEvent {
  id: string
  type: CalendarEventType
  title: string
  startDate: string
  endDate: string | null
  allDay: boolean
  color: string
  icon: React.ComponentType
  sourceId: string | null  // ID in source table
  sourceTable: string | null  // Source table name
  assignee: { id: string; name: string; avatar: string } | null
  description: string | null
}

export const EVENT_TYPE_CONFIG: Record<CalendarEventType, {
  color: string
  icon: React.ComponentType
  label: string
}> = {
  task: { color: '#3b82f6', icon: ClipboardList, label: 'Task' },
  content: { color: '#8b5cf6', icon: FileText, label: 'Content' },
  campaign: { color: '#10b981', icon: Target, label: 'Campaign' },
  strategy: { color: '#f59e0b', icon: Lightbulb, label: 'Strategy' },
  planning: { color: '#ef4444', icon: Calendar, label: 'Planning' },
  meeting: { color: '#6b7280', icon: Users, label: 'Meeting' },
  custom: { color: '#9ca3af', icon: Flag, label: 'Custom' },
}
```

---

## Migration / Compatibility Considerations

### Backward Compatibility
1. **Existing Calendar** - Keep all existing functionality
2. **Existing Events** - Content events still work
3. **Publishing Data** - Keep in database, hide from UI

### Rollback Plan
If issues arise:
1. Revert calendar changes
2. Revert event type changes
3. All changes are isolated to specific files

### Feature Flag
Consider adding a feature flag to toggle the new calendar:
```typescript
// In .env
NEXT_PUBLIC_NEW_CALENDAR=true

// In code
const useNewCalendar = process.env.NEXT_PUBLIC_NEW_CALENDAR === 'true'
```

---

## Testing Strategy

### Unit Tests
- Test event normalization
- Test event type configuration
- Test calendar utilities

### Integration Tests
- Test calendar + tasks integration
- Test calendar + content integration
- Test calendar + campaigns integration
- Test calendar + strategy integration
- Test calendar + planning integration

### E2E Tests
- Test calendar with all event types
- Test event type filters
- Test event creation
- Test event editing
- Test all calendar views

### Permission Tests
- Test calendar access control
- Test event creation permissions
- Test event editing permissions

### Workspace Isolation Tests
- Test that calendar events are workspace-scoped
- Test that users only see their workspace's events

### Regression Tests
- Test all existing calendar functionality still works

---

*Document Version: 1.0*
*Last Updated: August 8, 2026*
*Status: Ready for Implementation*
