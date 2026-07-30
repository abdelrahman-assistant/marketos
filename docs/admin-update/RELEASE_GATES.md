# MarketOS — Admin Update Release Gates

Each gate is a set of conditions that must be met before moving to the next phase. If any condition fails, stop and fix before proceeding.

---

## Gate 0: Before Phase 1 Starts

The project must have a solid foundation before building Audit Logs and Content Admin.

- [ ] All existing migrations applied (0017-0023)
- [ ] All existing admin pages render without errors
- [ ] `requirePlatformAdmin()` works correctly (verifies is_platform_admin RPC)
- [ ] `tsc --noEmit` passes with zero errors
- [ ] Owner sidebar navigation works correctly
- [ ] Existing admin CRUD patterns verified (plans, workspaces, subscriptions, users)
- [ ] No console errors on any existing owner page

---

## Gate 1: Before Phase 2 Starts

Audit Logs and Content Admin must be fully functional before building Members and Support.

- [ ] Phase 1 QA passed (all items in phase-1-audit-content/qa.md checked)
- [ ] Audit Logs: table exists, RPC functions work, logging service active
- [ ] Every admin mutation logs to admin_audit_logs with correct metadata
- [ ] Content Admin: list, search, filter, view, edit, delete, restore all work
- [ ] Content moderation actions (delete, restore) create audit events
- [ ] Content detail drawer shows full content info + publish status
- [ ] Bulk content actions work (select multiple, bulk delete/restore)
- [ ] Content search works across all workspaces
- [ ] Content filters: by workspace, status, date range, platform
- [ ] All states: loading (skeleton), empty (helpful message), error (retry)
- [ ] Mobile responsive (375px) on all new pages
- [ ] Keyboard navigation works on all interactive elements
- [ ] Zero TypeScript errors in all new files
- [ ] Zero console errors on /owner/content and /owner/audit-logs
- [ ] Non-admin users get 403 on all new pages
- [ ] Retrospective written for Phase 1

---

## Gate 2: Before Phase 3 Starts

Workspace Members and Support must be production-ready before AI Usage and Feature Flags.

- [ ] Phase 2 QA passed (all items in phase-2-members-support/qa.md checked)
- [ ] Workspace Members: list all members across all workspaces
- [ ] Member filters: by workspace, role, status, search by email/name
- [ ] Member actions: change role, transfer ownership, remove from workspace
- [ ] Ownership transfer: validates new owner exists, confirms with both parties
- [ ] Support Tickets: create, read, update, close, reply all work
- [ ] Support conversation thread: messages show in chronological order
- [ ] Support filters: by status, priority, date, search by subject/user
- [ ] Support attachments: ready for future implementation
- [ ] Ticket status transitions: open -> pending -> resolved -> closed
- [ ] All states: loading, empty, error on both pages
- [ ] Mobile responsive on all new pages
- [ ] Keyboard navigation works
- [ ] Zero TypeScript errors
- [ ] Zero console errors on /owner/members and /owner/support
- [ ] Non-admin users get 403
- [ ] Retrospective written for Phase 2

---

## Gate 3: Before Phase 4 Starts

AI Usage and Feature Flags must be fully functional before Publishing Administration.

- [ ] Phase 3 QA passed (all items in phase-3-ai-feature-flags/qa.md checked)
- [ ] AI Usage: real tracking table with usage logs
- [ ] AI Usage: charts show real data (daily/weekly/monthly)
- [ ] AI Usage: limits enforced per plan (from plan_features)
- [ ] AI Usage: top users/workspaces by generation count
- [ ] Feature Flags: all flags come from database
- [ ] Feature Flags: no hardcoded values in UI
- [ ] Feature Flags: toggle persists across page refreshes
- [ ] Feature Flags: changes take effect immediately
- [ ] All states: loading, empty, error
- [ ] Mobile responsive
- [ ] Keyboard navigation
- [ ] Zero TypeScript errors
- [ ] Zero console errors on /owner/ai-usage and /owner/feature-flags
- [ ] Non-admin users get 403
- [ ] Retrospective written for Phase 3

---

## Gate 4: Before Phase 5 Starts

Publishing Administration must be production-ready before final polish.

- [ ] Phase 4 QA passed (all items in phase-4-publishing-control/qa.md checked)
- [ ] Publishing Queue: view all queued/publishing content
- [ ] Queue filters: by status, platform, workspace, date
- [ ] Retry failed posts: single and bulk retry
- [ ] Bulk cancel: cancel multiple scheduled posts
- [ ] Queue viewer: real-time status updates (polling)
- [ ] Worker status: shows publishing worker health
- [ ] Publishing history: complete log of all publishing attempts
- [ ] Dead jobs: view and retry failed publishing jobs
- [ ] Webhook logs: view incoming/outgoing webhook events
- [ ] Publishing metrics: success rate, failure rate, avg time
- [ ] Platform health: per-platform publishing status
- [ ] All states: loading, empty, error
- [ ] Mobile responsive
- [ ] Keyboard navigation
- [ ] Zero TypeScript errors
- [ ] Zero console errors on /owner/publishing
- [ ] Non-admin users get 403
- [ ] Retrospective written for Phase 4

---

## Gate 5: Admin Complete Gate

Everything must be polished and production-ready.

- [ ] Phase 5 QA passed (all items in phase-5-admin-polish/qa.md checked)
- [ ] Every admin page has loading, empty, and error states
- [ ] All admin layouts responsive at 375px (no horizontal scroll)
- [ ] Keyboard navigation works on all admin pages
- [ ] All console errors fixed (zero tolerance)
- [ ] TypeScript compiles with zero errors
- [ ] Soft delete verified on all new entities
- [ ] Cross-workspace isolation verified for all new features
- [ ] Toast notifications appear on all mutations
- [ ] Dark mode works on all admin pages
- [ ] Audit logging verified for all admin actions
- [ ] Permission checks verified (403 for non-admins)
- [ ] Lighthouse: Performance >= 80, Accessibility >= 90 on all admin pages
- [ ] All retrospectives written (Phases 1-5)
- [ ] All QA checklists passed (Phases 1-5)

---

## Final Admin Launch Gate 🚀

The Admin Dashboard can be considered complete only if ALL of the following pass.

### Infrastructure
- [ ] All admin migrations applied to production
- [ ] Database backups configured (daily, 7-day retention)

### Environment
- [ ] All environment variables set in production
- [ ] No secrets committed to git
- [ ] Production build succeeds (`npm run build`)

### Core Admin Flows (Tested on Production)
- [ ] Audit: view logs, filter by action/admin/target/date
- [ ] Content: search, filter, view, edit, delete, restore, bulk actions
- [ ] Members: list all, filter, change role, transfer ownership, remove
- [ ] Support: create ticket, reply, change status, close, search
- [ ] AI Usage: view charts, track usage, enforce limits
- [ ] Feature Flags: toggle, persists, takes effect immediately
- [ ] Publishing: view queue, retry failed, bulk cancel, view history

### Monitoring
- [ ] Error monitoring active for admin pages
- [ ] Admin action audit trail complete

### Security
- [ ] All RLS policies verified on production data
- [ ] All admin pages require platform admin
- [ ] No hardcoded values in admin code

### Quality
- [ ] All 5 phases complete
- [ ] All 5 retrospectives written
- [ ] All QA checklists passed
- [ ] No critical or high-severity bugs
- [ ] Performance acceptable (LCP < 2s)

---

## Decision

When all Admin Complete Gate items are checked:

1. Admin Dashboard is considered **production-ready**
2. All admin features are **fully functional**
3. All admin actions are **audited and trackable**
4. Platform owner has **complete control** over the system

If any Admin Complete Gate item fails → **DO NOT CONSIDER ADMIN COMPLETE**. Fix the failure, re-check the gate, then proceed.
