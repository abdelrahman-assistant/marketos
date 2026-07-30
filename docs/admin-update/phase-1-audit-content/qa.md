# Phase 1 — QA Checklist

## Audit Logs Page

### Functional Tests
- [ ] Page loads without errors
- [ ] Page header renders correctly ("Audit Logs")
- [ ] Stats cards show correct counts (Total, Today, This Week, Unique Admins)
- [ ] Stats cards update when filters change

### Search
- [ ] Search input debounces correctly (300ms)
- [ ] Search filters by action name
- [ ] Search filters by target type
- [ ] Search filters by admin email (if metadata contains it)
- [ ] Search clears when input is empty
- [ ] Search results update table correctly

### Filters
- [ ] Action filter dropdown shows all action types
- [ ] Action filter correctly filters logs
- [ ] Admin filter dropdown shows all platform admins
- [ ] Admin filter correctly filters logs
- [ ] Target type filter dropdown shows all target types
- [ ] Target type filter correctly filters logs
- [ ] Date range filter: today shows only today's logs
- [ ] Date range filter: yesterday shows only yesterday's logs
- [ ] Date range filter: last 7 days shows correct range
- [ ] Date range filter: last 30 days shows correct range
- [ ] Date range filter: custom allows date picker selection
- [ ] Multiple filters combine correctly (AND logic)
- [ ] Clearing all filters shows all logs

### Sorting
- [ ] Default sort is by created_at descending (newest first)
- [ ] Clicking Date header toggles asc/desc
- [ ] Sort persists across filter changes
- [ ] Sort indicator shows current direction

### Pagination
- [ ] Pagination shows correct page numbers
- [ ] Pagination shows total count
- [ ] Clicking next/previous changes page
- [ ] Direct page input works
- [ ] Page size can be changed
- [ ] Pagination resets to page 1 when filters change

### Table
- [ ] All columns render: Action, Admin, Target Type, Target ID, Date
- [ ] Target ID is truncated for long UUIDs
- [ ] Date is formatted consistently
- [ ] Admin email is shown (not just ID)
- [ ] Hover on row shows full details in tooltip or highlights row

### Detail Drawer
- [ ] Clicking "View details" opens drawer
- [ ] Drawer shows action name
- [ ] Drawer shows admin email
- [ ] Drawer shows target type and ID
- [ ] Drawer shows formatted timestamp
- [ ] Drawer shows pretty-printed metadata JSON
- [ ] Drawer shows link to related entity if applicable
- [ ] Drawer closes with X button
- [ ] Drawer closes with Escape key
- [ ] Drawer closes on backdrop click

### Export
- [ ] Export button generates CSV
- [ ] CSV contains all filtered data
- [ ] CSV has correct headers
- [ ] CSV downloads with correct filename (audit-logs-YYYY-MM-DD.csv)

### States
- [ ] Loading: skeleton stats cards + skeleton table rows
- [ ] Empty: "No audit logs found" with clear message
- [ ] Empty: shows "Try adjusting filters" when filters are active
- [ ] Error: shows error message + retry button
- [ ] Error: retry button reloads data

---

## Content Admin Page

### Functional Tests
- [ ] Page loads without errors
- [ ] Page header renders correctly ("Content")
- [ ] Stats cards show correct counts (Total, Published, Scheduled, Draft, Deleted)
- [ ] Stats cards update when filters change

### Search
- [ ] Search input debounces correctly
- [ ] Search filters by content title
- [ ] Search filters by content body text
- [ ] Search is case-insensitive
- [ ] Search clears when input is empty
- [ ] Search results update table correctly

### Filters
- [ ] Workspace filter dropdown shows all workspaces
- [ ] Workspace filter correctly filters content
- [ ] User filter correctly filters content
- [ ] Status filter shows all statuses (Draft, Ready, Scheduled, Published, Failed, Deleted)
- [ ] Status filter correctly filters content
- [ ] Platform filter shows all platforms (Facebook, Instagram, Twitter, LinkedIn)
- [ ] Platform filter correctly filters content
- [ ] Date range filters work correctly
- [ ] Multiple filters combine correctly (AND logic)
- [ ] Clearing all filters shows all content

### Sorting
- [ ] Default sort is by created_at descending
- [ ] Clicking Title header sorts alphabetically
- [ ] Clicking Scheduled header sorts by date
- [ ] Clicking Published header sorts by date
- [ ] Clicking Date header sorts by created_at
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
- [ ] All columns render: Title, Workspace, User, Platform, Status, Scheduled, Published, Date
- [ ] Title is truncated with ellipsis for long text
- [ ] Workspace shows workspace name
- [ ] User shows user email
- [ ] Platform shows badge with platform name
- [ ] Status shows badge with color (Draft=gray, Ready=blue, Scheduled=purple, Published=green, Failed=red, Deleted=black)
- [ ] Scheduled shows formatted date or "-" if not set
- [ ] Published shows formatted date or "-" if not set
- [ ] Date shows formatted created_at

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
- [ ] Edit: opens edit drawer
- [ ] Delete: shows confirm dialog, then deletes (soft)
- [ ] Restore: shows confirm dialog, then restores (if deleted)
- [ ] Actions disabled when loading

### Bulk Actions
- [ ] Delete Selected: shows confirm dialog with count
- [ ] Delete Selected: soft deletes all selected items
- [ ] Restore Selected: shows confirm dialog with count
- [ ] Restore Selected: restores all selected items
- [ ] Clear Selection: deselects all items

### Detail Drawer
- [ ] Opens when clicking "View"
- [ ] Shows title
- [ ] Shows body (full text, scrollable if long)
- [ ] Shows platform
- [ ] Shows status
- [ ] Shows scheduled_at (formatted)
- [ ] Shows published_at (formatted)
- [ ] Shows created_at (formatted)
- [ ] Shows updated_at (formatted)
- [ ] Shows workspace name and link
- [ ] Shows user email and link
- [ ] Shows publish error if failed
- [ ] Shows metadata (AI generations, word count, character count)
- [ ] Closes with X button
- [ ] Closes with Escape key
- [ ] Closes on backdrop click

### Edit Drawer
- [ ] Opens when clicking "Edit"
- [ ] Title field pre-filled, required
- [ ] Body field pre-filled, required
- [ ] Platform dropdown pre-selected
- [ ] Status dropdown pre-selected
- [ ] Scheduled_at picker pre-filled
- [ ] Form validates required fields
- [ ] Form shows error if validation fails
- [ ] Save button updates content
- [ ] Save shows loading state
- [ ] Save shows success toast
- [ ] Save closes drawer on success
- [ ] Cancel button closes drawer without saving
- [ ] Changes reflected in table immediately

### Confirm Dialogs
- [ ] Delete: shows "Delete content?" with warning
- [ ] Delete: shows "This will hide the content but can be restored" for soft delete
- [ ] Delete: has Cancel and Delete buttons
- [ ] Delete: Delete button is danger style
- [ ] Bulk Delete: shows count of items to delete
- [ ] Restore: shows "Restore content?" with confirmation
- [ ] Restore: has Cancel and Restore buttons
- [ ] Bulk Restore: shows count of items to restore

### States
- [ ] Loading: skeleton stats cards + skeleton table rows
- [ ] Empty: "No content found" with clear message
- [ ] Empty: shows "Try adjusting filters or creating content" when appropriate
- [ ] Error: shows error message + retry button
- [ ] Error: retry button reloads data

---

## Audit Service Integration

### Existing Admin Actions
- [ ] Create plan creates audit log with action="create_plan"
- [ ] Update plan creates audit log with action="update_plan"
- [ ] Archive plan creates audit log with action="archive_plan"
- [ ] Restore plan creates audit log with action="restore_plan"
- [ ] Create workspace creates audit log with action="create_workspace"
- [ ] Update workspace creates audit log with action="update_workspace"
- [ ] Suspend workspace creates audit log with action="suspend_workspace"
- [ ] Archive workspace creates audit log with action="archive_workspace"
- [ ] Restore workspace creates audit log with action="restore_workspace"
- [ ] Update user creates audit log with action="update_user"
- [ ] Suspend user creates audit log with action="suspend_user"
- [ ] Unsuspend user creates audit log with action="unsuspend_user"
- [ ] Change subscription plan creates audit log with action="change_subscription_plan"
- [ ] Cancel subscription creates audit log with action="cancel_subscription"
- [ ] Reactivate subscription creates audit log with action="reactivate_subscription"

### New Admin Actions
- [ ] Delete content creates audit log with action="delete_content"
- [ ] Restore content creates audit log with action="restore_content"
- [ ] Bulk delete content creates audit log with action="bulk_delete_content" and count in metadata
- [ ] Bulk restore content creates audit log with action="bulk_restore_content" and count in metadata
- [ ] Update content creates audit log with action="update_content"

### Audit Log Metadata
- [ ] create_* actions include: name (for plans/workspaces), email (for users)
- [ ] update_* actions include: oldValues, newValues in metadata
- [ ] delete_* actions include: reason (if provided)
- [ ] restore_* actions include: previous state
- [ ] change_* actions include: fromValue, toValue

---

## Permission Tests

- [ ] Non-admin user redirected from /owner/audit-logs
- [ ] Non-admin user redirected from /owner/content
- [ ] Non-admin user gets 403 on audit logs API endpoints
- [ ] Non-admin user gets 403 on content admin API endpoints
- [ ] Admin user can access both pages
- [ ] Admin user can perform all actions
- [ ] Audit logs only show actions performed by admins

---

## Security Tests

- [ ] No SQL injection possible in search/filter inputs
- [ ] No XSS possible in content display (body text is escaped)
- [ ] Audit logs cannot be deleted or modified by anyone
- [ ] Audit logs table has no update/delete policies for anyone
- [ ] Content soft delete cannot be bypassed
- [ ] Content restore checks deleted_at is not null

---

## RLS Tests

- [ ] admin_audit_logs: only platform admins can read
- [ ] admin_audit_logs: no one can write except via server actions
- [ ] content: admin can read all content (bypasses workspace RLS)
- [ ] content: admin can update any content
- [ ] content: admin can soft delete any content

---

## Mobile Tests (375px)

### Audit Logs Page
- [ ] Page header stacks correctly
- [ ] Stats cards stack vertically
- [ ] Search input is full-width
- [ ] Filter dropdowns are full-width
- [ ] Table scrolls horizontally
- [ ] Table columns are readable
- [ ] Pagination controls stack
- [ ] Detail drawer is full-width

### Content Admin Page
- [ ] Page header stacks correctly
- [ ] Stats cards stack vertically
- [ ] Search input is full-width
- [ ] Filter dropdowns are full-width
- [ ] Table scrolls horizontally
- [ ] Bulk selection checkboxes are large enough (44x44px)
- [ ] Bulk actions bar is full-width
- [ ] Detail drawer is full-width
- [ ] Edit drawer is full-width
- [ ] Form inputs are full-width

---

## Accessibility Tests

### Audit Logs Page
- [ ] All interactive elements have focus ring
- [ ] Tab order is logical
- [ ] Enter submits search
- [ ] Escape closes detail drawer
- [ ] Screen reader announces row count
- [ ] Screen reader announces filter changes

### Content Admin Page
- [ ] All interactive elements have focus ring
- [ ] Tab order is logical through table
- [ ] Tab order is logical through filters
- [ ] Tab order is logical through bulk actions
- [ ] Enter submits search
- [ ] Escape closes detail drawer
- [ ] Escape closes edit drawer
- [ ] Screen reader announces selected count
- [ ] Screen reader announces table sort

---

## Regression Tests

- [ ] Existing owner pages still work (users, workspaces, plans, subscriptions)
- [ ] Existing admin actions still work
- [ ] Existing audit logging (if any) still works
- [ ] No TypeScript errors introduced
- [ ] No console errors on any existing page

---

## Edge Cases

### Audit Logs
- [ ] Empty database: page shows empty state
- [ ] Very large number of logs: pagination works, no performance issues
- [ ] Logs with null metadata: drawer shows empty metadata section
- [ ] Logs with complex metadata: drawer shows pretty-printed JSON
- [ ] Date range with no results: shows empty state

### Content Admin
- [ ] Empty database: page shows empty state
- [ ] Very long content title: truncates in table, shows full in detail
- [ ] Very long content body: scrolls in detail drawer
- [ ] Content with no workspace: shows "No workspace" or handles gracefully
- [ ] Content with no user: shows "No user" or handles gracefully
- [ ] Content with null scheduled_at: shows "-" in table
- [ ] Content with null published_at: shows "-" in table
- [ ] Bulk select all on page with 1000+ items: performs acceptably
- [ ] Edit content with very long text: form handles large inputs

---

## Failure Scenarios

### Audit Logs
- [ ] Database connection fails: shows error state with retry
- [ ] RPC function fails: shows error state with retry
- [ ] Invalid filter values: handled gracefully, shows empty or error

### Content Admin
- [ ] Database connection fails: shows error state with retry
- [ ] Content not found: shows error toast
- [ ] Update content fails: shows error in drawer, doesn't close
- [ ] Delete content fails: shows error toast, doesn't deselect
- [ ] Bulk delete fails partially: shows error, rolls back or reports partial success

---

## Performance Checklist

- [ ] Audit logs page: initial load < 2s
- [ ] Audit logs page: search/filter < 500ms
- [ ] Content admin page: initial load < 2s
- [ ] Content admin page: search/filter < 500ms
- [ ] Content admin page: bulk select < 100ms for 100 items
- [ ] No layout shift when data loads
- [ ] Skeletons reserve correct space
- [ ] Images have explicit width/height
