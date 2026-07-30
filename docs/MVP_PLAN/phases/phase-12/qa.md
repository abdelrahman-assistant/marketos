# Phase 12 — QA Checklist

---

## Drag-and-Drop

- [ ] Content card is draggable
- [ ] Date cell highlights on hover during drag
- [ ] Dropping on a date updates scheduled_at
- [ ] UX shows optimistic update before server confirms
- [ ] Failed drag save reverts to original position
- [ ] Drag to same date does nothing (no unnecessary update)
- [ ] Drag on mobile — does not break touch scrolling

## Week View

- [ ] Toggle switches between month and week view
- [ ] Week view shows 7 columns correctly
- [ ] Previous/next week navigation works
- [ ] "Today" highlights current day
- [ ] Events appear in correct day column
- [ ] +N more overflow works in week view too

## List View

- [ ] List view shows chronological scheduled content
- [ ] Sticky date headers work
- [ ] Each item shows time, title, platform, status
- [ ] Click item opens preview drawer
- [ ] Infinite scroll or pagination works

## AI Suggestions

- [ ] AI suggestion chips render in calendar header
- [ ] Suggestions are relevant to workspace industry/audience
- [ ] Clicking chip navigates to suggested day
- [ ] Suggestions update when strategy changes
- [ ] Fallback suggestions if no strategy exists

## States

- [ ] Month/week/list transitions are smooth
- [ ] Empty list view shows "No scheduled posts"
- [ ] Loading skeleton for all 3 views
- [ ] Error state for drag update failures

## Console

- [ ] No console errors
- [ ] No TypeScript errors
- [ ] No ESLint warnings
