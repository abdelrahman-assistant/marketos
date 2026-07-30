# Phase 02 — QA Checklist

---

## Core Functionality

- [ ] Empty state renders when no content exists
- [ ] "Create your first post" button creates a new content item
- [ ] Content list shows all content for the workspace
- [ ] Clicking a content item opens it in the editor
- [ ] Editing title saves and reflects in list
- [ ] Editing caption saves and persists on reload
- [ ] Changing platform saves and shows correct icon in list
- [ ] Changing status saves and updates badge color
- [ ] Delete with confirmation → soft delete → item disappears from list
- [ ] Undo toast appears after delete

## Autosave

- [ ] Typing in title triggers "Saving..." after 2s
- [ ] "Saved" appears after save completes
- [ ] Page refresh after save preserves changes
- [ ] Rapid typing does not trigger multiple saves (debounce works)
- [ ] Offline/network error shows save failure toast

## Filter & Search

- [ ] Filter by status returns only matching items
- [ ] Filter by platform returns only matching items
- [ ] Search by title filters list in real-time
- [ ] Clearing filters returns full list
- [ ] Combining filter + search works correctly

## States

- [ ] Loading: 5 skeleton cards shown
- [ ] Empty: illustration + "No content yet" + CTA button
- [ ] Error (load fails): error message + retry button
- [ ] Error (save fails): toast + content remains editable
- [ ] Error (delete fails): toast + content remains in list

## Edge Cases

- [ ] Empty title: display "(Untitled)" in list
- [ ] 1000+ character caption: textarea scrolls, no truncation
- [ ] Special characters in title/caption: render correctly (Arabic, emoji, etc.)
- [ ] Rapid create → edit → delete → undo: all states correct
- [ ] Two browser tabs: changes in one tab not reflected in other (Phase 3+ for realtime)
- [ ] Very long title (200+ chars): truncated in list view with ellipsis

## Mobile

- [ ] List scrolls vertically on mobile
- [ ] Editor is full screen on mobile (no split view)
- [ ] Back button returns to list
- [ ] Platform dropdown is touch-friendly (large target)
- [ ] Status dropdown is touch-friendly

## Keyboard

- [ ] Tab through form fields in logical order
- [ ] Enter in title field moves focus to caption
- [ ] Escape closes any open dropdowns
- [ ] Delete key with item selected does nothing (prevent accidental delete)

## Console

- [ ] No console errors
- [ ] No TypeScript errors
- [ ] No ESLint warnings

## Performance

- [ ] Content list loads 100 items in under 2 seconds
- [ ] Autosave does not cause visible re-renders
- [ ] Filtering 100 items is instant (client-side)
