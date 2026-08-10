# Phase 06 — Marketing Calendar

---

## Objective

Transform the Calendar into the **Marketing Calendar** — the central planning surface for all marketing work. It is **NOT** a publishing/scheduling calendar. It answers "What is planned for this workspace on each day?" not "What will be published?".

---

## Why This Phase Exists

### Current Problem
The current Calendar is **publishing-centric**:
1. **Only shows content events** tied to `scheduled_at` (publication scheduling)
2. **Limited event types** — no tasks, campaigns, strategy, planning items, meetings, or holidays
3. **Publishing UI** — implies automatic publishing to social platforms
4. **Missing planning primitives** — no way to plan content without scheduling publication
5. **View switching bug** — Month/Week/Day controls do not reliably change the rendered view
6. **No holiday context** — no visibility into public holidays that affect marketing planning

This doesn't align with the MVP direction where the calendar should be a **planning-first, unified view of all marketing work**.

### Solution
Transform Calendar into **Marketing Calendar** with:

1. **Planning-Only Semantics**
   - Content has `planned_at` (date + optional time) for calendar placement
   - `planned_at` is **independent** of workflow status
   - `planned_at` does **NOT** trigger publishing, social accounts, Postiz, or queues
   - Legacy `scheduled_at`/`published_at` preserved for future publishing (Phase N)

2. **Unified Event System**
   - Normalized event model for all marketing entities
   - Query events from: Content, Tasks, Campaigns, Strategy, Planning, Meetings, Custom events, Holidays
   - Strict workspace isolation and permission checks

3. **Enhanced UI**
   - Event type filters with consistent icons/colors
   - Event details (type, title, date/time, status, assignee, source, description)
   - Empty-day "+" affordance for quick Content/Task creation with date prefilled
   - Holiday country selector with flag display

4. **Past-Date Protection**
   - Cannot drag events into the past
   - Cannot create events in the past via calendar
   - Today is **not** considered past
   - Server-side validation enforces this (not just frontend)

5. **Fixed View Switching**
   - Month → Week → Day actually changes the calendar rendering
   - No state mismatch between UI controls, calendar library, and internal state

6. **Premium Visual Design**
   - Compact but comfortable spacing
   - Strong information hierarchy
   - Consistent iconography
   - Subtle teal accent
   - No unnecessary scrolling or nested scroll containers

---

## Current State

### What Exists Today

| Component | Status | Location | Notes |
|-----------|--------|----------|-------|
| Calendar Page | ✅ Implemented | `src/app/(dashboard)/calendar/page.tsx` | FullCalendar integration |
| Calendar View | ✅ Implemented | `src/components/CalendarView.tsx` | Month/Week/Day views |
| Calendar Event Content | ✅ Implemented | `src/components/CalendarEventContent.tsx` | Event rendering |
| Calendar Share | ✅ Implemented | `src/app/share/calendar/[slug]/page.tsx` | Public sharing |
| Calendar Actions | ✅ Implemented | `src/lib/actions/content.ts` | `getScheduledContent` (currently `scheduled_at`-based) |
| Publishing Gating | ✅ Implemented | `canPublish` flag | Plan-based |

### Current Event Types
- Content events (via `scheduled_at` — publishing-era)
- Publishing queue items

### Current Gaps
- No `planned_at` on Content
- No Tasks on calendar
- No Campaign milestones on calendar
- No Strategy milestones on calendar
- No Planning items on calendar
- No Meetings on calendar
- No Custom events on calendar
- No Holidays on calendar
- View switching bug (Month/Week/Day mismatch)
- No empty-day quick-create
- No past-date protection
- Publishing semantics mixed with planning

---

## Target State

### What Should Exist After This Phase

1. **Marketing Calendar (Planning-First)**
   - Renamed from "Calendar" to "Marketing Calendar" (UI + routes)
   - Shows **all** marketing event types in a unified view
   - **Planning only** — no publishing/scheduling behavior

2. **Event Types**
   - **Content Events**: Content with `planned_at` (date + optional time)
   - **Task Events**: Task due dates / deadlines
   - **Campaign Events**: Campaign start/end dates, milestones
   - **Strategy Events**: Strategy milestones / deadlines
   - **Planning Events**: Planning item target dates
   - **Meeting Events**: User-created meetings
   - **Custom Events**: User-created important marketing dates
   - **Holiday Events**: Public holidays for selected country

3. **Event Data Model**
   - Normalized event structure for all types
   - Event type identifier (`content` | `task` | `campaign` | `strategy` | `planning` | `meeting` | `custom` | `holiday`)
   - Event source (table + ID) for navigation back to source
   - Event title, date/time, description, color, icon, assignee, status

4. **Calendar Features**
   - Event type filters (toggle on/off, persisted)
   - Event type colors + icons (visual distinction)
   - Event details (click → type, title, date/time, status, assignee, source, description)
   - Event creation via calendar (Content or Task with date prefilled)
   - Empty-day "+" affordance on hover
   - Drag-and-drop rescheduling (future dates only)
   - Past-date protection (client + server)
   - All calendar views (Month, Week, Day) working correctly
   - Holiday country selector with flag

5. **Hidden Publishing UI**
   - Publishing events remain in database (`scheduled_at`, `published_at`, etc.)
   - Publishing-specific UI **completely hidden** from Marketing Calendar
   - Future publishing features can consume `planned_at` content later

---

## Scope

### Included in Phase 06

| Item | Description | Type |
|------|-------------|------|
| Content Planned Date | Add `planned_at TIMESTAMPTZ` to `content` table; backfill from `scheduled_at` | MIGRATION |
| Event Normalization | Normalize all event sources into unified `CalendarEvent` | NEW |
| Event Query | `getCalendarEvents(workspaceId, dateRange, filters)` aggregates all sources | NEW |
| Event Type Config | Colors, icons, labels for all 8 event types | NEW |
| MarketingCalendarView | FullCalendar wrapper over normalized events | MODIFY |
| Event Filters | Toggle event types on/off with persistence | NEW |
| Empty-Day Quick Create | "+" on hover → Content or Task with date prefilled | NEW |
| Drag & Drop Rescheduling | Move events via drag; server rejects past dates | MODIFY |
| View Switching Fix | Month ↔ Week ↔ Day actually changes rendering | MODIFY |
| Holiday System | Country selector, holiday data source, holiday events | NEW |
| Event Details | Click event → type/title/date/time/status/assignee/source/description | MODIFY |
| Publishing UI Removal | Hide all publishing-specific elements from calendar | MODIFY |

### Out of Scope

| Item | Description | Why |
|------|-------------|-----|
| Calendar Sharing | Public calendar sharing | Already exists (keep as-is) |
| Calendar Sync | External calendar sync (Google/Outlook) | DEFER (nice-to-have) |
| Recurring Events | Repeating events | DEFER (nice-to-have) |
| Calendar Notifications | Event reminders | DEFER (Phase 03 covers notifications) |
| Automatic Publishing | Publish to social platforms | DEFER (explicitly out of scope) |
| Postiz Integration | Publishing execution | DEFER (explicitly out of scope) |

---

## Dependencies

### Required Before This Phase
- Phase 01 (Workspace Entry) — Entry flow must be complete
- Phase 02 (Workspace Shell) — Workspace layout must exist
- Phase 04 (Tasks) — Task module must be implemented (for task events)
- Phase 05 (Content) — Content workflow must be implemented (for content events)

### Can Run in Parallel With
- Phase 07 (Strategy + Planning) — Can start if Phase 04 and 05 are underway
- Phase 08 (Campaigns) — Can start if Phase 04 and 05 are underway

### Blocks Next Phase
- Phase 09 (Analytics) can use calendar data for planning insights

---

## Risks

### Technical Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Complex event aggregation across 8 sources | High | Start with Content + Tasks, add others incrementally |
| Performance with many events across workspaces | Medium | Query scoped by workspace + date range; lazy load |
| Event normalization complexity | Medium | Keep event structure minimal; use discriminated union |
| Calendar library limitations (FullCalendar) | Medium | Verify FullCalendar supports all needs before deep integration |
| Holiday data source reliability | Medium | Use established library (e.g., `date-holidays`, `holidayapi`) with fallback |
| View-state synchronization bugs | Medium | Single source of truth for view state; no duplication |

### Product Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Calendar feels cluttered with 8 event types | Medium | Good filters (default to Content + Tasks + Holidays), clear visual hierarchy |
| Users confused by planning vs publishing | Medium | Clear terminology ("Planned date" not "Publish date"), onboarding hints |
| Past-date protection too restrictive | Low | Today is allowed; only strict past rejected; clear error messages |

---

## Definition of Done

### Functional Requirements
- [ ] Calendar renamed to "Marketing Calendar" everywhere (sidebar, page header, breadcrumbs)
- [ ] Route remains under workspace shell (`/workspace/[id]/calendar`)
- [ ] Content has `planned_at` (date + optional time) and appears on calendar
- [ ] `planned_at` is independent of workflow status and does NOT trigger publishing
- [ ] All 8 event types supported: Content, Task, Campaign, Strategy, Planning, Meeting, Custom, Holiday
- [ ] Events are workspace-scoped; RLS enforces isolation
- [ ] Event type filters work and persist
- [ ] Event details modal shows type/title/date/time/status/assignee/source/description
- [ ] Empty calendar days show "+" on hover
- [ ] "+" opens quick-create: Add Content (prefills `planned_at`) or Add Task (prefills due date)
- [ ] Drag-and-drop rescheduling works for future dates
- [ ] Past-date rescheduling blocked (client + server); original position preserved on rejection
- [ ] Month ↔ Week ↔ Day switching works correctly with no state mismatch
- [ ] Holiday country selector with flag display; holidays render as distinct event type
- [ ] Holiday data supports 2026, 2027, and future years via maintainable source
- [ ] Publishing UI completely hidden from Marketing Calendar
- [ ] Publishing data (`scheduled_at`, `published_at`, etc.) preserved in database

### Non-Functional Requirements
- [ ] All static analysis passes (ESLint, TypeScript)
- [ ] All existing tests still pass
- [ ] No regressions in existing functionality
- [ ] Performance maintained or improved (date-range-scoped queries)
- [ ] Mobile responsive
- [ ] Accessible
- [ ] No unnecessary nested scrolling
- [ ] Premium SaaS visual design (compact, hierarchical, consistent)

### Acceptance Criteria

#### User Stories
1. **As a Manager, I want to see all marketing work in one calendar so I can track everything**
   - [ ] I can see Content planned dates in the calendar
   - [ ] I can see Task deadlines in the calendar
   - [ ] I can see Campaign milestones in the calendar
   - [ ] I can see Strategy milestones in the calendar
   - [ ] I can see Planning item dates in the calendar
   - [ ] I can see Meetings in the calendar
   - [ ] I can see Custom events in the calendar
   - [ ] I can see Holidays in the calendar

2. **As a User, I want to filter the calendar by event type so I can focus on what matters**
   - [ ] I can toggle event types on/off
   - [ ] Only selected event types are shown
   - [ ] Filter preferences persist across sessions

3. **As a User, I want to create content or tasks directly from the calendar so I can plan quickly**
   - [ ] Empty days show "+" on hover
   - [ ] Clicking "+" lets me choose Add Content or Add Task
   - [ ] Selected date is prefilled as `planned_at` (Content) or due date (Task)
   - [ ] Navigation goes to the appropriate creation flow

4. **As a User, I want to reschedule events via drag-and-drop so I can adjust plans easily**
   - [ ] I can drag Content/Task/Meeting/Custom events to new dates
   - [ ] I cannot drag events into the past
   - [ ] Today is allowed as a destination
   - [ ] Past-date attempts are rejected with a clear toast
   - [ ] Original position is preserved after rejection

5. **As a User, I want to see holidays on the calendar so I can plan around them**
   - [ ] I can select a country from a compact popover
   - [ ] Country flag and name are displayed when selected
   - [ ] Holidays for the selected country appear on the calendar
   - [ ] Holidays are visually distinct (neutral/golden treatment, holiday icon)
   - [ ] Holidays are not editable like workspace events
   - [ ] Switching calendar year updates holiday data automatically

6. **As a User, I want to see event details so I understand what each event is**
   - [ ] Clicking an event shows a details interaction
   - [ ] I can see event type, title, date/time, status, assignee, source, description
   - [ ] Clear navigation to the source item (Content/Task/Campaign/etc.)

7. **As a User, I want to switch between Month/Week/Day views so I can see the right level of detail**
   - [ ] Month view shows all days with event indicators
   - [ ] Week view shows a 7-day layout with time positioning
   - [ ] Day view shows the selected day's events clearly
   - [ ] Switching views actually changes the rendering
   - [ ] No mismatch between UI controls and rendered view

---

## Expected Result

After this phase, users will have:

1. **Unified Marketing Calendar**
   - Single view of all marketing work (Content, Tasks, Campaigns, Strategy, Planning, Meetings, Custom, Holidays)
   - Planning-first semantics — no publishing implied
   - Workspace-scoped with strict isolation

2. **Flexible Planning**
   - Content can have a planned date without scheduling publication
   - Quick creation from empty calendar days
   - Drag-and-drop rescheduling with past-date protection
   - Holiday context for planning

3. **Clear Visual Hierarchy**
   - Event type colors and icons
   - Easy to distinguish all 8 event types at a glance
   - Premium SaaS design language

4. **Robust Foundation**
   - Normalized event model ready for future modules
   - Publishing data preserved for future phases
   - No regressions in existing functionality

---

## Files Likely Affected

| File | Change | Reason |
|------|--------|--------|
| `src/app/workspace/[id]/calendar/page.tsx` | MODIFY | Rename to Marketing Calendar, integrate filters/holidays |
| `src/components/CalendarView.tsx` | MODIFY | Support normalized events, all 8 types, past-date protection |
| `src/components/CalendarEventContent.tsx` | MODIFY | Type-aware rendering with colors/icons |
| `src/components/CalendarPostDrawer.tsx` | MODIFY | Show planned date, not scheduled/published |
| `src/lib/calendar-utils.ts` | MODIFY | Add `formatPlannedDate`, update `contentToEvent` to use `planned_at` |
| `src/lib/actions/content.ts` | MODIFY | Rename `getScheduledContent` → `getPlannedContent`; add `planned_at` support |
| `src/types/index.ts` | MODIFY | Add `Content.planned_at` |
| `src/components/content-library/PostCard.tsx` | MODIFY | Show planned date on cards |
| `src/components/post-studio/PostStudio.tsx` | MODIFY | Add `plannedAt` state and save handler |
| `src/components/post-studio/StudioAssignmentPanel.tsx` | MODIFY | Add PlannedDateField as 3rd grid cell |

---

## Files to Create

| File | Description | Notes |
|------|-------------|-------|
| `src/lib/calendar/events.ts` | Event normalization + unified event type | Normalizes Content/Task/Campaign/Strategy/Planning/Meeting/Custom/Holiday |
| `src/lib/calendar/types.ts` | Calendar event types + config | `CalendarEvent`, `CalendarEventType`, `EVENT_TYPE_CONFIG` |
| `src/lib/calendar/holidays.ts` | Holiday data fetching + country config | Uses maintainable holiday library/data source |
| `src/components/calendar/EventTypeFilter.tsx` | Event type filter chips | Toggle 8 event types on/off |
| `src/components/calendar/EventDetailsModal.tsx` | Event details display | Type/title/date/time/status/assignee/source/description |
| `src/components/calendar/HolidaySelector.tsx` | Country selector popover | Compact, with flag display |
| `src/components/calendar/EmptyDayOverlay.tsx` | "+" affordance on empty days | Minimal, elegant, on-hover |
| `src/components/calendar/QuickCreatePopover.tsx` | Quick create: Content or Task | Prefills selected date |
| `src/components/post-studio/PlannedDateField.tsx` | Compact planned-date control | Popover with date+time inputs |
| `supabase/migrations/0059_content_planned_date.sql` | Add `planned_at` column | Backfill from `scheduled_at` |

---

## Database Changes

### Migration: Content Planned Date

```sql
-- 0059: Content planned date — planning-only calendar field
-- planned_at drives the Marketing Calendar; publishing pipeline keeps using scheduled_at.
-- Run in Supabase SQL editor.

ALTER TABLE public.content
  ADD COLUMN IF NOT EXISTS planned_at TIMESTAMPTZ;

-- Preserve existing calendar entries: previously scheduled content becomes planned.
UPDATE public.content
  SET planned_at = scheduled_at
  WHERE planned_at IS NULL AND scheduled_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS content_planned_at_idx
  ON public.content (workspace_id, planned_at)
  WHERE planned_at IS NOT NULL AND deleted_at IS NULL;
```

> **Note:** This migration intentionally preserves `scheduled_at` for future publishing phases. The Marketing Calendar uses `planned_at`; publishing modules (when built) may use `scheduled_at`.

### Future Tables (if needed)

A `calendar_events` table for manual events (meetings, custom) may be added if the existing modules cannot cover all use cases. However, **prefer storing meetings in a dedicated `meetings` table and custom events in `custom_events`** to keep the model clean. If a unified table is needed:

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
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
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

DROP POLICY IF EXISTS "Editors can manage calendar events" ON public.calendar_events;
CREATE POLICY "Editors can manage calendar events" ON public.calendar_events
  FOR ALL
  USING (public.user_has_workspace_access(workspace_id, 'editor'))
  WITH CHECK (public.user_has_workspace_access(workspace_id, 'editor'));
```

> **Decision:** Only create `calendar_events` if Meetings/Custom cannot be stored in dedicated tables. Prefer dedicated tables for better data modeling.

---

## Migration / Compatibility Considerations

### Backward Compatibility
1. **Existing Calendar** — All existing calendar functionality preserved; only the data source changes from `scheduled_at` to `planned_at` for Content.
2. **Existing Content** — `planned_at` backfilled from `scheduled_at`; no data loss.
3. **Publishing Data** — `scheduled_at`, `published_at`, and publishing-related columns remain untouched in the database. They are simply not used by the Marketing Calendar.
4. **Old Routes** — `/calendar` and `/share/calendar` routes remain functional (they use the same underlying data).

### Rollback Plan
1. Revert `content.planned_at` column (drop column; content events disappear from calendar).
2. Revert calendar queries to use `scheduled_at` for Content.
3. Revert UI to show publishing-era labels.

### Feature Flag
Consider adding a feature flag to toggle the new planning-first calendar:

```typescript
// In .env
NEXT_PUBLIC_PLANNING_CALENDAR=true

// In code
const usePlanningCalendar = process.env.NEXT_PUBLIC_PLANNING_CALENDAR === 'true'
```

---

## Testing Strategy

- **Unit:** Event normalization, holiday data fetching, date formatting, past-date validation
- **Integration:** Calendar + Content/Tasks/Campaigns/Strategy/Planning integration; holiday country switching
- **E2E:** All 8 event types visible; filters; empty-day quick create; drag-and-drop with past-date rejection; Month/Week/Day switching; holiday selection
- **Permission:** Full matrix enforcement on all calendar actions
- **Workspace Isolation:** No cross-workspace event leakage
- **Regression:** Existing calendar features, existing publishing data untouched

---

*Document Version: 2.0*
*Last Updated: August 10, 2026*
*Status: Ready for Implementation*
