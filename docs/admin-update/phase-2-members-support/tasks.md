# Phase 2 — Implementation Tasks

## Phase A: Workspace Members Server Actions (Day 1)

- [ ] Review existing `workspace_members` table schema:
  - Verify columns: id, workspace_id, user_id, role, created_at, updated_at
  - Verify RLS policies allow platform admin access
  - Verify indexes exist for common queries

- [ ] Create `src/types/admin-members.ts`:
  - `WorkspaceMemberAdminRow` interface for table rows
  - `WorkspaceMemberAdminListParams` interface for query parameters
  - `WorkspaceMemberUpdateData` interface for editable fields (role only)
  - `MemberRole` type: 'owner' | 'editor' | 'viewer'

- [ ] Create `src/lib/actions/admin-members.ts`:
  - `getWorkspaceMembersList(params: WorkspaceMemberAdminListParams)` — paginated, searchable, filterable
    - Search: member email, member name, workspace name
    - Filter by: workspace_id, role, status
    - Sort by: email, name, role, workspace_name, created_at
    - Pagination: page, pageSize
    - Returns: { data: WorkspaceMemberAdminRow[], total: number }
    - Joins: users (email, display_name), workspaces (name)
  - `getWorkspaceMemberDetail(workspaceId: string, userId: string)` — single member with full info
  - `updateWorkspaceMemberRole(workspaceId: string, userId: string, role: MemberRole)` — change role
  - `transferWorkspaceOwnership(workspaceId: string, currentOwnerId: string, newOwnerId: string)` — transfer ownership
    - Validates new owner is a member of the workspace
    - Validates current owner is the actual owner
    - Updates workspace.owner_id
    - Updates workspace_members role: old owner → editor, new owner → owner
    - Logs audit event with both user IDs
  - `removeWorkspaceMember(workspaceId: string, userId: string)` — remove from workspace
    - Validates user is not the only owner of the workspace
    - Soft delete or hard delete based on existing pattern
  - `suspendWorkspaceMember(userId: string)` — suspend from all workspaces
    - Sets suspended_at on user_profiles
    - Logs audit event
  - All actions use `requirePlatformAdmin()`
  - All actions call `AuditService.log()` with appropriate action/metadata
  - All actions revalidate `/owner/members`

---

## Phase B: Workspace Members UI (Day 2)

- [ ] Create `src/app/owner/members/page.tsx`:
  - Page header: "Workspace Members" with description "Manage all team members across workspaces"
  - Stats cards: Total Members, Owners, Editors, Viewers
  - Search input with debounce (searches email and name)
  - Filter dropdowns:
    - Workspace (all workspaces + "All")
    - Role (All / Owner / Editor / Viewer)
    - Status (All / Active / Suspended)
  - Sortable table columns:
    - Email (text)
    - Name (text)
    - Workspace (text)
    - Role (badge with color: Owner=purple, Editor=blue, Viewer=gray)
    - Status (badge)
    - Joined (date)
  - Bulk selection: checkbox per row, select all, selected count
  - Actions menu per row: View, Change Role, Remove, Suspend
  - Bulk actions bar (appears when items selected): Change Role (dropdown), Remove Selected
  - Pagination controls

- [ ] Create `src/components/WorkspaceMemberDetailDrawer.tsx`:
  - Opens when user clicks "View" on a member
  - Shows: email, display name, role, status
  - Shows list of workspaces they belong to with role in each
  - Shows joined date for each workspace
  - Shows last active date if available
  - Close button

- [ ] Create `src/components/WorkspaceMemberEditDrawer.tsx`:
  - Opens when user clicks "Change Role" on a member
  - Shows current role
  - Role dropdown: Owner, Editor, Viewer
  - Warning if changing from Owner: "This will transfer ownership. The current owner will become an Editor."
  - Save button (updates role)
  - Cancel button
  - Loading state on save
  - Error display
  - Success toast on save

- [ ] Create `src/components/WorkspaceMemberBulkActionsBar.tsx`:
  - Shows when one or more items selected
  - Shows count: "X members selected"
  - Change Role dropdown: Owner, Editor, Viewer
  - Remove Selected button (with confirm dialog)
  - Clear Selection button

- [ ] Create `src/components/TransferOwnershipDialog.tsx`:
  - Opens when changing a member to Owner role (if they're not already owner)
  - Shows: "Transfer Ownership of [Workspace Name]"
  - Shows: "From: [Current Owner Email] → To: [New Owner Email]"
  - Shows: "The current owner will become an Editor. This cannot be undone without manual intervention."
  - Requires: "I understand" checkbox
  - Confirm button (transfers ownership)
  - Cancel button
  - Loading state

- [ ] Add members nav item to `OwnerSidebar.tsx`:
  - Icon: Users (from lucide-react)
  - Label: "Members"
  - Href: /owner/members
  - Position: after Users, before Subscriptions

- [ ] All states:
  - Loading: skeleton stats cards + skeleton table rows
  - Empty: "No workspace members found" with helpful message
  - Error: error message + retry button

---

## Phase C: Support Database + Server Actions (Day 3)

- [ ] Create migration `0025_support_tickets.sql`:
  - Create `support_tickets` table:
    - `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
    - `user_id UUID REFERENCES auth.users(id)`
    - `workspace_id UUID REFERENCES workspaces(id)` (nullable, for workspace-specific issues)
    - `subject TEXT NOT NULL`
    - `status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'pending', 'resolved', 'closed'))`
    - `priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical'))`
    - `assigned_to UUID REFERENCES auth.users(id)` (nullable, admin assigned to ticket)
    - `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`
    - `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`
    - `resolved_at TIMESTAMPTZ` (nullable)
    - `resolved_by UUID REFERENCES auth.users(id)` (nullable)
  - Create `support_messages` table:
    - `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
    - `ticket_id UUID NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE`
    - `sender_id UUID NOT NULL REFERENCES auth.users(id)`
    - `message TEXT NOT NULL`
    - `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`
    - `attachments JSONB DEFAULT '[]'` (array of attachment URLs for future use)
  - Add indexes:
    - `idx_support_tickets_user_id` on support_tickets(user_id)
    - `idx_support_tickets_status` on support_tickets(status)
    - `idx_support_tickets_priority` on support_tickets(priority)
    - `idx_support_tickets_created_at` on support_tickets(created_at)
    - `idx_support_messages_ticket_id` on support_messages(ticket_id)
    - `idx_support_messages_created_at` on support_messages(created_at)
  - Enable RLS on both tables with platform admin full access
  - Create RLS policies for users to read their own tickets

- [ ] Create `src/types/admin-support.ts`:
  - `SupportTicket` interface matching table schema
  - `SupportTicketListParams` interface for query parameters
  - `SupportTicketCreateData` interface for creating tickets
  - `SupportTicketUpdateData` interface for updating tickets
  - `SupportMessage` interface matching table schema
  - `SupportTicketStatus` type: 'open' | 'pending' | 'resolved' | 'closed'
  - `SupportTicketPriority` type: 'low' | 'medium' | 'high' | 'critical'

- [ ] Create `src/lib/actions/admin-support.ts`:
  - `getSupportTicketsList(params: SupportTicketListParams)` — paginated, searchable, filterable
    - Search: subject, user email
    - Filter by: status, priority, assigned_to, date range
    - Sort by: created_at, updated_at, priority
    - Pagination: page, pageSize
    - Returns: { data: SupportTicket[], total: number }
    - Joins: users (email, display_name), assigned_admin (email)
  - `getSupportTicketDetail(id: string)` — ticket + all messages + user info
  - `createSupportTicket(data: SupportTicketCreateData)` — create new ticket
    - Validates required fields
    - Sets created_by to current user
    - Creates initial message if provided
    - Logs audit event
  - `createSupportMessage(ticketId: string, message: string)` — add reply to ticket
    - Validates ticket exists and is not closed
    - Sets sender_id to current user
    - Updates ticket.updated_at
    - If status was 'open' and sender is admin, set status to 'pending'
    - Logs audit event
  - `updateSupportTicket(id: string, data: SupportTicketUpdateData)` — update ticket
    - Can update: status, priority, assigned_to
    - Validates status transitions (open → pending → resolved → closed)
    - If status = 'resolved' or 'closed', sets resolved_at and resolved_by
    - Logs audit event
  - `closeSupportTicket(id: string)` — convenience wrapper for status = 'closed'
  - All actions use `requirePlatformAdmin()` except create (users can create tickets)
  - All admin actions call `AuditService.log()` with appropriate action/metadata
  - All actions revalidate `/owner/support`

---

## Phase D: Support UI (Day 4)

- [ ] Create `src/app/owner/support/page.tsx`:
  - Page header: "Support" with description "User support tickets and inquiries"
  - Stats cards: Open, Pending, Resolved, Closed
  - Search input with debounce (searches subject and user email)
  - Filter dropdowns:
    - Status (All / Open / Pending / Resolved / Closed)
    - Priority (All / Low / Medium / High / Critical)
    - Assigned to (All / Unassigned / list of admins)
    - Date range (today, yesterday, last 7 days, last 30 days, custom)
  - Sortable table columns:
    - ID (short UUID or sequential number)
    - Subject (text, truncate long subjects)
    - User (email)
    - Workspace (text, nullable)
    - Status (badge with color: Open=blue, Pending=yellow, Resolved=green, Closed=gray)
    - Priority (badge with color: Low=gray, Medium=blue, High=orange, Critical=red)
    - Assigned (admin email or "Unassigned")
    - Date (created_at, formatted)
  - Actions menu per row: View, Reply, Change Status, Change Priority, Assign, Close
  - Pagination controls

- [ ] Create `src/components/SupportTicketDetailDrawer.tsx`:
  - Opens when user clicks "View" on a ticket
  - Shows: subject, ticket ID, user email, workspace (if applicable)
  - Shows: status badge, priority badge, assigned to, created date
  - Shows: conversation thread (messages in chronological order)
    - Each message: sender avatar/initial, sender name, timestamp, message body
    - Admin messages on right side, user messages on left side (or different styling)
  - Shows: Reply input at bottom (for admin)
  - Shows: Change Status dropdown
  - Shows: Change Priority dropdown
  - Shows: Assign dropdown
  - Shows: Close button
  - All actions work inline (no need to close drawer)

- [ ] Create `src/components/SupportTicketReplyForm.tsx`:
  - Textarea for message (required)
  - Attachment button (ready for future implementation)
  - Submit button
  - Loading state
  - Error display
  - Success: adds message to thread, clears textarea

- [ ] Create `src/components/SupportTicketStatusSelect.tsx`:
  - Dropdown with all statuses
  - Current status pre-selected
  - On change: updates ticket status
  - Shows loading state during update

- [ ] Create `src/components/SupportTicketPrioritySelect.tsx`:
  - Dropdown with all priorities
  - Current priority pre-selected
  - On change: updates ticket priority
  - Shows loading state during update

- [ ] Create `src/components/SupportTicketAssignSelect.tsx`:
  - Dropdown with all platform admins + "Unassigned"
  - Current assignee pre-selected
  - On change: updates ticket assigned_to
  - Shows loading state during update

- [ ] Update support nav item in `OwnerSidebar.tsx`:
  - Icon: MessageSquare (from lucide-react)
  - Label: "Support"
  - Href: /owner/support
  - Position: after Subscriptions, before Analytics (or keep existing position)

- [ ] All states:
  - Loading: skeleton stats cards + skeleton table rows
  - Empty: "No support tickets found" with helpful message
  - Error: error message + retry button

---

## Phase E: Integration + Polish (Day 5)

- [ ] Verify workspace members works end-to-end:
  - Test: search members by email
  - Test: filter by workspace
  - Test: filter by role
  - Test: view member detail
  - Test: change member role
  - Test: transfer ownership (with confirmation)
  - Test: remove member
  - Test: suspend member
  - Test: bulk role change
  - Test: bulk remove

- [ ] Verify support system works end-to-end:
  - Test: create ticket (as user)
  - Test: view ticket list (as admin)
  - Test: view ticket detail
  - Test: reply to ticket
  - Test: change ticket status
  - Test: change ticket priority
  - Test: assign ticket
  - Test: close ticket
  - Test: search tickets
  - Test: filter tickets

- [ ] Verify all states on both pages:
  - Loading states render correctly
  - Empty states show helpful messages
  - Error states show retry option

- [ ] Verify mobile responsive (375px):
  - Tables scroll horizontally or switch to card layout
  - Filters stack vertically
  - Drawers are full-width

- [ ] Verify keyboard navigation:
  - Tab order is logical
  - Enter submits forms
  - Escape closes drawers
  - Arrow keys in filters

- [ ] Verify audit logging:
  - All member actions create audit logs
  - All support actions create audit logs

- [ ] Run `tsc --noEmit` and fix any errors
- [ ] Manual QA pass (see qa.md)
- [ ] Write Phase 2 retrospective
