# Phase 2 — QA Checklist

## Workspace Members Page

### Functional Tests
- [ ] Page loads without errors
- [ ] Page header renders correctly ("Workspace Members")
- [ ] Stats cards show correct counts (Total, Owners, Editors, Viewers)
- [ ] Stats cards update when filters change

### Search
- [ ] Search input debounces correctly (300ms)
- [ ] Search filters by member email
- [ ] Search filters by member name
- [ ] Search is case-insensitive
- [ ] Search clears when input is empty
- [ ] Search results update table correctly

### Filters
- [ ] Workspace filter dropdown shows all workspaces
- [ ] Workspace filter correctly filters members
- [ ] Role filter shows all roles (Owner, Editor, Viewer)
- [ ] Role filter correctly filters members
- [ ] Status filter shows all statuses (Active, Suspended)
- [ ] Status filter correctly filters members
- [ ] Multiple filters combine correctly (AND logic)
- [ ] Clearing all filters shows all members

### Sorting
- [ ] Default sort is by created_at descending
- [ ] Clicking Email header sorts alphabetically
- [ ] Clicking Name header sorts alphabetically
- [ ] Clicking Workspace header sorts alphabetically
- [ ] Clicking Role header sorts by role
- [ ] Clicking Joined header sorts by date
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
- [ ] All columns render: Email, Name, Workspace, Role, Status, Joined
- [ ] Email is clickable (links to user detail or mailto)
- [ ] Name shows display name or "-" if not set
- [ ] Workspace shows workspace name
- [ ] Role shows badge with color (Owner=purple, Editor=blue, Viewer=gray)
- [ ] Status shows badge (Active=green, Suspended=orange)
- [ ] Joined shows formatted date

### Bulk Selection
- [ ] Checkbox per row works
- [ ] Select all checkbox selects all visible items
- [ ] Selected count updates correctly
- [ ] Selected count shows "X members selected"
- [ ] Bulk actions bar appears when items selected
- [ ] Bulk actions bar disappears when no items selected

### Row Actions
- [ ] Actions menu opens on click
- [ ] View: opens detail drawer
- [ ] Change Role: opens edit drawer
- [ ] Remove: shows confirm dialog, then removes from workspace
- [ ] Suspend: shows confirm dialog, then suspends member
- [ ] Actions disabled when loading

### Bulk Actions
- [ ] Change Role: dropdown with all roles
- [ ] Change Role: updates all selected members
- [ ] Remove Selected: shows confirm dialog with count
- [ ] Remove Selected: removes all selected members from their workspaces
- [ ] Clear Selection: deselects all items

### Detail Drawer
- [ ] Opens when clicking "View"
- [ ] Shows email
- [ ] Shows display name
- [ ] Shows role
- [ ] Shows status
- [ ] Shows list of workspaces they belong to
- [ ] Shows role in each workspace
- [ ] Shows joined date for each workspace
- [ ] Shows last active date if available
- [ ] Closes with X button
- [ ] Closes with Escape key
- [ ] Closes on backdrop click

### Edit Drawer (Change Role)
- [ ] Opens when clicking "Change Role"
- [ ] Shows current role
- [ ] Role dropdown shows all roles
- [ ] Warning shown when changing from Owner
- [ ] Form validates selection
- [ ] Save button updates role
- [ ] Save shows loading state
- [ ] Save shows success toast
- [ ] Save closes drawer on success
- [ ] Cancel button closes drawer without saving
- [ ] Changes reflected in table immediately

### Transfer Ownership Dialog
- [ ] Opens when changing a non-owner to Owner
- [ ] Shows workspace name
- [ ] Shows current owner email
- [ ] Shows new owner email
- [ ] Shows warning about irreversible change
- [ ] Requires "I understand" checkbox
- [ ] Confirm button transfers ownership
- [ ] Cancel button closes dialog
- [ ] Loading state during transfer
- [ ] Success toast on completion

### Confirm Dialogs
- [ ] Remove: shows "Remove member?" with warning
- [ ] Remove: shows "This member will lose access to [Workspace Name]"
- [ ] Remove: has Cancel and Remove buttons
- [ ] Remove: Remove button is danger style
- [ ] Bulk Remove: shows count of members to remove
- [ ] Suspend: shows "Suspend member?" with warning
- [ ] Suspend: shows "This member will be suspended from all workspaces"
- [ ] Suspend: has Cancel and Suspend buttons
- [ ] Suspend: Suspend button is danger style

### States
- [ ] Loading: skeleton stats cards + skeleton table rows
- [ ] Empty: "No workspace members found" with clear message
- [ ] Empty: shows "Try adjusting filters" when filters are active
- [ ] Error: shows error message + retry button
- [ ] Error: retry button reloads data

---

## Support Page

### Functional Tests
- [ ] Page loads without errors
- [ ] Page header renders correctly ("Support")
- [ ] Stats cards show correct counts (Open, Pending, Resolved, Closed)
- [ ] Stats cards update when filters change

### Search
- [ ] Search input debounces correctly
- [ ] Search filters by ticket subject
- [ ] Search filters by user email
- [ ] Search is case-insensitive
- [ ] Search clears when input is empty
- [ ] Search results update table correctly

### Filters
- [ ] Status filter dropdown shows all statuses
- [ ] Status filter correctly filters tickets
- [ ] Priority filter dropdown shows all priorities
- [ ] Priority filter correctly filters tickets
- [ ] Assigned filter shows all admins + "Unassigned"
- [ ] Assigned filter correctly filters tickets
- [ ] Date range filters work correctly
- [ ] Multiple filters combine correctly (AND logic)
- [ ] Clearing all filters shows all tickets

### Sorting
- [ ] Default sort is by created_at descending
- [ ] Clicking ID header sorts by ID
- [ ] Clicking Subject header sorts alphabetically
- [ ] Clicking User header sorts alphabetically
- [ ] Clicking Status header sorts by status
- [ ] Clicking Priority header sorts by priority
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
- [ ] All columns render: ID, Subject, User, Workspace, Status, Priority, Assigned, Date
- [ ] ID is short and readable
- [ ] Subject is truncated with ellipsis for long text
- [ ] User shows user email
- [ ] Workspace shows workspace name or "-" if not set
- [ ] Status shows badge with color (Open=blue, Pending=yellow, Resolved=green, Closed=gray)
- [ ] Priority shows badge with color (Low=gray, Medium=blue, High=orange, Critical=red)
- [ ] Assigned shows admin email or "Unassigned"
- [ ] Date shows formatted created_at

### Row Actions
- [ ] Actions menu opens on click
- [ ] View: opens detail drawer
- [ ] Reply: opens reply form in drawer
- [ ] Change Status: opens status dropdown
- [ ] Change Priority: opens priority dropdown
- [ ] Assign: opens assign dropdown
- [ ] Close: shows confirm dialog, then closes ticket
- [ ] Actions disabled when loading

### Detail Drawer
- [ ] Opens when clicking "View"
- [ ] Shows ticket subject
- [ ] Shows ticket ID
- [ ] Shows user email
- [ ] Shows workspace (if applicable)
- [ ] Shows status badge
- [ ] Shows priority badge
- [ ] Shows assigned to
- [ ] Shows created date
- [ ] Shows resolved date if resolved
- [ ] Shows conversation thread
- [ ] Messages show in chronological order (oldest first)
- [ ] Each message shows: sender avatar/initial, sender name, timestamp
- [ ] Admin messages styled differently from user messages
- [ ] Shows reply input at bottom
- [ ] Shows status dropdown
- [ ] Shows priority dropdown
- [ ] Shows assign dropdown
- [ ] Shows close button

### Reply Form
- [ ] Textarea for message (required)
- [ ] Attachment button (ready for future implementation)
- [ ] Submit button
- [ ] Form validates required field
- [ ] Form shows error if validation fails
- [ ] Submit adds message to thread
- [ ] Submit clears textarea
- [ ] Submit updates ticket updated_at
- [ ] If ticket was 'open' and sender is admin, sets status to 'pending'
- [ ] Loading state during submit
- [ ] Success toast on submit

### Status/Priority/Assign Selects
- [ ] Status dropdown shows all statuses
- [ ] Current status pre-selected
- [ ] Changing status updates ticket
- [ ] Priority dropdown shows all priorities
- [ ] Current priority pre-selected
- [ ] Changing priority updates ticket
- [ ] Assign dropdown shows all admins + "Unassigned"
- [ ] Current assignee pre-selected
- [ ] Changing assignee updates ticket
- [ ] All selects show loading state during update

### Confirm Dialogs
- [ ] Close: shows "Close ticket?" with warning
- [ ] Close: shows "This will mark the ticket as closed and cannot be reopened"
- [ ] Close: has Cancel and Close buttons
- [ ] Close: Close button is primary style

### States
- [ ] Loading: skeleton stats cards + skeleton table rows
- [ ] Empty: "No support tickets found" with clear message
- [ ] Empty: shows "Users can create tickets from their settings page" when appropriate
- [ ] Error: shows error message + retry button
- [ ] Error: retry button reloads data

---

## Permission Tests

- [ ] Non-admin user redirected from /owner/members
- [ ] Non-admin user redirected from /owner/support
- [ ] Non-admin user gets 403 on members API endpoints
- [ ] Non-admin user gets 403 on support admin API endpoints
- [ ] Non-admin user CAN create support tickets (via user-facing form)
- [ ] Admin user can access both pages
- [ ] Admin user can perform all actions on members
- [ ] Admin user can perform all actions on support tickets

---

## Security Tests

- [ ] No SQL injection possible in search/filter inputs
- [ ] No XSS possible in ticket display (messages are escaped)
- [ ] Ownership transfer validates new owner is a member
- [ ] Ownership transfer validates current owner is the actual owner
- [ ] Cannot remove the last owner from a workspace
- [ ] Support tickets cannot be deleted (only closed)

---

## RLS Tests

- [ ] workspace_members: platform admins can read all
- [ ] workspace_members: platform admins can update role
- [ ] workspace_members: platform admins can remove members
- [ ] support_tickets: platform admins can read all
- [ ] support_tickets: platform admins can update all
- [ ] support_tickets: users can read their own tickets
- [ ] support_tickets: users can create tickets
- [ ] support_messages: platform admins can read all
- [ ] support_messages: platform admins can create messages
- [ ] support_messages: users can read messages on their own tickets
- [ ] support_messages: users can create messages on their own tickets

---

## Mobile Tests (375px)

### Members Page
- [ ] Page header stacks correctly
- [ ] Stats cards stack vertically
- [ ] Search input is full-width
- [ ] Filter dropdowns are full-width
- [ ] Table scrolls horizontally
- [ ] Bulk selection checkboxes are large enough (44x44px)
- [ ] Bulk actions bar is full-width
- [ ] Detail drawer is full-width
- [ ] Edit drawer is full-width

### Support Page
- [ ] Page header stacks correctly
- [ ] Stats cards stack vertically
- [ ] Search input is full-width
- [ ] Filter dropdowns are full-width
- [ ] Table scrolls horizontally
- [ ] Detail drawer is full-width
- [ ] Reply form is full-width

---

## Accessibility Tests

### Members Page
- [ ] All interactive elements have focus ring
- [ ] Tab order is logical through table
- [ ] Tab order is logical through filters
- [ ] Tab order is logical through bulk actions
- [ ] Enter submits search
- [ ] Escape closes detail drawer
- [ ] Escape closes edit drawer
- [ ] Screen reader announces selected count

### Support Page
- [ ] All interactive elements have focus ring
- [ ] Tab order is logical through table
- [ ] Tab order is logical through filters
- [ ] Tab order is logical through reply form
- [ ] Enter submits search
- [ ] Enter submits reply (if textarea focused)
- [ ] Escape closes detail drawer
- [ ] Screen reader announces message count

---

## Regression Tests

- [ ] Existing owner pages still work (users, workspaces, plans, subscriptions, audit-logs, content)
- [ ] Existing admin actions still work
- [ ] Existing audit logging still works
- [ ] No TypeScript errors introduced
- [ ] No console errors on any existing page

---

## Edge Cases

### Members
- [ ] Empty database: page shows empty state
- [ ] Member with no display name: shows email only
- [ ] Member belonging to multiple workspaces: shows all in detail drawer
- [ ] Member with suspended status: shows suspended badge
- [ ] Trying to transfer ownership to non-member: shows error
- [ ] Trying to remove last owner: shows error
- [ ] Bulk select all on page with 1000+ items: performs acceptably

### Support
- [ ] Empty database: page shows empty state
- [ ] Ticket with no workspace: shows "-" in workspace column
- [ ] Ticket with no assigned admin: shows "Unassigned"
- [ ] Ticket with very long subject: truncates in table, shows full in detail
- [ ] Ticket with very long message: scrolls in detail drawer
- [ ] Ticket with many messages: conversation thread scrolls
- [ ] Replying to closed ticket: shows error
- [ ] Changing status to same value: no-op or shows success

---

## Failure Scenarios

### Members
- [ ] Database connection fails: shows error state with retry
- [ ] Member not found: shows error toast
- [ ] Update role fails: shows error in drawer, doesn't close
- [ ] Transfer ownership fails: shows error, doesn't change role
- [ ] Remove member fails: shows error toast, doesn't deselect
- [ ] Bulk remove fails partially: shows error, reports partial success

### Support
- [ ] Database connection fails: shows error state with retry
- [ ] Ticket not found: shows error toast
- [ ] Create message fails: shows error, doesn't clear textarea
- [ ] Update ticket fails: shows error, doesn't change UI
- [ ] Close ticket fails: shows error toast

---

## Performance Checklist

- [ ] Members page: initial load < 2s
- [ ] Members page: search/filter < 500ms
- [ ] Members page: bulk select < 100ms for 100 items
- [ ] Support page: initial load < 2s
- [ ] Support page: search/filter < 500ms
- [ ] Support page: conversation thread load < 1s
- [ ] No layout shift when data loads
- [ ] Skeletons reserve correct space
