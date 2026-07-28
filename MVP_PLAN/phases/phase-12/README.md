# Phase 12 — Calendar Power

---

## Goal

Calendar becomes more powerful with drag-and-drop rescheduling, multiple views, and AI-powered posting time suggestions.

## Dependencies

Phase 05 (Calendar), Phase 04 (Strategy — for AI suggestions).

## What We Are Building

### 1. Drag-and-Drop Rescheduling

- Drag content cards between dates on the calendar grid
- On drop: update `scheduled_at` instantly
- Visual feedback: ghost card while dragging, snap to date cell

### 2. Week View

- 7-day column layout beside month grid
- Shows full week at a glance with all scheduled posts
- Switch between month and week with a toggle

### 3. List View

- Chronological scrollable list of all scheduled content
- Grouped by date with sticky date headers
- Infinite scroll or pagination

### 4. AI Time Suggestions

- In calendar header: "Best times to post this month"
- Uses strategy data (industry, audience) to suggest optimal posting times
- Shows as chips/tags: "Wednesday 7PM", "Thursday 12PM"
- Clicking a chip filters/scrolling to posts on that day

## Data Model

No new tables. All changes are UI-layer on existing `content.scheduled_at`.

## Acceptance Criteria

- [ ] Drag-and-drop updates `scheduled_at` instantly and persists
- [ ] Week view renders correctly with 7-day columns
- [ ] List view renders correctly with chronological ordering
- [ ] View toggle (month/week/list) switches layout smoothly
- [ ] AI time suggestions appear in calendar header
- [ ] Clicking AI suggestion navigates to relevant day/time

## Estimated Time

5 days.
