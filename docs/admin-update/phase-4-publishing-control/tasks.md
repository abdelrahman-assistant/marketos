# Phase 4 — Implementation Tasks

## Phase A: Publishing Queue Server Actions (Day 1)

- [ ] Review existing publishing infrastructure:
  - `src/lib/publishing/service.ts` — queue processing
  - `src/lib/meta/publish.ts` — Meta publishing
  - `publish_logs` table schema
  - `content` table schema (publish_status, publish_error, published_url, published_at)

- [ ] Create `src/types/admin-publishing.ts`:
  - `PublishingQueueItem` interface for queue table rows
  - `PublishingQueueListParams` interface for query parameters
  - `PublishingStatus` type: 'queued' | 'publishing' | 'published' | 'failed' | 'canceled'
  - `PublishingPlatform` type: 'facebook' | 'instagram' | 'twitter' | 'linkedin'

- [ ] Create `src/lib/actions/admin-publishing.ts`:
  - `getPublishingQueue(params: PublishingQueueListParams)` — paginated, filterable queue
    - Filter by: status, platform, workspace_id, date range
    - Sort by: scheduled_at, created_at, status
    - Pagination: page, pageSize
    - Returns: { data: PublishingQueueItem[], total: number }
    - Joins: workspaces (name), users (email), connected_accounts (platform, account_name)
    - Only shows content with publish_status IS NOT NULL
  - `retryPublishing(itemId: string)` — retry a single failed/queued item
    - Validates item exists and is in retryable state (queued, failed)
    - Re-queues for publishing
    - Updates publish_status to 'queued'
    - Clears publish_error
    - Logs audit event
  - `retryBulkPublishing(itemIds: string[])` — retry multiple items
    - Validates all items exist and are in retryable state
    - Re-queues all for publishing
    - Updates publish_status to 'queued' for all
    - Clears publish_error for all
    - Logs single audit event with count and item IDs
  - `cancelPublishing(itemId: string)` — cancel a scheduled item
    - Validates item exists and is in cancelable state (queued, scheduled)
    - Updates publish_status to 'canceled'
    - Logs audit event
  - `cancelBulkPublishing(itemIds: string[])` — cancel multiple items
    - Validates all items exist and are in cancelable state
    - Updates publish_status to 'canceled' for all
    - Logs single audit event with count and item IDs
  - All actions use `requirePlatformAdmin()`
  - All actions call `AuditService.log()` with appropriate action/metadata
  - All actions revalidate `/owner/publishing/queue`

---

## Phase B: Publishing Queue UI (Day 2)

- [ ] Create `src/app/owner/publishing/queue/page.tsx`:
  - Page header: "Publishing Queue" with description
  - Stats cards: Queued, Publishing, Failed, Canceled
  - Real-time indicator: "Auto-refreshing every 30s" with pause/resume button
  - Search input with debounce (searches content title)
  - Filter dropdowns:
    - Status (All / Queued / Publishing / Failed / Canceled)
    - Platform (All / Facebook / Instagram / Twitter / LinkedIn)
    - Workspace (All workspaces)
    - Date range (today, yesterday, last 7 days, custom)
  - Sortable table columns:
    - Content (title, truncate long titles)
    - Workspace (name)
    - User (email)
    - Platform (badge with icon)
    - Status (badge with color: Queued=blue, Publishing=yellow, Failed=red, Canceled=gray)
    - Scheduled (date/time)
    - Attempts (count of retry attempts)
    - Last Error (truncated error message or "-")
  - Bulk selection: checkbox per row, select all, selected count
  - Actions menu per row: View, Retry, Cancel
  - Bulk actions bar (appears when items selected): Retry Selected, Cancel Selected
  - Pagination controls

- [ ] Create `src/components/PublishingQueueTable.tsx`:
  - Reusable table component for queue
  - Handles: data, loading, error, sorting, filtering, pagination
  - Shows status badges with appropriate colors
  - Shows platform icons
  - Shows truncated error messages with tooltip on hover

- [ ] Create `src/components/PublishingQueueBulkActionsBar.tsx`:
  - Shows when one or more items selected
  - Shows count: "X items selected"
  - Retry Selected button (with confirm dialog)
  - Cancel Selected button (with confirm dialog)
  - Clear Selection button

- [ ] Create `src/components/PublishingQueueDetailDrawer.tsx`:
  - Opens when clicking "View" on a queue item
  - Shows: content title, body, platform, scheduled_at
  - Shows: workspace name, user email
  - Shows: publish status, publish error (if any)
  - Shows: connected account info
  - Shows: retry count, last attempt time
  - Shows: Retry button, Cancel button
  - Close button

- [ ] Create `src/components/ConfirmBulkPublishingActionDialog.tsx`:
  - Opens when bulk retry or cancel is clicked
  - Shows: action type (Retry/Cancel), count of items
  - Shows: list of item titles (truncated if many)
  - Requires: "I understand" checkbox
  - Confirm button executes action
  - Cancel button closes dialog
  - Loading state during execution

- [ ] Add publishing/queue nav item to `OwnerSidebar.tsx`:
  - Icon: Send (from lucide-react)
  - Label: "Publishing"
  - Href: /owner/publishing
  - Position: after Support, before Analytics

- [ ] All states:
  - Loading: skeleton stats + skeleton table
  - Empty: "No items in queue" with helpful message
  - Error: error message + retry button

---

## Phase C: Publishing History Server Actions (Day 3)

- [ ] Create `src/types/admin-publishing-history.ts`:
  - `PublishingHistoryItem` interface for history table rows
  - `PublishingHistoryListParams` interface for query parameters

- [ ] Extend `src/lib/actions/admin-publishing.ts`:
  - `getPublishingHistory(params: PublishingHistoryListParams)` — paginated, filterable history
    - Filter by: status, platform, workspace_id, user_id, date range
    - Sort by: published_at, created_at, status
    - Pagination: page, pageSize
    - Returns: { data: PublishingHistoryItem[], total: number }
    - Joins: workspaces (name), users (email), connected_accounts (platform, account_name)
    - Only shows content with publish_status IS NOT NULL AND published_at IS NOT NULL OR publish_error IS NOT NULL
  - `exportPublishingHistory(params: PublishingHistoryListParams)` — CSV export
    - Returns CSV data for download
    - Includes all filtered columns

---

## Phase D: Publishing History UI (Day 3-4)

- [ ] Create `src/app/owner/publishing/history/page.tsx`:
  - Page header: "Publishing History" with description
  - Stats cards: Total Published, Success Rate, Failure Rate, Avg Time
  - Search input with debounce (searches content title, platform post URL)
  - Filter dropdowns:
    - Status (All / Published / Failed / Canceled)
    - Platform (All / Facebook / Instagram / Twitter / LinkedIn)
    - Workspace (All workspaces)
    - User (All users)
    - Date range (today, yesterday, last 7 days, last 30 days, custom)
  - Sortable table columns:
    - Content (title)
    - Workspace (name)
    - User (email)
    - Platform (badge with icon)
    - Status (badge)
    - Published At (date/time)
    - Post URL (link to platform post)
    - Time Taken (duration from scheduled to published)
  - Actions menu per row: View Details
  - Export button (CSV download)
  - Pagination controls

- [ ] Create `src/components/PublishingHistoryTable.tsx`:
  - Reusable table component for history
  - Handles: data, loading, error, sorting, filtering, pagination
  - Shows platform post URLs as clickable links
  - Shows time taken in human-readable format (e.g., "2m 34s")

- [ ] Create `src/components/PublishingHistoryDetailDrawer.tsx`:
  - Opens when clicking "View Details" on a history item
  - Shows: content title, body, platform
  - Shows: workspace name, user email
  - Shows: publish status, published_at
  - Shows: platform post URL (clickable link)
  - Shows: platform post ID
  - Shows: time taken
  - Shows: publish error (if failed)
  - Shows: connected account info
  - Shows: retry count (if applicable)
  - Close button

- [ ] Add publishing/history nav item:
  - Under Publishing section in sidebar
  - Label: "History"
  - Href: /owner/publishing/history

- [ ] All states:
  - Loading: skeleton stats + skeleton table
  - Empty: "No publishing history yet" with helpful message
  - Error: error message + retry button

---

## Phase E: Publishing Health + Webhook Logging (Day 4)

- [ ] Create migration `0028_webhook_logs.sql`:
  - Create `webhook_logs` table:
    - `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
    - `event_type TEXT NOT NULL` (e.g., 'paymob_payment', 'meta_publish', 'stripe_webhook')
    - `direction TEXT NOT NULL CHECK (direction IN ('incoming', 'outgoing'))`
    - `payload JSONB NOT NULL` (store full payload, truncate if too large)
    - `response JSONB` (store response for outgoing, status for incoming)
    - `status TEXT` (e.g., 'success', 'failed', 'pending')
    - `error_message TEXT`
    - `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`
  - Add indexes:
    - `idx_webhook_logs_event_type` on webhook_logs(event_type)
    - `idx_webhook_logs_direction` on webhook_logs(direction)
    - `idx_webhook_logs_status` on webhook_logs(status)
    - `idx_webhook_logs_created_at` on webhook_logs(created_at)
  - Enable RLS with platform admin full access

- [ ] Create `src/types/admin-webhooks.ts`:
  - `WebhookLog` interface matching table schema
  - `WebhookLogListParams` interface for query parameters

- [ ] Create `src/lib/actions/admin-webhooks.ts`:
  - `logWebhook(eventType: string, direction: 'incoming' | 'outgoing', payload: unknown, response?: unknown, status?: string, errorMessage?: string)` — log a webhook event
    - Truncates payload to prevent storage bloat (e.g., max 10KB)
    - Does NOT require admin (called from webhook handlers)
  - `getWebhookLogsList(params: WebhookLogListParams)` — paginated, filterable list
    - Filter by: event_type, direction, status, date range
    - Sort by: created_at
    - Pagination: page, pageSize
    - Returns: { data: WebhookLog[], total: number }
    - Requires `requirePlatformAdmin()`
  - All admin actions revalidate `/owner/publishing/webhooks`

- [ ] Integrate webhook logging into existing handlers:
  - Paymob webhook handler (`src/app/api/webhooks/paymob/route.ts`):
    - Log incoming webhook with: event_type from headers, payload, response status
  - Publishing service (`src/lib/publishing/service.ts`):
    - Log outgoing webhook to Meta with: event_type='meta_publish', payload, response
    - Log incoming webhook responses from Meta

- [ ] Create `src/app/owner/publishing/webhooks/page.tsx`:
  - Page header: "Webhook Logs" with description
  - Stats cards: Total Events, Success, Failed, Today
  - Search input with debounce (searches event_type, payload)
  - Filter dropdowns:
    - Event Type (all types from logs)
    - Direction (All / Incoming / Outgoing)
    - Status (All / Success / Failed / Pending)
    - Date range
  - Sortable table columns:
    - Event Type (text)
    - Direction (badge: Incoming=green, Outgoing=blue)
    - Status (badge)
    - Payload Preview (truncated)
    - Error (truncated)
    - Date (timestamp)
  - Actions menu per row: View Details
  - Pagination controls

- [ ] Create `src/components/WebhookLogTable.tsx`:
  - Reusable table component for webhook logs
  - Shows truncated payload with "Show more" option
  - Shows truncated error with tooltip

- [ ] Create `src/components/WebhookLogDetailDrawer.tsx`:
  - Opens when clicking "View Details"
  - Shows: event_type, direction, status
  - Shows: full payload (pretty-printed JSON)
  - Shows: full response (pretty-printed JSON)
  - Shows: error message
  - Shows: created_at
  - Close button

- [ ] Add publishing/webhooks nav item:
  - Under Publishing section in sidebar
  - Label: "Webhook Logs"
  - Href: /owner/publishing/webhooks

- [ ] All states:
  - Loading: skeleton stats + skeleton table
  - Empty: "No webhook logs yet" with helpful message
  - Error: error message + retry button

---

## Phase F: Publishing Health Dashboard (Day 5)

- [ ] Create `src/app/owner/publishing/page.tsx` (health dashboard):
  - Page header: "Publishing Dashboard" with description
  - Section 1: Queue Overview
    - Stats: Queued, Publishing Now, Published Today, Failed Today
    - Success Rate: percentage with trend indicator
    - Link to Queue page
  - Section 2: Platform Health
    - Card per platform (Facebook, Instagram, Twitter, LinkedIn)
    - Each card shows: status (Connected/Disconnected), last successful publish, last error
    - Connected: green checkmark, Disconnected: red X
    - Link to test connection
  - Section 3: Worker Status
    - Worker Health: Healthy/Degraded/Down with color indicator
    - Last Heartbeat: timestamp
    - Uptime: duration since last restart
    - Queue Processing Rate: items/minute
    - Link to restart worker (if applicable)
  - Section 4: Dead Jobs
    - List of failed jobs that need attention
    - Shows: content title, platform, error, retry count, last attempt
    - Actions: Retry, Dismiss
    - Link to Queue page to see all
  - Section 5: Recent Webhooks
    - Last 10 webhook events
    - Shows: event type, direction, status, timestamp
    - Link to Webhook Logs page

- [ ] Create `src/components/PlatformHealthCard.tsx`:
  - Accepts: platform, status, lastSuccess, lastError
  - Shows platform icon and name
  - Shows status badge
  - Shows last successful publish timestamp
  - Shows last error message (truncated)
  - Shows Test Connection button

- [ ] Create `src/components/WorkerStatusCard.tsx`:
  - Accepts: health, lastHeartbeat, uptime, processingRate
  - Shows health indicator (green/yellow/red)
  - Shows last heartbeat timestamp
  - Shows uptime duration
  - Shows processing rate

- [ ] Create `src/components/DeadJobsList.tsx`:
  - Accepts: deadJobs, onRetry, onDismiss
  - Shows list of dead jobs
  - Each job: content title, platform, error, retry count, last attempt
  - Retry button per job
  - Dismiss button per job
  - Shows loading state during retry

- [ ] Create `src/components/RecentWebhooksList.tsx`:
  - Accepts: webhooks
  - Shows last 10 webhook events
  - Each event: event type, direction badge, status badge, timestamp
  - Link to Webhook Logs page

- [ ] Update publishing nav in `OwnerSidebar.tsx`:
  - Change "Publishing" to be a parent item
  - Add sub-items: Dashboard, Queue, History, Webhook Logs
  - Or keep flat structure with Dashboard as main publishing page

- [ ] All states:
  - Loading: skeleton for all sections
  - Empty: appropriate empty states for each section
  - Error: error message + retry for each section

---

## Phase G: Integration + Polish (Day 5)

- [ ] Verify publishing queue works end-to-end:
  - Test: view queue with real data
  - Test: filter by status/platform/workspace
  - Test: sort by various columns
  - Test: retry single failed item
  - Test: retry bulk failed items
  - Test: cancel single queued item
  - Test: cancel bulk queued items
  - Test: auto-refresh updates queue

- [ ] Verify publishing history works end-to-end:
  - Test: view history with real data
  - Test: filter by status/platform/workspace/user
  - Test: sort by various columns
  - Test: export CSV works
  - Test: view detail shows full info

- [ ] Verify webhook logging works end-to-end:
  - Test: view webhook logs
  - Test: filter by event type/direction/status
  - Test: view detail shows full payload
  - Test: Paymob webhooks are logged
  - Test: Publishing webhooks are logged

- [ ] Verify publishing dashboard works:
  - Test: all stats show correct values
  - Test: platform health cards show correct status
  - Test: worker status shows correct info
  - Test: dead jobs list shows jobs needing attention
  - Test: recent webhooks list shows last 10 events

- [ ] Verify all states on all pages:
  - Loading states render correctly
  - Empty states show helpful messages
  - Error states show retry option

- [ ] Verify mobile responsive (375px):
  - All pages scroll correctly
  - Tables scroll horizontally
  - Cards stack vertically
  - Drawers are full-width

- [ ] Verify keyboard navigation:
  - Tab order is logical on all pages
  - Enter submits forms
  - Escape closes drawers

- [ ] Verify audit logging:
  - All publishing actions create audit logs
  - All webhook actions create audit logs

- [ ] Run `tsc --noEmit` and fix any errors
- [ ] Manual QA pass (see qa.md)
- [ ] Write Phase 4 retrospective
