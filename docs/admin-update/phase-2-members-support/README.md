# Phase 2: Workspace Members + Support System

**Duration:** 5 days
**Pillar:** Control + Support

## Phase Goal

Give the platform owner complete control over team membership across all workspaces and a full support ticket system for customer inquiries. Admins must be able to manage who has access to what, and track/resolve user issues.

## Why This Phase Now

Phase 1 established audit logging and content moderation. Now we need:
1. **Team management** — View and manage all workspace members, reassign ownership, control access
2. **Support system** — Track user inquiries, respond to tickets, maintain conversation history

Without these, the platform owner cannot manage teams at scale or provide customer support.

## Scope

### Workspace Members Administration
- Members list page: all workspace members across all workspaces
- Filter by: workspace, role (owner/editor/viewer), status (active/suspended), search by email/name
- Sort by: email, name, role, workspace, joined date
- Member detail: view member info, workspaces they belong to, permissions
- Member actions: change role, transfer ownership, remove from workspace, suspend member
- Ownership transfer: validate new owner, confirm with both parties, log the transfer
- Bulk actions: select multiple members, bulk role change, bulk remove

### Support Ticket System
- Tickets list page: all support tickets
- Filter by: status (open/pending/resolved/closed), priority (low/medium/high/critical), date range
- Search by: subject, user email, ticket ID
- Sort by: created_at, updated_at, priority, status
- Ticket detail: full conversation thread, user info, metadata
- Ticket actions: reply, change status, change priority, assign to admin, close
- Conversation thread: chronological messages, sender info, timestamps
- Attachments: ready for future implementation (file upload infrastructure)
- Notifications: email notifications for new tickets and replies (if email configured)

### Hardening Included
- All states: loading (skeleton), empty (helpful message), error (retry)
- Mobile responsive (375px)
- Keyboard navigation (Tab, Enter, Escape)
- Audit logging on every mutation
- Permission checks on every action

## Dependencies

- Phase 1 (Audit Logs + Content Admin) — audit service must be active
- Subscription Foundation (0020 migration) — workspace_members table exists
- Existing admin patterns: `requirePlatformAdmin()`, revalidation, table UI

## Expected Result

The owner can:
- View all workspace members across all workspaces in one place
- Search members by email or name
- Filter members by workspace, role, or status
- View member details including all workspaces they belong to
- Change a member's role (owner → editor, editor → viewer, etc.)
- Transfer workspace ownership to another member (with confirmation)
- Remove a member from a workspace
- Suspend a member from all workspaces
- View all support tickets
- Search tickets by subject, user, or ID
- Filter tickets by status and priority
- View full conversation thread for each ticket
- Reply to tickets (as admin)
- Change ticket status (open → pending → resolved → closed)
- Change ticket priority
- Assign tickets to specific admins
- Close tickets

## Definition of Done

- [ ] Workspace members table exists and is queryable
- [ ] Members admin page renders with live data
- [ ] Members: search, filter, sort, pagination all work
- [ ] Member detail drawer shows full info
- [ ] Change role works with validation
- [ ] Transfer ownership works with confirmation from both parties
- [ ] Remove member works with confirmation
- [ ] Suspend member works
- [ ] Bulk member actions work
- [ ] Support tickets table exists with correct schema
- [ ] Support messages table exists with correct schema
- [ ] Support page renders with live data
- [ ] Support: search, filter, sort, pagination all work
- [ ] Ticket detail shows full conversation thread
- [ ] Reply to ticket works
- [ ] Change ticket status works
- [ ] Change ticket priority works
- [ ] Assign ticket works
- [ ] Close ticket works
- [ ] All states: loading, empty, error on both pages
- [ ] Mobile responsive (375px)
- [ ] Keyboard navigation (Tab, Enter, Escape)
- [ ] Zero console errors on /owner/members and /owner/support
- [ ] TypeScript compiles clean (`tsc --noEmit` exits 0)
- [ ] Non-admin users get 403 on both pages
- [ ] All mutations create audit log entries
- [ ] QA checklist passed
- [ ] Retrospective written

## Risks

- **Ownership transfer** — Must validate new owner exists and is a member of the workspace; must confirm with both current and new owner
- **Ticket volume** — High-traffic platforms may have many tickets; ensure pagination and search are efficient
- **Email notifications** — Requires email service configuration; implement as optional feature

## Architecture Notes

### Reuse Existing Patterns
- Use `requirePlatformAdmin()` from `admin-workspaces.ts` for all auth checks
- Use existing table UI patterns: Card, Skeleton, EmptyState, ConfirmDialog
- Use existing Drawer pattern for detail/edit views
- Use existing sortable table header pattern
- Use existing pagination pattern
- Use AuditService from Phase 1 for all logging

### New Patterns to Establish
- Ownership transfer: multi-step confirmation with both parties
- Conversation thread: chronological display of messages
- Ticket status workflow: open → pending → resolved → closed
- Priority system: low, medium, high, critical with visual indicators

### Database Design
- `workspace_members` — already exists from subscription foundation
- `support_tickets` — new table with: id, user_id, workspace_id, subject, status, priority, created_at, updated_at, resolved_at, resolved_by
- `support_messages` — new table with: id, ticket_id, sender_id, message, created_at
- Indexes on: support_tickets(user_id, status, priority, created_at), support_messages(ticket_id, created_at)

### Server Actions Structure
- `admin-members.ts` — workspace members CRUD
- `admin-support.ts` — support tickets and messages CRUD

### UI Structure
- `/owner/members/page.tsx` — workspace members admin
- `/owner/support/page.tsx` — support ticket system
- Shared components: MemberDetailDrawer, MemberEditDrawer, TicketDetailDrawer, TicketReplyDrawer

### Email Integration (Optional)
- Use `system_settings` to configure email provider
- Implement `sendSupportNotification()` service
- Send notifications for: new ticket, new reply, status change
- Graceful degradation if email not configured
