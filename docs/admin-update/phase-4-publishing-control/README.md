# Phase 4: Publishing Administration

**Duration:** 5 days
**Pillar:** Control + Reliability

## Phase Goal

Give the platform owner complete control over the publishing system: monitor the queue, retry failed posts, bulk manage publishing, and track publishing health across all platforms.

## Why This Phase Now

Phases 1-3 established audit, team management, and monitoring. Now we need:
1. **Publishing Queue Control** — View, retry, and cancel scheduled content
2. **Publishing Health** — Monitor worker status, dead jobs, and platform connectivity
3. **Webhook Logging** — Track incoming/outgoing webhook events for debugging
4. **Publishing Metrics** — Success rates, failure rates, average publishing time

Without these, the platform owner cannot ensure reliable publishing or debug issues.

## Scope

### Publishing Queue Administration
- Queue page: `/owner/publishing/queue` — view all queued/publishing content
- Filter by: status (queued, publishing, published, failed), platform, workspace, date
- Sort by: scheduled_at, created_at, status, platform
- Bulk actions: retry selected, cancel selected
- Single actions: retry, cancel, view details
- Real-time updates: auto-refresh queue status (poll every 30s)

### Publishing History
- History page: `/owner/publishing/history` — view all publishing attempts
- Filter by: status, platform, workspace, date range, user
- Sort by: published_at, created_at, status
- Export: CSV download of filtered history
- Detail view: full publishing details including error messages

### Publishing Health Dashboard
- Dashboard page: `/owner/publishing` (or `/owner/publishing/health`)
- Stats cards: Queue size, Publishing now, Published today, Failed today, Success rate
- Platform health: per-platform status (connected/disconnected, last successful publish)
- Worker status: publishing worker health, last heartbeat, uptime
- Dead jobs: list of failed jobs that need attention
- Webhook logs: recent webhook events with status

### Webhook Logging
- `webhook_logs` table: event_type, direction (incoming/outgoing), payload, status, timestamp
- Log all Paymob webhooks (incoming)
- Log all publishing webhooks (outgoing to Meta, etc.)
- Webhook detail: view full payload, response, error

### Publishing Metrics
- Success rate by platform (last 7/30/90 days)
- Failure rate by platform
- Average publishing time
- Publishing volume trends
- Error type breakdown

### Hardening Included
- All states: loading (skeleton), empty (helpful message), error (retry)
- Mobile responsive (375px)
- Keyboard navigation (Tab, Enter, Escape)
- Audit logging on every admin action
- Permission checks on every action

## Dependencies

- Phase 1 (Audit Logs) — audit service must be active
- Phase 2 (Members) — workspace member management for ownership context
- Publishing Foundation (0021 migration) — publish_logs table exists
- Meta Publishing (Sprint 2) — publishing infrastructure exists

## Expected Result

The owner can:
- View the complete publishing queue across all workspaces
- Filter and sort queued content
- Retry failed posts individually or in bulk
- Cancel scheduled posts individually or in bulk
- View publishing history with full details
- Monitor platform health and worker status
- View dead jobs and take action
- View webhook logs for debugging
- See publishing metrics and trends

## Definition of Done

- [ ] Publishing queue page renders with live data
- [ ] Queue: search/filter/sort all work
- [ ] Queue: retry single and bulk works
- [ ] Queue: cancel single and bulk works
- [ ] Queue: auto-refresh works (30s polling)
- [ ] Publishing history page renders with live data
- [ ] History: search/filter/sort all work
- [ ] History: export CSV works
- [ ] History: detail view shows full info
- [ ] Publishing health dashboard renders with live data
- [ ] Health: platform status cards work
- [ ] Health: worker status shows correctly
- [ ] Health: dead jobs list works
- [ ] Health: webhook logs work
- [ ] Webhook logs table exists
- [ ] Webhook logging integrated into Paymob handler
- [ ] Webhook logging integrated into publishing service
- [ ] Publishing metrics show correct data
- [ ] All states: loading, empty, error on all pages
- [ ] Mobile responsive (375px)
- [ ] Keyboard navigation (Tab, Enter, Escape)
- [ ] Zero console errors on all publishing pages
- [ ] TypeScript compiles clean (`tsc --noEmit` exits 0)
- [ ] Non-admin users get 403 on all pages
- [ ] All mutations create audit log entries
- [ ] QA checklist passed
- [ ] Retrospective written

## Risks

- **Queue volume** — High-traffic platforms may have many queued items; ensure pagination and filtering are efficient
- **Real-time updates** — Polling every 30s may impact performance; consider server-sent events for production
- **Retry logic** — Must handle token expiration, rate limits, and platform errors gracefully
- **Webhook payload size** — Large payloads may need truncation for storage

## Architecture Notes

### Reuse Existing Patterns
- Use `requirePlatformAdmin()` from `admin-workspaces.ts` for all auth checks
- Use existing table UI patterns: Card, Skeleton, EmptyState, ConfirmDialog
- Use existing Drawer pattern for detail views
- Use existing sortable table header pattern
- Use existing pagination pattern
- Use AuditService from Phase 1 for all logging

### New Patterns to Establish
- Real-time queue monitoring with polling
- Bulk retry/cancel with progress indication
- Webhook logging for debugging
- Platform health monitoring

### Database Design
- `webhook_logs` — append-only, stores event_type, direction, payload (truncated), status, timestamp
- Use existing `publish_logs` table for history
- Use existing `content` table for queue items

### Server Actions Structure
- `admin-publishing.ts` — publishing queue and history management
- `admin-webhooks.ts` — webhook log CRUD

### UI Structure
- `/owner/publishing/page.tsx` — health dashboard (landing page for publishing admin)
- `/owner/publishing/queue/page.tsx` — queue management
- `/owner/publishing/history/page.tsx` — publishing history
- `/owner/publishing/webhooks/page.tsx` — webhook logs
- Shared components: PublishingQueueTable, PublishingHistoryTable, WebhookLogTable, PlatformHealthCard

### Real-time Updates
- Use client-side polling for queue status (setInterval, clear on unmount)
- Consider server-sent events for production (future enhancement)
- Auto-refresh only when queue tab is active

### Retry Logic
- Retry failed posts by re-queueing them
- Handle token expiration by showing reconnect option
- Handle rate limits by showing backoff message
- Log retry attempts to audit trail

### Webhook Logging
- Truncate large payloads to prevent storage bloat
- Store only relevant fields for debugging
- Log both success and failure events
- Include response data for outgoing webhooks
