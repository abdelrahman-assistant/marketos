# Phase 05 — Calendar

---

## Goal

Users can see all scheduled content on a calendar, set publish dates, and manually mark content as published — replacing spreadsheets for publishing schedules.

## Dependencies

Phase 02 (Content — content items with `scheduled_at` field).

## What We Are Building

### 1. Calendar List View

- Content grouped by date, sorted chronologically
- Each event card shows: title, platform icon, status badge, time
- "+N more" stacking when >3 items on a single day
- Click event card → open preview drawer

### 2. Month Navigation

- Previous/next month buttons
- "Today" button to jump to current month
- Month/year header display

### 3. Preview Drawer

- Slides in on event click
- Shows: title, caption preview, platform, status, scheduled date/time
- "Edit in Studio" link → navigates to Content page
- "Mark as published" button (manual — no API integration)

### 4. Date Picker in Content Editor

- "Schedule for" date/time input in the content editor
- Clears `scheduled_at` when date is removed
- Calendar updates immediately after scheduling

### 5. Stats Bar

- Above calendar: "X scheduled / Y published / Z drafts"
- Quick count queries with no extra table

## Data Model

No new tables. `scheduled_at` column on `content` table is the calendar.

The Calendar page queries:
```sql
SELECT * FROM content
WHERE workspace_id = :id
  AND scheduled_at IS NOT NULL
  AND scheduled_at >= :month_start
  AND scheduled_at < :month_end
  AND deleted_at IS NULL
ORDER BY scheduled_at ASC;
```

## Acceptance Criteria

- [ ] Content with `scheduled_at` appears on the correct date
- [ ] Month navigation works (prev, next, today)
- [ ] "+N more" appears when >3 posts on a day
- [ ] Clicking event opens preview drawer
- [ ] "Mark as published" updates status from scheduled → published
- [ ] Setting `scheduled_at` in editor updates calendar immediately
- [ ] Stats bar shows correct counts
- [ ] All states (loading, empty, error) are handled

## Estimated Time

5 days.
