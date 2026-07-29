# Sprint 2 — Implementation Tasks

## Phase A: Meta API Client (Day 1-2)

- [ ] Review existing `src/lib/meta/client.ts` — understand current state
- [ ] Create `src/lib/meta/types.ts` — Meta API types (Page, InstagramAccount, PostResult, etc.)
- [ ] Create `src/lib/meta/oauth.ts` — OAuth flow helpers:
  - `getAuthorizationUrl()` — generates Meta OAuth URL with correct scopes
  - `handleCallback(code)` — exchanges code for access token
  - `refreshToken(token)` — extends short-lived to long-lived token
  - `revokeToken(token)` — disconnect
- [ ] Create `src/lib/meta/publish.ts` — publishing helpers:
  - `publishToFacebook(pageId, content, mediaUrls)` — posts to Facebook Page
  - `publishToInstagram(instagramAccountId, content, mediaUrls)` — posts to Instagram
  - `getPostStatus(postId)` — check if published successfully
- [ ] Create `src/lib/meta/accounts.ts` — account info:
  - `getUserPages(accessToken)` — list user's Facebook Pages
  - `getPageInstagramAccount(pageId, accessToken)` — get linked Instagram account
- [ ] All functions handle errors gracefully, return typed results
- [ ] Configuration-driven: API version, app ID, app secret from `system_settings` or `.env`

## Phase B: Database Migration (Day 2)

- [ ] Create migration `0021_publishing_foundation.sql`:
  - Add `publish_status` column to content table (null / 'queued' / 'publishing' / 'published' / 'failed')
  - Add `publish_error` text column to content
  - Add `published_url` text column to content
  - Add `published_at` timestamp column (reuse existing or add if missing)
  - Ensure `connected_accounts` table exists with RLS
  - Ensure `publish_logs` table exists with RLS
- [ ] Verify RLS: workspace members can CRUD their own publishing data
- [ ] Run migration in Supabase

## Phase C: Connected Accounts UI (Day 3)

- [ ] Build "Connected Accounts" section in Settings or dedicated Publishing page:
  - "Connect Facebook/Instagram" button → initiates OAuth flow
  - Connected accounts list: platform icon, account name, status badge
  - Reconnect button for expired tokens
  - Disconnect button with confirmation
- [ ] Account selection when publishing (choose which account to publish to)
- [ ] Free user gate: "Upgrade to publish" overlay on connect button

## Phase D: Publishing Queue (Day 4-5)

- [ ] Build publishing queue page/view:
  - List of content items queued for publishing
  - Status: Queued → Publishing → Published → Failed
  - Filter by status
  - Sort by scheduled_at
  - Auto-refresh (poll every 30s when items are queued/publishing)
- [ ] Build publishing history view:
  - All published items with post URL, published_at, account used
  - Link to post (platform_post_url)
  - Search by content title
- [ ] Failed posts view:
  - Error message display
  - Retry button
  - "Dismiss" to archive failed post

## Phase E: Publishing Service (Day 5-7)

- [ ] Create `src/lib/publishing/service.ts`:
  - `processPublishingQueue()` — finds content where scheduled_at = today AND status = 'ready' AND publish_status IS NULL
  - `publishContent(contentId)` — determines platform, calls appropriate Meta API
  - Updates content publish_status, publish_error, published_url, published_at
  - Creates publish_log entry
- [ ] Create `src/app/api/cron/publish/route.ts` — cron endpoint:
  - Called by external cron (or Vercel Cron Jobs)
  - Calls `processPublishingQueue()`
  - Requires API key or admin auth
- [ ] Manual publish trigger in content editor (for testing):
  - "Publish now" button when content is in 'ready' status
  - Select connected account
  - Shows result (success with URL / failure with error)

## Phase F: Calendar Integration (Day 7-8)

- [ ] Calendar: show publish_status on scheduled content cards
  - Green checkmark for published
  - Red X for failed
  - Spinning icon for queued/publishing
  - No icon for not-yet-published
- [ ] Calendar: click published post → show published URL
- [ ] Calendar: click failed post → show error + retry
- [ ] Content editor: add publish_status indicator
- [ ] Content editor: add "Publish now" button for ready content

## Phase G: Free User Gating (Day 8-9)

- [ ] Publishing page: if Free plan, show UpgradeOverlay instead of publishing UI
- [ ] Connected accounts: if Free plan, show "Upgrade to connect"
- [ ] Content editor: if Free plan, hide "Publish now" button
- [ ] Calendar: if Free plan, hide publishing status (or show read-only)
- [ ] Use `FeatureService.canPublish()` for all gates

## Phase H: Error Handling + Edge Cases (Day 9)

- [ ] Token expired: show clear message, offer reconnect
- [ ] Rate limited: show "Too many requests. Try again in X minutes."
- [ ] Network error: queue stays as 'queued', retry on next cron cycle
- [ ] Content too long: show platform-specific character limits
- [ ] Missing media: show error if content has media_urls but upload failed
- [ ] Platform unavailable: graceful degradation, log error

## Phase I: QA + Polish (Day 10)

- [ ] End-to-end test: create content → schedule → ready → publish → verify on Meta
- [ ] End-to-end test: create content with media → publish → verify media on Meta
- [ ] Error test: expired token → disconnect → reconnect → publish
- [ ] Error test: publishing fails → retry → succeeds
- [ ] Free user: verify all gates work
- [ ] Mobile: verify publishing pages responsive
- [ ] Run `tsc --noEmit` and fix errors
- [ ] Run full QA checklist
