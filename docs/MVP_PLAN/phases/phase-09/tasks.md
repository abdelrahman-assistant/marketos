# Phase 09 — Task Breakdown

---

## Task 9.1: Connected Accounts Migration

- Run connected_accounts, publish_logs SQL from README.md
- Create server actions:
  - `getConnectedAccounts(workspaceId)`
  - `disconnectAccount(id)`
  - `getPublishLogs(contentId)` / `getPublishLogsByWorkspace(workspaceId)`

## Task 9.2: Meta OAuth Integration

- Register app in Meta Developers
- Create Facebook Login app with pages_show_list, pages_manage_posts, instagram_business_basic, instagram_business_content_publish permissions
- Build OAuth redirect flow:
  - `/api/auth/meta` → redirects to Meta OAuth dialog
  - `/api/auth/meta/callback` → exchanges code for short-lived token
  - Exchange short-lived for long-lived (60 days)
  - Store token securely in connected_accounts table
- Meta API helper: `lib/meta/client.ts` — HTTP client for Graph API

## Task 9.3: Connected Accounts UI

- Settings page section: "Connected Accounts"
- "Connect Facebook/Instagram" button
- Account card: platform icon, account name, status badge, "Disconnect" button
- Expired token warning with "Reconnect" button
- Loading/error/empty states

## Task 9.4: Publishing Queue Engine

- Create `lib/publishing/queue.ts`:
  - `processPublishingQueue(workspaceId)` — finds all content due for publishing
  - For each: calls Meta Graph API to create post
  - Records result in `publish_logs` and updates content status
- Can be triggered:
  - On-demand from calendar "Publish now" button
  - Via cron job or edge function every 15 minutes
- Support text-only posts for MVP

## Task 9.5: Publish Logs UI

- Calendar or content editor shows publishing status per content item
- Publishing history page/section: table of all published/failed posts
- Failed posts show error message + "Retry" button
- "Publish now" button on calendar preview drawer (if account connected)

## Task 9.6: Plan Gating

- Connected accounts UI shows "Upgrade to Starter" for free users
- Publishing queue only runs for paid subscriptions
- "Publish now" button disabled for free users with upgrade tooltip

## Task 9.7: QA

- Run QA checklist
- Verify zero console/TS/ESLint errors
- Test full flow: connect → schedule → auto-publish → verify on Facebook
