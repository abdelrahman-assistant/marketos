# Phase 05 — QA Checklist

---

## Core Functionality

- [ ] Calendar shows only content with `scheduled_at` set
- [ ] Content appears on the correct calendar date
- [ ] Previous/next month navigation works
- [ ] "Today" button returns to current month
- [ ] Month/year in header updates correctly
- [ ] "+N more" shows when >3 items on a day
- [ ] Clicking event card opens preview drawer
- [ ] Preview drawer shows title, caption, platform, status, time
- [ ] "Edit in Studio" navigates to /content
- [ ] "Mark as published" changes status and records published_at
- [ ] Stats bar shows correct scheduled/published/draft counts

## States

- [ ] Loading: skeleton calendar grid (gray cells with pulse)
- [ ] Empty: "No scheduled posts" message with CTA to content
- [ ] Error: "Could not load calendar" with retry button
- [ ] Single event day: card renders correctly
- [ ] Overflow day (+5): shows "3+ more" link

## Date Picker

- [ ] Setting schedule date saves via autosave
- [ ] Clearing schedule date removes `scheduled_at`
- [ ] Content editor date field syncs with calendar
- [ ] Timezone: dates stored UTC, displayed in local timezone

## Edge Cases

- [ ] Cross-month boundary (content at Jan 31 and Feb 1)
- [ ] Leap year February dates
- [ ] Very long title truncates in event card
- [ ] Rapid month switching — no stale data
- [ ] Content scheduled in past year — still renders
- [ ] No content in month — shows empty state

## Mobile

- [ ] Calendar grid reflows at 375px
- [ ] Day cells touch-friendly (44px min)
- [ ] Preview drawer is full-width on mobile
- [ ] Calendar scrolls vertically on mobile

## Console

- [ ] No console errors
- [ ] No TypeScript errors
- [ ] No ESLint warnings
