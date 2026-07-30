# Phase 1: Audit Logs + Content Administration

**Duration:** 5 days
**Pillar:** Control

## Phase Goal

Give the platform owner complete visibility into all administrative actions and full control over user-generated content. Every admin mutation must be logged, and content must be searchable, filterable, and moderatable.

## Why This Phase Now

Before expanding admin capabilities (members, support, publishing), we need:
1. **Audit trail** — Track every admin action for accountability and debugging
2. **Content moderation** — View, edit, and remove user content that violates policies

Without these, adding more admin features creates unmonitored power that cannot be audited or reversed.

## Scope

### Audit Logs System
- `admin_audit_logs` table with: admin_id, action, target_type, target_id, metadata, created_at
- `AuditService` — centralized logging for all admin mutations
- Automatic logging on every admin action (users, workspaces, plans, subscriptions, content)
- Audit logs page: list, search, filter by action/admin/target/date, detail view

### Content Administration
- Content list page: searchable, filterable (workspace, status, date, platform), sortable
- Content detail drawer: full content info, publish status, metadata
- Content actions: view, edit, soft delete, restore, bulk delete/restore
- Content moderation: mark as inappropriate, add notes
- Publish status overview: see queued/publishing/published/failed content

### Hardening Included
- All states: loading (skeleton), empty (helpful message), error (retry)
- Mobile responsive (375px)
- Keyboard navigation (Tab, Enter, Escape)
- Audit logging on every mutation
- Permission checks on every action

## Dependencies

- Subscription Foundation (0020 migration) — already deployed
- Existing admin patterns: `requirePlatformAdmin()`, revalidation, table UI
- Existing RPC: `is_platform_admin()` — already works

## Expected Result

The owner can:
- View a complete, searchable audit trail of all admin actions
- See every mutation with: who, what, when, on what, with what data
- Search, filter, and export audit logs
- View all content across all workspaces
- Search content by: text, workspace, user, status, date, platform
- Filter content by: status, scheduled date, platform, workspace
- Edit any content item (as if they were the owner)
- Soft delete content (with restore capability)
- Bulk select and delete/restore multiple content items
- View content detail with full metadata and publish status

## Definition of Done

- [ ] Audit logs table exists with correct schema
- [ ] AuditService created and integrated with all existing admin actions
- [ ] Every admin mutation creates an audit log entry
- [ ] Audit logs page renders with live data
- [ ] Audit logs: search, filter, sort, pagination all work
- [ ] Content admin page renders with live data
- [ ] Content: search, filter, sort, pagination all work
- [ ] Content detail drawer shows full info
- [ ] Content edit works (title, body, status, scheduled_at, platform)
- [ ] Content soft delete works (deleted_at set, not dropped)
- [ ] Content restore works
- [ ] Bulk content actions work (select multiple, bulk delete/restore)
- [ ] All states: loading (skeleton), empty (helpful message), error (retry)
- [ ] Mobile responsive (375px)
- [ ] Keyboard navigation (Tab, Enter, Escape)
- [ ] Zero console errors on /owner/audit-logs and /owner/content
- [ ] TypeScript compiles clean (`tsc --noEmit` exits 0)
- [ ] Non-admin users get 403 on both pages
- [ ] All audit events have correct metadata (action, target_type, target_id)

## Risks

- **Audit log volume** — High-traffic platforms may generate many logs; consider archiving strategy
- **Content table size** — Large platforms may have thousands of content items; ensure pagination is efficient
- **Cross-workspace queries** — Content queries must respect workspace isolation for display but allow admin to see all

## Architecture Notes

### Reuse Existing Patterns
- Use `requirePlatformAdmin()` from `admin-workspaces.ts` for all auth checks
- Use existing table UI patterns: Card, Skeleton, EmptyState, ConfirmDialog
- Use existing Drawer pattern for detail/edit views
- Use existing sortable table header pattern
- Use existing pagination pattern

### New Patterns to Establish
- `AuditService.log()` — centralized audit logging called from all admin actions
- Automatic audit logging via server action wrapper or middleware
- Content moderation states: active, flagged, hidden, deleted

### Database Design
- `admin_audit_logs` — append-only, never delete, indexed by created_at and admin_id
- Content queries: join with workspaces and users for display, but filter by workspace for non-admins
- Soft delete on content: use existing `deleted_at` column

### Server Actions Structure
- `admin-audit.ts` — audit log CRUD + AuditService
- `admin-content.ts` — content admin CRUD (reuse existing content actions where possible)

### UI Structure
- `/owner/audit-logs/page.tsx` — audit logs list with filters
- `/owner/content/page.tsx` — content admin with search/filter/sort/pagination
- Shared components: AuditEventDrawer, ContentDetailDrawer, ContentEditDrawer
