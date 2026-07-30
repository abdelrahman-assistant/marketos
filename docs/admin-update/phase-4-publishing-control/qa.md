# Phase 4 — QA Checklist

## Publishing Queue Page

### Functional Tests
- [ ] Page loads without errors
- [ ] Page header renders correctly
- [ ] Stats cards show correct counts (Queued, Publishing, Failed, Canceled)
- [ ] Auto-refresh indicator shows "Auto-refreshing every 30s"
- [ ] Pause/Resume auto-refresh works

### Search
- [ ] Search input debounces correctly
- [ ] Search filters by content title
- [ ] Search is case-insensitive
- [ ] Search clears when input is empty
- [ ] Search results update table correctly

### Filters
- [ ] Status filter dropdown shows all statuses
- [ ] Status filter correctly filters queue
- [ ] Platform filter dropdown shows all platforms
- [ ] Platform filter correctly filters queue
- [ ] Workspace filter dropdown shows all workspaces
- [ ] Workspace filter correctly filters queue
- [ ] Date range filter works correctly
- [ ] Multiple filters combine correctly (AND logic)
- [ ] Clearing all filters shows all queued items

### Sorting
- [ ] Default sort is by scheduled_at ascending (soonest first)
- [ ] Clicking Content header sorts alphabetically
- [ ] Clicking Workspace header sorts alphabetically
- [ ] Clicking User header sorts alphabetically
- [ ] Clicking Platform header sorts by platform
- [ ] Clicking Status header sorts by status
- [ ] Clicking Scheduled header sorts by date
- [ ] Clicking Attempts header sorts by count
- [ ] Sort direction toggles on second click
- [ ] Sort indicator shows current direction

### Pagination
- [ ] Pagination shows correct page numbers
- [ ] Pagination shows total count
- [ ] Clicking next/previous changes page
- [ ] Direct page input works
- [ ] Page size can be changed
- [ ] Pagination resets to page 1 when filters change

### Table
- [ ] All columns render: Content, Workspace, User, Platform, Status, Scheduled, Attempts, Last Error
- [ ] Content shows title (truncated)
- [ ] Workspace shows name
- [ ] User shows email
- [ ] Platform shows badge with icon
- [ ] Status shows badge with color (Queued=blue, Publishing=yellow, Failed=red, Canceled=gray)
- [ ] Scheduled shows formatted date/time
- [ ] Attempts shows retry count
- [ ] Last Error shows truncated error or "-"
- [ ] Error tooltip shows full error on hover

### Bulk Selection
- [ ] Checkbox per row works
- [ ] Select all checkbox selects all visible items
- [ ] Selected count updates correctly
- [ ] Selected count shows "X items selected"
- [ ] Bulk actions bar appears when items selected
- [ ] Bulk actions bar disappears when no items selected

### Row Actions
- [ ] Actions menu opens on click
- [ ] View: opens detail drawer
- [ ] Retry: works for failed/queued items
- [ ] Retry: shows loading state
- [ ] Retry: shows success toast
- [ ] Cancel: works for queued items
- [ ] Cancel: shows confirm dialog
- [ ] Actions disabled for publishing items
- [ ] Actions disabled when loading

### Bulk Actions
- [ ] Retry Selected: opens confirm dialog
- [ ] Retry Selected: retries all selected items
- [ ] Retry Selected: shows success toast with count
- [ ] Cancel Selected: opens confirm dialog
- [ ] Cancel Selected: cancels all selected items
- [ ] Cancel Selected: shows success toast with count
- [ ] Clear Selection: deselects all items

### Detail Drawer
- [ ] Opens when clicking "View"
- [ ] Shows content title
- [ ] Shows content body
- [ ] Shows platform
- [ ] Shows scheduled_at
- [ ] Shows workspace name
- [ ] Shows user email
- [ ] Shows publish status
- [ ] Shows publish error (if any)
- [ ] Shows connected account info
- [ ] Shows retry count
- [ ] Shows last attempt time
- [ ] Shows Retry button (if retryable)
- [ ] Shows Cancel button (if cancelable)
- [ ] Close button works

### Confirm Dialogs
- [ ] Cancel: shows "Cancel publishing?" with warning
- [ ] Cancel: shows "This content will not be published"
- [ ] Cancel: has Cancel and Confirm buttons
- [ ] Bulk Cancel: shows count of items
- [ ] Bulk Cancel: shows list of titles
- [ ] Bulk Retry: shows count of items
- [ ] Bulk Retry: shows list of titles

### Auto-Refresh
- [ ] Auto-refresh enabled by default
- [ ] Auto-refresh interval is 30s
- [ ] Pause button stops auto-refresh
- [ ] Resume button restarts auto-refresh
- [ ] Auto-refresh updates queue status
- [ ] Auto-refresh stops when page is not visible

### States
- [ ] Loading: skeleton stats + skeleton table
- [ ] Empty: "No items in queue" with helpful message
- [ ] Error: error message + retry button

---

## Publishing History Page

### Functional Tests
- [ ] Page loads without errors
- [ ] Page header renders correctly
- [ ] Stats cards show correct values (Total, Success Rate, Failure Rate, Avg Time)

### Search
- [ ] Search input debounces correctly
- [ ] Search filters by content title
- [ ] Search filters by platform post URL
- [ ] Search is case-insensitive
- [ ] Search clears when input is empty

### Filters
- [ ] Status filter dropdown shows all statuses
- [ ] Status filter correctly filters history
- [ ] Platform filter dropdown shows all platforms
- [ ] Platform filter correctly filters history
- [ ] Workspace filter dropdown shows all workspaces
- [ ] Workspace filter correctly filters history
- [ ] User filter dropdown shows all users
- [ ] User filter correctly filters history
- [ ] Date range filter works correctly
- [ ] Multiple filters combine correctly
- [ ] Clearing all filters shows all history

### Sorting
- [ ] Default sort is by published_at descending
- [ ] Clicking Content header sorts alphabetically
- [ ] Clicking all columns sorts correctly
- [ ] Sort direction toggles on second click

### Pagination
- [ ] Pagination works correctly
- [ ] Pagination resets to page 1 when filters change

### Table
- [ ] All columns render: Content, Workspace, User, Platform, Status, Published At, Post URL, Time Taken
- [ ] Post URL is clickable link
- [ ] Time Taken shows human-readable duration
- [ ] Status shows badge with color

### Export
- [ ] Export button generates CSV
- [ ] CSV contains all filtered data
- [ ] CSV has correct headers
- [ ] CSV downloads with correct filename

### Detail Drawer
- [ ] Opens when clicking "View Details"
- [ ] Shows all publishing details
- [ ] Shows platform post URL as clickable link
- [ ] Shows time taken
- [ ] Shows full error if failed

### States
- [ ] Loading: skeleton stats + skeleton table
- [ ] Empty: "No publishing history yet"
- [ ] Error: error message + retry button

---

## Webhook Logs Page

### Functional Tests
- [ ] Page loads without errors
- [ ] Page header renders correctly
- [ ] Stats cards show correct counts (Total, Success, Failed, Today)

### Search
- [ ] Search input debounces correctly
- [ ] Search filters by event type
- [ ] Search filters by payload content
- [ ] Search is case-insensitive

### Filters
- [ ] Event Type filter dropdown shows all types
- [ ] Event Type filter correctly filters logs
- [ ] Direction filter (Incoming/Outgoing) works
- [ ] Status filter works
- [ ] Date range filter works
- [ ] Multiple filters combine correctly

### Sorting
- [ ] Default sort is by created_at descending
- [ ] Clicking all columns sorts correctly

### Pagination
- [ ] Pagination works correctly

### Table
- [ ] All columns render: Event Type, Direction, Status, Payload Preview, Error, Date
- [ ] Direction shows badge (Incoming=green, Outgoing=blue)
- [ ] Status shows badge
- [ ] Payload Preview is truncated
- [ ] Error is truncated

### Detail Drawer
- [ ] Opens when clicking "View Details"
- [ ] Shows event type
- [ ] Shows direction
- [ ] Shows status
- [ ] Shows full payload (pretty-printed JSON)
- [ ] Shows full response (pretty-printed JSON)
- [ ] Shows error message
- [ ] Shows created_at

### States
- [ ] Loading: skeleton stats + skeleton table
- [ ] Empty: "No webhook logs yet"
- [ ] Error: error message + retry button

---

## Publishing Dashboard Page

### Functional Tests
- [ ] Page loads without errors
- [ ] Page header renders correctly

### Queue Overview Section
- [ ] Stats cards show correct values
- [ ] Success Rate shows percentage with trend
- [ ] Link to Queue page works

### Platform Health Section
- [ ] Card per platform renders
- [ ] Each card shows platform icon and name
- [ ] Each card shows status (Connected/Disconnected)
- [ ] Each card shows last successful publish
- [ ] Each card shows last error (if any)
- [ ] Test Connection button works

### Worker Status Section
- [ ] Worker Health indicator shows correct status
- [ ] Last Heartbeat shows correct timestamp
- [ ] Uptime shows correct duration
- [ ] Processing Rate shows items/minute

### Dead Jobs Section
- [ ] List of dead jobs renders
- [ ] Each job shows: content title, platform, error, retry count, last attempt
- [ ] Retry button works per job
- [ ] Dismiss button works per job
- [ ] Link to Queue page works

### Recent Webhooks Section
- [ ] Last 10 webhook events render
- [ ] Each event shows: type, direction, status, timestamp
- [ ] Link to Webhook Logs page works

### States
- [ ] Loading: skeleton for all sections
- [ ] Empty: appropriate messages for empty sections
- [ ] Error: error message + retry for each section

---

## Permission Tests

- [ ] Non-admin user redirected from /owner/publishing
- [ ] Non-admin user redirected from /owner/publishing/queue
- [ ] Non-admin user redirected from /owner/publishing/history
- [ ] Non-admin user redirected from /owner/publishing/webhooks
- [ ] Non-admin user gets 403 on all publishing API endpoints
- [ ] Admin user can access all pages
- [ ] Admin user can perform all actions

---

## Security Tests

- [ ] No SQL injection possible in search/filter inputs
- [ ] No XSS possible in error message display
- [ ] Webhook payloads are truncated to prevent storage bloat
- [ ] Sensitive data in payloads is not exposed to non-admins
- [ ] Retry logic handles token expiration gracefully

---

## RLS Tests

- [ ] publish_logs: platform admins can read all
- [ ] content: platform admins can read all (bypassing workspace RLS)
- [ ] webhook_logs: platform admins can read all
- [ ] webhook_logs: no one can write except via server actions

---

## Mobile Tests (375px)

### All Pages
- [ ] Page headers stack correctly
- [ ] Stats cards stack vertically
- [ ] Search inputs are full-width
- [ ] Filter dropdowns are full-width
- [ ] Tables scroll horizontally
- [ ] Drawers are full-width
- [ ] Auto-refresh controls are accessible

---

## Accessibility Tests

### All Pages
- [ ] All interactive elements have focus ring
- [ ] Tab order is logical through all elements
- [ ] Enter submits search
- [ ] Escape closes drawers
- [ ] Screen reader announces auto-refresh state
- [ ] Charts have ARIA labels (if any)

---

## Regression Tests

- [ ] Existing owner pages still work
- [ ] Existing admin actions still work
- [ ] Existing audit logging still works
- [ ] Publishing still works for users
- [ ] Webhooks still work for Paymob and Meta
- [ ] No TypeScript errors introduced
- [ ] No console errors on any existing page

---

## Edge Cases

### Publishing Queue
- [ ] Empty queue: shows empty state
- [ ] Very large queue: pagination works, no performance issues
- [ ] Item with no scheduled_at: handled gracefully
- [ ] Item with many retry attempts: shows correct count
- [ ] Item with very long error: truncates in table, shows full in tooltip
- [ ] Retry on already publishing item: shows error
- [ ] Cancel on already published item: shows error

### Publishing History
- [ ] Empty history: shows empty state
- [ ] Item with no published_at: handled gracefully
- [ ] Item with no post URL: shows "-"
- [ ] Export with many items: CSV generates correctly

### Webhook Logs
- [ ] Empty logs: shows empty state
- [ ] Very large payload: truncated in table, full in detail
- [ ] Very long error: truncated in table, full in detail
- [ ] Incoming vs outgoing: badges show correct colors

### Dashboard
- [ ] No platforms connected: shows appropriate state
- [ ] Worker down: shows red indicator
- [ ] No dead jobs: shows empty state
- [ ] No recent webhooks: shows empty state

---

## Failure Scenarios

### Publishing Queue
- [ ] Database connection fails: shows error state with retry
- [ ] Retry fails: shows error toast, doesn't deselect
- [ ] Bulk retry fails partially: shows error, reports partial success
- [ ] Cancel fails: shows error toast
- [ ] Auto-refresh fails: continues polling, shows error indicator

### Publishing History
- [ ] Database connection fails: shows error state with retry
- [ ] Export fails: shows error toast

### Webhook Logs
- [ ] Database connection fails: shows error state with retry
- [ ] Webhook logging fails: doesn't break webhook handler

### Dashboard
- [ ] Platform health check fails: shows error state for that platform
- [ ] Worker status check fails: shows error state
- [ ] Dead jobs load fails: shows error state
- [ ] Recent webhooks load fails: shows error state

---

## Performance Checklist

- [ ] Queue page: initial load < 2s
- [ ] Queue page: auto-refresh < 1s
- [ ] Queue page: search/filter < 500ms
- [ ] History page: initial load < 2s
- [ ] History page: export < 5s for 1000 items
- [ ] Webhook logs page: initial load < 2s
- [ ] Dashboard: initial load < 2s
- [ ] No layout shift when data loads
- [ ] Skeletons reserve correct space
- [ ] Auto-refresh doesn't cause performance issues
