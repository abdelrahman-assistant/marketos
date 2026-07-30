# Phase 12 — Task Breakdown

---

## Task 12.1: Drag-and-Drop Calendar

- Implement HTML5 drag-and-drop or use a lightweight library like `@dnd-kit/core`
- Content cards are draggable
- Date cells are drop targets
- On drop: call `updateContent(id, { scheduled_at: newDate })`
- Visual: ghost card follows cursor, target cell highlights, snap animation on drop
- Optimistic update in the UI before server confirms

## Task 12.2: Week View

- Add view toggle to calendar header: Month | Week
- Week view: 7 columns, each column = one day, shows all posts for that day
- Navigation: previous/next week buttons
- "Today" button highlights current day
- Same event cards as month view, just laid out in columns

## Task 12.3: List View

- View toggle option: Month | Week | List
- List view: chronological scrollable list
- Sticky date headers: "Monday, July 28" / "Tuesday, July 29" etc.
- Each item: time, title, platform icon, status badge
- Click item → open preview drawer (same as Phase 05)

## Task 12.4: AI Time Suggestions

- Server action: `getAiTimeSuggestions(workspaceId, month)` — takes strategy data (industry, audience) and returns suggested times
- For MVP: use simple rules based on industry:
  - B2B: weekday mornings (Tue-Thu 8-10 AM)
  - B2C: weekday evenings + weekends (6-9 PM)
  - General: Wednesday/Thursday 11 AM-1 PM
  - If no strategy: show generic suggestions
- Display as chips above calendar: "Best times: Wed 7PM, Thu 12PM, Sat 10AM"
- Click chip → switch to week view at that day, scroll to time

## Task 12.5: QA

- Run QA checklist
- Verify zero console/TS/ESLint errors
