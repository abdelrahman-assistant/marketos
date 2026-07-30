# Phase 1 — Implementation Tasks

## Phase A: Audit Logs Database + Service (Day 1)

- [ ] Create migration `0024_admin_audit_logs.sql`:
  - Create `admin_audit_logs` table:
    - `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
    - `admin_id UUID REFERENCES auth.users(id)`
    - `action TEXT NOT NULL` (e.g., 'create_plan', 'update_user', 'delete_content')
    - `target_type TEXT NOT NULL` (e.g., 'plan', 'user', 'workspace', 'content')
    - `target_id UUID` (the id of the affected entity)
    - `metadata JSONB DEFAULT '{}'` (previous values, new values, reason, etc.)
    - `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`
  - Add index on `created_at` for time-based queries
  - Add index on `admin_id` for admin-specific queries
  - Add index on `target_type, target_id` for entity-specific queries
  - Add index on `action` for action-based filtering
  - Enable RLS with platform admin full access policy

- [ ] Create `src/lib/services/AuditService.ts`:
  - `log(action: string, targetType: string, targetId: string, metadata?: Record<string, unknown>, adminId?: string)` — main logging function
  - Automatically gets admin_id from current session if not provided
  - Validates required fields
  - Calls supabase client to insert into admin_audit_logs
  - Returns the created audit log entry
  - Export `AuditAction` type for consistent action naming

- [ ] Create `src/types/audit.ts`:
  - `AuditLog` interface matching table schema
  - `AuditLogListParams` interface for list query parameters
  - `AuditAction` type: union of all possible admin action strings

- [ ] Verify migration runs without errors in Supabase SQL Editor

---

## Phase B: Audit Logs Server Actions (Day 1-2)

- [ ] Create `src/lib/actions/admin-audit.ts`:
  - `getAuditLogsList(params: AuditLogListParams)` — paginated, searchable, filterable list
    - Filter by: action, admin_id, target_type, target_id, date range
    - Sort by: created_at (desc default)
    - Search: full-text search across action, target_type, metadata
    - Pagination: page, pageSize
    - Returns: { data: AuditLog[], total: number }
  - `getAuditLogDetail(id: string)` — single audit log with formatted metadata
  - `exportAuditLogs(params: AuditLogListParams)` — CSV export of filtered logs
  - All actions use `requirePlatformAdmin()` from `admin-workspaces.ts`
  - All actions revalidate `/owner/audit-logs`

- [ ] Integrate AuditService into existing admin actions:
  - `admin-users.ts`: log on updateUser, suspendUser, unsuspendUser
  - `admin-workspaces.ts`: log on createWorkspace, updateWorkspace, suspendWorkspace, archiveWorkspace, restoreWorkspace
  - `admin-plans.ts`: log on createPlan, updatePlan, archivePlan, restorePlan
  - `admin-subscriptions.ts`: log on adminChangePlan, adminCancelSubscription, adminReactivateSubscription
  - Use consistent action names: `create_<entity>`, `update_<entity>`, `delete_<entity>`, `restore_<entity>`

---

## Phase C: Audit Logs UI (Day 2)

- [ ] Create `src/app/owner/audit-logs/page.tsx`:
  - Page header: "Audit Logs" with description
  - Stats cards: Total logs, Today's logs, This week's logs, Unique admins
  - Search input with debounce (searches action, target_type, metadata)
  - Filter dropdowns:
    - Action type (all actions from AuditAction type)
    - Admin (list of platform admins)
    - Target type (all target types)
    - Date range (today, yesterday, last 7 days, last 30 days, custom)
  - Sortable table columns:
    - Action (text)
    - Admin (email)
    - Target Type (text)
    - Target ID (truncated UUID)
    - Date (formatted timestamp)
  - Actions menu per row: View details
  - Pagination controls
  - Export button (CSV download)

- [ ] Create `src/components/AuditLogDetailDrawer.tsx`:
  - Opens when user clicks "View details" on a log entry
  - Shows: action, admin email, target type, target ID, timestamp
  - Shows formatted metadata (pretty-printed JSON)
  - Shows related entity link if applicable (e.g., link to user, workspace, plan)
  - Close button

- [ ] Add audit-logs nav item to `OwnerSidebar.tsx`:
  - Icon: Clock (from lucide-react)
  - Label: "Audit Logs"
  - Href: /owner/audit-logs
  - Position: after Settings, before System Health

- [ ] All states:
  - Loading: skeleton table + skeleton stats cards
  - Empty: "No audit logs found" with helpful message
  - Error: error message + retry button

---

## Phase D: Content Admin Server Actions (Day 2-3)

- [ ] Review existing content actions in `src/lib/actions/content.ts`:
  - Identify which can be reused for admin
  - Identify which need admin-specific variants

- [ ] Create `src/lib/actions/admin-content.ts`:
  - `getContentList(params: ContentAdminListParams)` — paginated, searchable, filterable
    - Search: content title, body text
    - Filter by: workspace_id, user_id, status, platform, date range, deleted status
    - Sort by: created_at, updated_at, scheduled_at, title
    - Pagination: page, pageSize
    - Returns: { data: ContentAdminRow[], total: number }
    - Joins: workspace name, user email, platform info
  - `getContentDetail(id: string)` — full content with all metadata
  - `updateContent(id: string, data: ContentUpdateData)` — admin update (bypasses ownership check)
  - `deleteContent(id: string)` — soft delete (sets deleted_at)
  - `restoreContent(id: string)` — restore from soft delete (sets deleted_at to null)
  - `bulkDeleteContent(ids: string[])` — soft delete multiple
  - `bulkRestoreContent(ids: string[])` — restore multiple
  - All actions use `requirePlatformAdmin()`
  - All actions call `AuditService.log()` with appropriate action/metadata
  - All actions revalidate `/owner/content`

- [ ] Create `src/types/admin-content.ts`:
  - `ContentAdminRow` interface for table rows
  - `ContentAdminListParams` interface for query parameters
  - `ContentUpdateData` interface for editable fields

---

## Phase E: Content Admin UI (Day 3-4)

- [ ] Create `src/app/owner/content/page.tsx`:
  - Page header: "Content" with description "Manage all user content across workspaces"
  - Stats cards: Total, Published, Scheduled, Draft, Deleted
  - Search input with debounce (searches title and body)
  - Filter dropdowns:
    - Workspace (all workspaces + "All")
    - User (searchable select or "All")
    - Status (All / Draft / Ready / Scheduled / Published / Failed / Deleted)
    - Platform (All / Facebook / Instagram / Twitter / LinkedIn)
    - Date range (today, yesterday, last 7 days, last 30 days, custom)
  - Sortable table columns:
    - Title (text, truncate long titles)
    - Workspace (text)
    - User (email)
    - Platform (badge)
    - Status (badge with color)
    - Scheduled (date or "-")
    - Published (date or "-")
    - Date (created_at, formatted)
  - Bulk selection: checkbox per row, select all, selected count
  - Actions menu per row: View, Edit, Delete, Restore (if deleted)
  - Bulk actions bar (appears when items selected): Delete Selected, Restore Selected
  - Pagination controls

- [ ] Create `src/components/ContentDetailDrawer.tsx`:
  - Opens when user clicks "View" on a content item
  - Shows: title, body, platform, status, scheduled_at, published_at, created_at, updated_at
  - Shows workspace and user info
  - Shows publish status and error if failed
  - Shows metadata: AI generations used, word count, character count
  - Close button

- [ ] Create `src/components/ContentEditDrawer.tsx`:
  - Opens when user clicks "Edit" on a content item
  - Form fields: title (required), body (required), platform, status, scheduled_at
  - Platform select: Facebook, Instagram, Twitter, LinkedIn
  - Status select: Draft, Ready, Scheduled
  - Scheduled_at: date/time picker
  - Save button (updates content)
  - Cancel button
  - Loading state on save
  - Error display
  - Success toast on save

- [ ] Create `src/components/ContentBulkActionsBar.tsx`:
  - Shows when one or more items selected
  - Shows count: "X items selected"
  - Delete Selected button (with confirm dialog)
  - Restore Selected button (with confirm dialog)
  - Clear Selection button

- [ ] Add content nav item to `OwnerSidebar.tsx`:
  - Icon: FileText (from lucide-react)
  - Label: "Content"
  - Href: /owner/content
  - Position: after Workspaces, before Subscriptions

- [ ] All states:
  - Loading: skeleton table + skeleton stats cards
  - Empty: "No content found" with helpful message + clear filters link
  - Error: error message + retry button

---

## Phase F: Integration + Polish (Day 4-5)

- [ ] Verify audit logging works for all existing admin actions:
  - Test: create plan → verify audit log created
  - Test: update user → verify audit log created
  - Test: suspend workspace → verify audit log created
  - Test: change subscription plan → verify audit log created

- [ ] Verify content admin works end-to-end:
  - Test: search content by title
  - Test: filter by workspace
  - Test: filter by status
  - Test: view content detail
  - Test: edit content
  - Test: delete content → verify soft delete
  - Test: restore content
  - Test: bulk delete/restore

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

- [ ] Run `tsc --noEmit` and fix any errors
- [ ] Manual QA pass (see qa.md)
- [ ] Write Phase 1 retrospective
