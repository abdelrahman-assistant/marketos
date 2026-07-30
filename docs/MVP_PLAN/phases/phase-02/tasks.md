# Phase 02 — Task Breakdown

---

## Task 2.1: Content Table Migration

- Run content table SQL from README.md
- Create content service functions (list, get, create, update, soft-delete)
- Verify RLS policies with test queries

## Task 2.2: Content List Component

- Fetch content list from Supabase (ordered by updated_at DESC)
- Display content cards with: title, platform icon, status badge, time ago
- Empty state: illustration + "No content yet" + "Create your first post" button
- Loading state: 5 skeleton cards
- Error state: error message + retry button
- Search bar (filters by title, debounced 300ms)
- Filter dropdowns (status, platform)
- Click card → select it and open in editor

## Task 2.3: Content Editor Component

- Split panel: list left (300px) / editor right (remaining space)
- On mobile: full screen editor, back button to return to list
- Form fields:
  - Title (input)
  - Caption (textarea, auto-expand)
  - Platform (dropdown)
  - Status (dropdown)
- On field change: mark as dirty, show "Unsaved changes"
- Autosave: debounce 2s after last change, call update API
- "Saving..." indicator while request is in flight
- "Saved" indicator for 2 seconds after success
- Error state: show toast, retry save

## Task 2.4: Create Content Flow

- "New Content" button in page header
- Creates content with defaults (title: "", caption: "", platform: "instagram", status: "idea")
- Opens new content in editor immediately
- Content appears in list immediately

## Task 2.5: Delete Content

- Delete button in editor header (or context menu on card)
- Confirmation dialog: "Delete this post? This can be undone."
- On confirm: soft delete (set deleted_at)
- Remove from list, show undo toast for 5 seconds
- List excludes soft-deleted content

## Task 2.6: Status Workflow

- Badge component: colored badge per status
  - Idea: gray
  - Draft: amber
  - Ready: green
  - Scheduled: blue
  - Published: teal
  - Archived: muted
- Status dropdown in editor shows available transitions
- Changing status updates badge immediately in list

## Task 2.7: Platform Selector

- Dropdown with platform options and icons
- Options: Instagram, Facebook, LinkedIn, TikTok, X, Threads
- Each platform has a unique color accent

## Task 2.8: Autosave Hook

- Create `useAutosave(data, saveFn, delayMs?)` hook
- Tracks dirty state
- Calls saveFn after `delayMs` of inactivity
- Returns `{ saving, saved, error, dirty }` state
- Used by the content editor

## Task 2.9: QA

- Run QA checklist
- Fix all issues
- Verify zero console/TS/ESLint errors
