# Phase 05 — Task Breakdown

---

## Task 5.1: Calendar Server Action

- Create `getScheduledContent(workspaceId, monthStart, monthEnd)` in `content.ts`
- Filters: `scheduled_at IS NOT NULL`, within month range, `deleted_at IS NULL`
- Returns content ordered by `scheduled_at ASC`

## Task 5.2: Calendar Grid Component

- Build a month grid (7 columns × ~5 rows layout)
- Each day cell shows date number + event cards
- Events grouped by date, max 3 visible per day, "+N more" for overflow
- Click event card → select it for preview
- Current day highlighted
- Non-current-month days grayed out

## Task 5.3: Month Navigation

- "← Previous" / "Month Year" / "Next →" header
- "Today" button resets to current month
- URL query param `?month=2026-07` for deep-linkable calendar state

## Task 5.4: Preview Drawer

- Slide-in drawer from right edge on event click
- Shows: title, caption (truncated), platform with icon, status badge, scheduled time
- "Edit in Studio" button → navigates to `/content`
- "Mark as published" button → calls `updateContent(id, { status: 'published', published_at: now() })`
- Close button and click-outside-to-close

## Task 5.5: Date Picker in Content Editor

- Add "Schedule for" field in `ContentEditor.tsx` between status and platform
- Native datetime-local input
- Set `scheduled_at` on change, clear on "Remove date" button
- Autosave hook picks up the change automatically

## Task 5.6: Stats Bar

- Above the calendar grid: "X scheduled / Y published / Z drafts"
- Uses `getScheduledContent` response count + separate quick count queries
- Updates when month changes

## Task 5.7: QA

- Run QA checklist
- Fix all issues
- Verify zero console/TS/ESLint errors
