# Phase 06 — Marketing Calendar — Implementation Plan

---

## Overview

This phase transforms the current publishing-centric **Calendar** into the **Marketing Calendar** — a unified, workspace-scoped view of all marketing work that provides value **without any publishing or scheduling**. It aggregates events from Content (Phase 05), Tasks (Phase 04), and future modules (Campaigns Phase 08, Strategy & Planning Phase 07), plus manually created meetings/custom events and public holidays.

**Guiding rules for this phase:**
- Only the three roles exist: `admin` (org owner), `manager` (workspace leader), `employee` (assigned work only)
- The Marketing Calendar lives under the workspace shell at `/workspace/[id]/calendar`. No publishing/scheduling routes are ever added in the MVP — Publishing remains **DEFERRED**
- Content **planned dates** (`content.planned_at`) and Task **due dates** (`tasks.due_date`) appear as events
- Publishing events remain in the database but their UI is **completely hidden**; `scheduled_at`/`published_at`/`scheduled` status data is preserved untouched
- All calendar data is workspace-scoped; RLS enforces isolation between workspaces
- **Planning is NOT publishing** — the calendar is for coordination, not execution

---

## 1. Analysis — Current Project State

Before implementation, inspect the current codebase to determine:

1. **What already exists:**
   - FullCalendar integration in `CalendarView.tsx`
   - Existing event rendering (`CalendarEventContent.tsx`)
   - Current Content table schema (does `planned_at` exist? does `deadline` exist?)
   - Current Tasks table schema (does `due_date` exist?)
   - Current Campaigns/Strategy/Planning schemas (for future hooks)
   - How calendar events are currently normalized (if at all)
   - How FullCalendar is configured (plugins, views, editable, datesSet, etc.)
   - Current view-state management (where Month/Week/Day is stored)
   - Existing permission/RLS patterns

2. **Phase 05 changes:**
   - Content workflow statuses and fields
   - Any existing `planned_at` or similar planning field
   - Studio UI layout (for adding planned-date control)

3. **Phase 04 changes:**
   - Tasks module schema (due_date field)
   - Task statuses

4. **Calendar-specific:**
   - Does drag-and-drop already exist?
   - Does eventDrop already update a date field?
   - What field does it update currently (`scheduled_at`)?
   - Are there existing event-type filters?

5. **Holiday support:**
   - Is there an existing holiday library or data source?
   - If not, choose a maintainable approach (e.g., `date-holidays` npm package, or a curated JSON dataset for target countries)

**Decision:** Only proceed with implementation after this analysis is complete. Do not rebuild what already works.

---

## 2. Frontend Changes

### Routes

| Route | Component | File | Notes |
|-------|-----------|------|-------|
| `/workspace/[id]/calendar` | Marketing Calendar Page | `src/app/workspace/[id]/calendar/page.tsx` | MODIFY — rename title to "Marketing Calendar", add holiday selector |
| `/share/calendar/[slug]` | Public share page | `src/app/share/calendar/[slug]/page.tsx` | MODIFY — keep existing; ensure it uses the same normalized event model |

> **Note:** The existing `(dashboard)/calendar` route may remain as a legacy entry point (redirects to workspace-scoped route) or be removed. Prefer keeping workspace-scoped route only.

### Pages

| Page | Change | File | Notes |
|------|--------|------|-------|
| Marketing Calendar page | MODIFY | `src/app/workspace/[id]/calendar/page.tsx` | Integrate `MarketingCalendarView`, `EventTypeFilter`, `HolidaySelector` |

### Components

| Component | Change | File | Notes |
|-----------|--------|------|-------|
| CalendarView | MODIFY | `src/components/CalendarView.tsx` | Rename to `MarketingCalendarView` or modify in place; accept normalized `CalendarEvent[]`; support all 8 types; add past-date validation in `eventDrop`; fix view switching |
| CalendarEventContent | MODIFY | `src/components/CalendarEventContent.tsx` | Use normalized event model; render type-specific icons/colors |
| CalendarPostDrawer | MODIFY | `src/components/CalendarPostDrawer.tsx` | Show `planned_at` (not `scheduled_at`); relabel "Scheduled" → "Planned"; Move updates `planned_at` |
| StudioEditorPanel | MODIFY | `src/components/post-studio/StudioEditorPanel.tsx` | Add `assignmentSlot` for planned-date control (already exists via props) |
| StudioAssignmentPanel | MODIFY | `src/components/post-studio/StudioAssignmentPanel.tsx` | Add 3rd grid cell for `PlannedDateField`; grid-cols-3 below xl, flex-col at xl |
| PostCard | MODIFY | `src/components/content-library/PostCard.tsx` | Show planned date with 📅 icon; fallback to created-relative time |
| PostStudio | MODIFY | `src/components/post-studio/PostStudio.tsx` | Add `plannedAt` state + `handlePlannedAtChange` (immediate `updateContent` save) |

### New Components

| Component | File | Description |
|-----------|------|-------------|
| PlannedDateField | `src/components/post-studio/PlannedDateField.tsx` | Compact control: label + button; popover with date/time inputs; Save/Clear; disabled state |
| EventTypeFilter | `src/components/calendar/EventTypeFilter.tsx` | Toggle chips for 8 event types; persisted preference (localStorage) |
| EventDetailsModal | `src/components/calendar/EventDetailsModal.tsx` | Shows type/title/date/time/status/assignee/source/description; navigate to source |
| HolidaySelector | `src/components/calendar/HolidaySelector.tsx` | Compact popover: country search + flag; enable/disable; persisted selection |
| EmptyDayOverlay | `src/components/calendar/EmptyDayOverlay.tsx` | Minimal "+" on hover over empty calendar days |
| QuickCreatePopover | `src/components/calendar/QuickCreatePopover.tsx` | "Add Content" / "Add Task" with selected date prefilled |

### Navigation

Sidebar (inside workspace shell, Phase 02):
```
MARKETING
├── Calendar          →  Marketing Calendar   (RENAMED)
└── Content
```

---

## 3. Backend Changes

### Server Actions

#### Content Actions (`src/lib/actions/content.ts` — MODIFY)

| Action | Change | Permission | Notes |
|--------|--------|-----------|-------|
| `getPlannedContent(workspaceId, start, end)` | MODIFY | All workspace members | Renamed from `getScheduledContent`; queries `planned_at` instead of `scheduled_at` |
| `updateContent(id, updates)` | MODIFY | Content owner or manager | Accepts `planned_at` in updates; generic already |
| `duplicateContent(id)` | MODIFY | Manager | Reset `planned_at` to null for copy |

#### Calendar Actions (`src/lib/actions/calendar.ts` — NEW)

| Action | Change | Permission | Notes |
|--------|--------|-----------|-------|
| `getCalendarEvents(workspaceId, start, end, filters)` | NEW | All workspace members | Aggregates Content/Tasks/Campaigns/Strategy/Planning/Meetings/Custom/Holidays; scoped by date range |
| `getHolidays(country, year)` | NEW | All workspace members | Fetches holidays for country/year from data source |
| `createMeeting(workspaceId, data)` | NEW | Manager, Admin, Employee (own) | Creates meeting event |
| `updateMeeting(id, data)` | NEW | Creator or Manager | Updates meeting |
| `deleteMeeting(id)` | NEW | Creator or Manager | Soft delete |
| `createCustomEvent(workspaceId, data)` | NEW | Manager, Admin, Employee (own) | Creates custom event |
| `updateCustomEvent(id, data)` | NEW | Creator or Manager | Updates custom event |
| `deleteCustomEvent(id)` | NEW | Creator or Manager | Soft delete |

> **Note:** Campaign/Strategy/Planning actions hook into `getCalendarEvents` but their CRUD remains in their respective modules. Only Meetings/Custom events need new CRUD actions.

### Event Normalization (`src/lib/calendar/events.ts` — NEW)

```typescript
// src/lib/calendar/events.ts
import type { CalendarEvent, CalendarEventType } from '@/lib/calendar/types'

// Source event shapes (what we get from DB queries)
export interface TaskEventSource {
  type: 'task'
  id: string
  workspaceId: string
  sourceId: string
  title: string
  description: string | null
  date: string
  endDate: string | null
  assignee: { id: string; name: string; avatar: string } | null
}

export interface ContentEventSource {
  type: 'content'
  id: string
  workspaceId: string
  sourceId: string
  title: string
  caption: string
  date: string  // planned_at
  endDate: string | null
  assignee: { id: string; name: string; avatar: string } | null
  status: string
}

export interface CampaignEventSource {
  type: 'campaign'
  id: string
  workspaceId: string
  sourceId: string
  title: string
  date: string
  endDate: string | null
  assignee: null
}

export interface StrategyEventSource {
  type: 'strategy'
  id: string
  workspaceId: string
  sourceId: string
  title: string
  date: string
  endDate: string | null
  assignee: null
}

export interface PlanningEventSource {
  type: 'planning'
  id: string
  workspaceId: string
  sourceId: string
  title: string
  date: string
  endDate: string | null
  assignee: null
}

export interface MeetingEventSource {
  type: 'meeting'
  id: string
  workspaceId: string
  sourceId: string
  title: string
  description: string | null
  date: string
  endDate: string | null
  assignee: { id: string; name: string; avatar: string } | null
}

export interface CustomEventSource {
  type: 'custom'
  id: string
  workspaceId: string
  sourceId: string
  title: string
  description: string | null
  date: string
  endDate: string | null
  assignee: { id: string; name: string; avatar: string } | null
}

export interface HolidayEventSource {
  type: 'holiday'
  id: string  // e.g., "eg-new-year-2026"
  workspaceId: string
  sourceId: null
  title: string  // e.g., "New Year's Day"
  description: string | null
  date: string
  endDate: null
  assignee: null
}

export type EventSource =
  | TaskEventSource
  | ContentEventSource
  | CampaignEventSource
  | StrategyEventSource
  | PlanningEventSource
  | MeetingEventSource
  | CustomEventSource
  | HolidayEventSource

// Map event type to source table for navigation
export const SOURCE_TABLE: Record<CalendarEventType, string | null> = {
  task: 'tasks',
  content: 'content',
  campaign: 'campaigns',
  strategy: 'strategy_documents',
  planning: 'planning_items',
  meeting: 'meetings',
  custom: 'custom_events',
  holiday: null,  // holidays are not workspace records
}

// Normalize any source into a unified CalendarEvent
export function normalizeEvent(source: EventSource): CalendarEvent {
  return {
    id: source.id,
    type: source.type,
    title: source.title,
    startDate: source.date,
    endDate: source.endDate ?? null,
    allDay: false,  // Only holidays might be all-day; set per-type if needed
    color: EVENT_TYPE_CONFIG[source.type].color,
    icon: EVENT_TYPE_CONFIG[source.type].icon,
    sourceId: source.sourceId,
    sourceTable: SOURCE_TABLE[source.type],
    assignee: source.assignee,
    description: source.description,
    // Content-specific: status for styling
    ...('status' in source && { status: source.status }),
  }
}
```

**Source → event mapping:**

| Source | Type | Date Field | Assignee | Notes |
|--------|------|------------|----------|-------|
| `tasks.due_date` | `task` | `due_date` | `assigned_to` | Task deadlines |
| `content.planned_at` | `content` | `planned_at` | `assigned_to` | Content planned dates (Phase 05) |
| `campaigns.start_date` / `campaigns.end_date` | `campaign` | `start_date` | null | Campaign milestones (Phase 08) |
| `strategy_documents.target_date` | `strategy` | `target_date` | null | Strategy milestones (Phase 07) |
| `planning_items.target_date` | `planning` | `target_date` | null | Planning milestones (Phase 07) |
| `meetings.start_date` | `meeting` | `start_date` | `assigned_to` | Manual meetings |
| `custom_events.start_date` | `custom` | `start_date` | `assigned_to` | Manual custom events |
| Holiday API | `holiday` | `date` | null | Public holidays |

**Important:** Publishing data (`content.scheduled_at`, `published_at`, `status: 'ready'`) stays in the database and is **preserved untouched**. Publishing events are **never** selected into the normalized event stream — they are hidden from the Marketing Calendar UI.

### Event Type Config (`src/lib/calendar/types.ts` — NEW)

```typescript
// src/lib/calendar/types.ts
import {
  Calendar, ClipboardList, FileText, Flag, Lightbulb, Target, Users, CalendarDays,
} from 'lucide-react'

export type CalendarEventType =
  | 'task'
  | 'content'
  | 'campaign'
  | 'strategy'
  | 'planning'
  | 'meeting'
  | 'custom'
  | 'holiday'

export interface CalendarEvent {
  id: string
  type: CalendarEventType
  title: string
  startDate: string
  endDate: string | null
  allDay: boolean
  color: string
  icon: React.ComponentType
  sourceId: string | null
  sourceTable: string | null
  assignee: { id: string; name: string; avatar: string } | null
  description: string | null
  status?: string  // For content: draft/in_review/approved/changes_requested
}

export const EVENT_TYPE_CONFIG: Record<CalendarEventType, {
  color: string
  icon: React.ComponentType
  label: string
  shortLabel?: string  // For tight spaces (e.g., filter chips)
}> = {
  task:     { color: '#3b82f6', icon: ClipboardList, label: 'Task', shortLabel: 'Task' },
  content:  { color: '#8b5cf6', icon: FileText,      label: 'Content', shortLabel: 'Content' },
  campaign: { color: '#10b981', icon: Target,        label: 'Campaign', shortLabel: 'Campaign' },
  strategy: { color: '#f59e0b', icon: Lightbulb,     label: 'Strategy', shortLabel: 'Strategy' },
  planning: { color: '#ef4444', icon: CalendarDays,  label: 'Planning', shortLabel: 'Planning' },
  meeting:  { color: '#6b7280', icon: Users,         label: 'Meeting', shortLabel: 'Meeting' },
  custom:   { color: '#9ca3af', icon: Flag,          label: 'Custom', shortLabel: 'Custom' },
  holiday:  { color: '#f59e0b', icon: CalendarDays,  label: 'Holiday', shortLabel: 'Holiday' },
}

// Navigation targets for each event type
export const EVENT_NAVIGATION: Record<CalendarEventType, (workspaceId: string, sourceId: string) => string> = {
  task: (ws, id) => `/workspace/${ws}/tasks/${id}`,
  content: (ws, id) => `/workspace/${ws}/content/${id}`,
  campaign: (ws, id) => `/workspace/${ws}/campaigns/${id}`,
  strategy: (ws, id) => `/workspace/${ws}/strategy/${id}`,
  planning: (ws, id) => `/workspace/${ws}/planning/${id}`,
  meeting: (ws, id) => `/workspace/${ws}/calendar/meetings/${id}`,
  custom: (ws, id) => `/workspace/${ws}/calendar/custom/${id}`,
  holiday: () => '',  // Holidays are informational; no navigation
}
```

### Holidays (`src/lib/calendar/holidays.ts` — NEW)

```typescript
// src/lib/calendar/holidays.ts
import type { HolidayEventSource } from './events'

// Supported countries with flag emoji
export interface HolidayCountry {
  code: string  // ISO 3166-1 alpha-2
  name: string
  flag: string  // Emoji
}

export const HOLIDAY_COUNTRIES: HolidayCountry[] = [
  { code: 'EG', name: 'Egypt', flag: '🇪🇬' },
  { code: 'SA', name: 'Saudi Arabia', flag: '🇸🇦' },
  { code: 'AE', name: 'United Arab Emirates', flag: '🇦🇪' },
  { code: 'QA', name: 'Qatar', flag: '🇶🇦' },
  { code: 'KW', name: 'Kuwait', flag: '🇰🇼' },
  { code: 'BH', name: 'Bahrain', flag: '🇧🇭' },
  { code: 'OM', name: 'Oman', flag: '🇴🇲' },
]

// Holiday data source interface (plugable)
export interface HolidayProvider {
  getHolidays(countryCode: string, year: number): Promise<HolidayEventSource[]>
}

// Default: use a curated JSON dataset (maintainable, no external API)
// Dataset: src/lib/calendar/data/holidays/{country}/{year}.json
// Example: src/lib/calendar/data/holidays/EG/2026.json
export class JsonHolidayProvider implements HolidayProvider {
  async getHolidays(countryCode: string, year: number): Promise<HolidayEventSource[]> {
    // Import dynamic JSON for the country/year
    // Fallback to empty array if not found
    const data = await import(`./data/holidays/${countryCode}/${year}.json`, { with: { type: 'json' } })
      .catch(() => [])
    return data.default.map((h: any) => ({
      type: 'holiday' as const,
      id: `${countryCode.toLowerCase()}-${h.id}`,
      workspaceId: '',  // Holidays are global, not workspace-scoped
      sourceId: null,
      title: h.name,
      description: h.description ?? null,
      date: h.date,
      endDate: null,
      assignee: null,
    }))
  }
}

// Singleton provider
export const holidayProvider = new JsonHolidayProvider()
```

> **Note:** Using a curated JSON dataset (checked into repo) avoids external API dependencies and rate limits. Dataset files are small (a few KB per country/year). Update via PR when new years are needed.

---

## 4. Data Flow

```
Login → Workspace Selector → /workspace/[id]/calendar
  → getCalendarEvents(workspaceId, dateRange, filters)
    → Query tasks (due_date in range) → normalizeEvent → CalendarEvent (type: task)
    → Query content (planned_at in range) → normalizeEvent → CalendarEvent (type: content)
    → Query campaigns (start_date/end_date in range) → normalizeEvent → (type: campaign)
    → Query strategy (target_date in range) → normalizeEvent → (type: strategy)
    → Query planning (target_date in range) → normalizeEvent → (type: planning)
    → Query meetings (start_date in range) → normalizeEvent → (type: meeting)
    → Query custom_events (start_date in range) → normalizeEvent → (type: custom)
    → Query holidays (country, year) → normalizeEvent → (type: holiday)
  → EventTypeFilter → filter by selected types
  → MarketingCalendarView (Month/Week/Day) renders only selected types
  → EmptyDayOverlay shows "+" on hover over empty days
  → Click "+" → QuickCreatePopover → Add Content (planned_at = date) or Add Task (due_date = date)
  → Click event → EventDetailsModal → show details + navigate to source
  → Drag event → validate date ≥ today → update source record (e.g., content.planned_at)
```

---

## 5. Permission Matrix

| Action | Admin | Manager | Employee | Unauthenticated |
|--------|-------|---------|----------|-----------------|
| View Marketing Calendar (workspace) | ✅ | ✅ | ✅ | ❌ |
| View own tasks on calendar | ✅ | ✅ | ✅ | ❌ |
| View all tasks on calendar | ✅ | ✅ | ❌ | ❌ |
| View content on calendar | ✅ | ✅ | ✅ | ❌ |
| Create meeting/custom event | ✅ | ✅ | ✅ | ❌ |
| Edit/delete any meeting/custom event | ✅ | ✅ | ❌ | ❌ |
| Edit/delete own meeting/custom event | ✅ | ✅ | ✅ | ❌ |
| Drag-reschedule content | ✅ | ✅ | ✅ (own) | ❌ |
| Drag-reschedule task | ✅ | ✅ | ✅ (own) | ❌ |
| Drag-reschedule meeting/custom | ✅ | ✅ | ✅ (own) | ❌ |
| Move event to past date | ❌ | ❌ | ❌ | ❌ |
| Save filter preferences | ✅ | ✅ | ✅ | ❌ |
| Select holiday country | ✅ | ✅ | ✅ | ❌ |
| Access other workspace's calendar | ❌ | ❌ | ❌ | ❌ |

> **Note:** Employee can only drag-reschedule their **own** assigned content/tasks. Managers can drag-reschedule any content/task in their workspace. Past-date moves are rejected for all roles.

---

## 6. Files Likely Affected

| File | Change | Reason |
|------|--------|--------|
| `src/app/workspace/[id]/calendar/page.tsx` | MODIFY | Rename title, integrate filters/holidays/quick-create |
| `src/components/CalendarView.tsx` | MODIFY | Accept normalized `CalendarEvent[]`; support 8 types; past-date validation; fix view switching |
| `src/components/CalendarEventContent.tsx` | MODIFY | Type-aware rendering with colors/icons from `EVENT_TYPE_CONFIG` |
| `src/components/CalendarPostDrawer.tsx` | MODIFY | Show `planned_at`; relabel "Scheduled" → "Planned"; Move updates `planned_at` |
| `src/lib/calendar-utils.ts` | MODIFY | Add `formatPlannedDate`; update `contentToEvent` to use `planned_at` |
| `src/lib/actions/content.ts` | MODIFY | Rename `getScheduledContent` → `getPlannedContent`; accept `planned_at` in updates |
| `src/types/index.ts` | MODIFY | Add `Content.planned_at: string \| null` |
| `src/components/content-library/PostCard.tsx` | MODIFY | Show planned date with 📅 icon |
| `src/components/post-studio/PostStudio.tsx` | MODIFY | Add `plannedAt` state + save handler |
| `src/components/post-studio/StudioAssignmentPanel.tsx` | MODIFY | Add 3rd grid cell for `PlannedDateField` |

---

## 7. Files to Create

| File | Description | Notes |
|------|-------------|-------|
| `src/lib/calendar/events.ts` | Event normalization + source → `CalendarEvent` mapping | Core of the unified event system |
| `src/lib/calendar/types.ts` | `CalendarEventType`, `CalendarEvent`, `EVENT_TYPE_CONFIG` | Type definitions and styling |
| `src/lib/calendar/holidays.ts` | Holiday country config + provider interface | Pluggable design |
| `src/lib/calendar/data/holidays/{country}/{year}.json` | Curated holiday datasets | Checked into repo; e.g., `EG/2026.json` |
| `src/components/calendar/EventTypeFilter.tsx` | Toggle chips for 8 event types | Persist in localStorage |
| `src/components/calendar/EventDetailsModal.tsx` | Event details with navigation to source | Click event to open |
| `src/components/calendar/HolidaySelector.tsx` | Country selector popover with flag | Compact, premium UX |
| `src/components/calendar/EmptyDayOverlay.tsx` | "+" affordance on empty calendar days | Minimal, on-hover |
| `src/components/calendar/QuickCreatePopover.tsx` | Add Content / Add Task with date prefilled | Entry point to source modules |
| `src/components/post-studio/PlannedDateField.tsx` | Compact planned-date control | Popover with date+time inputs |
| `supabase/migrations/0059_content_planned_date.sql` | Add `planned_at` column to `content` | Backfill from `scheduled_at` |

---

## 8. Files to Remove

**None** — the existing calendar components are modified, not removed. Legacy publishing-specific UI is hidden via conditional rendering, not deleted (to preserve backward compatibility).

---

## 9. Exit Gate — Gate to Next Phase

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

## 10. Migration / Compatibility Considerations

### Backward Compatibility
1. **Existing Calendar** — All existing calendar functionality preserved; only the data source for Content changes from `scheduled_at` to `planned_at`.
2. **Existing Content** — `planned_at` backfilled from `scheduled_at` where `scheduled_at` exists; no data loss.
3. **Publishing Data** — `scheduled_at`, `published_at`, `status: 'ready'`, and all publishing-related columns remain **untouched** in the database. They are simply not used by the Marketing Calendar UI.
4. **Old Routes** — `/calendar` and `/share/calendar` routes remain functional (they use the same underlying normalized event model).
5. **Holiday Data** — Curated JSON datasets checked into repo; no external dependencies.

### Rollback Plan
1. Revert `content.planned_at` column (drop column; content events disappear from calendar).
2. Revert calendar queries to use `scheduled_at` for Content.
3. Revert UI to show publishing-era labels.
4. Remove holiday JSON datasets if added.

### Feature Flag
Consider adding a feature flag to toggle the new planning-first calendar:

```typescript
// In .env
NEXT_PUBLIC_PLANNING_CALENDAR=true

// In code
const usePlanningCalendar = process.env.NEXT_PUBLIC_PLANNING_CALENDAR === 'true'
```

---

## 11. Testing Plan (summary — full details in `03-testing-and-acceptance.md`)

- **Unit:** Event normalization, holiday data fetching, date formatting, past-date validation logic
- **Integration:** Calendar + Content/Tasks integration; holiday country switching; event type filtering
- **E2E:** All 8 event types visible; filters; empty-day quick create; drag-and-drop with past-date rejection; Month/Week/Day switching; holiday selection
- **Permission:** Full matrix enforcement (above) on all calendar actions
- **Workspace Isolation:** No cross-workspace event leakage across any role
- **Regression:** Existing calendar features still work; publishing data untouched

---

## 12. Acceptance Criteria (full checklists in `03-testing-and-acceptance.md`)

- Marketing Calendar renamed and routes under `/workspace/[id]/calendar`
- Content has `planned_at` (date + optional time) and appears on calendar
- `planned_at` is independent of workflow status and does NOT trigger publishing
- All 8 event types supported and visually distinct
- Events are workspace-scoped; RLS enforces isolation
- Event type filters work and persist
- Event details modal shows all relevant information with source navigation
- Empty calendar days show "+" on hover
- "+" opens quick-create: Add Content (prefills `planned_at`) or Add Task (prefills due date)
- Drag-and-drop rescheduling works for future dates
- Past-date rescheduling blocked (client + server); original position preserved
- Month ↔ Week ↔ Day switching works correctly with no state mismatch
- Holiday country selector with flag; holidays render as distinct event type
- Holiday data supports 2026, 2027, and future years
- Publishing UI completely hidden from Marketing Calendar
- Publishing data preserved in database

---

## 13. Files to Create (final route summary)

See §7 above.

---

*Document Version: 2.0*
*Last Updated: August 10, 2026*
*Status: Ready for Implementation*
