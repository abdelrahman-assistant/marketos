# Sprint 3 — QA Checklist

## OAuth Connection
- [ ] "Connect Facebook/Instagram" button initiates Meta OAuth
- [ ] OAuth redirects back to MarketOS after authorization
- [ ] Token is stored in `connected_accounts` table
- [ ] Connected account appears in accounts list
- [ ] Account shows correct platform icon and name
- [ ] Status shows 'connected' with valid token
- [ ] Disconnect removes token from database
- [ ] Token expiration shows 'expired' status
- [ ] Reconnect button appears for expired tokens
- [ ] Free user sees "Upgrade to publish" instead of connect button

## Publishing Queue
- [ ] Content with `scheduled_at` = today and `status` = 'ready' appears in queue
- [ ] Queue shows correct status: Queued
- [ ] Publishing process updates status to 'publishing'
- [ ] Successful publish updates status to 'published'
- [ ] Failed publish updates status to 'failed' with error message
- [ ] Queue auto-refreshes when items are in progress
- [ ] Filter by status (queued, publishing, published, failed)

## Publishing History
- [ ] Published items show platform post URL
- [ ] Published items show correct published_at timestamp
- [ ] Published items show which account was used
- [ ] Search by content title works

## Failed Posts
- [ ] Failed posts show human-readable error message
- [ ] Retry button works (re-queues content for publishing)
- [ ] Dismiss button archives failed post from queue view

## Calendar Integration
- [ ] Calendar cards show publish_status icon
- [ ] Published posts show green checkmark
- [ ] Failed posts show red X
- [ ] Queued items show clock/spinner
- [ ] Clicking published post opens link to platform
- [ ] Clicking failed post shows error + retry option
- [ ] Free user calendar does NOT show publishing status (no icons)

## Content Editor
- [ ] Editor shows publish_status for scheduled/published content
- [ ] "Publish now" button appears for 'ready' content (paid user)
- [ ] "Publish now" opens account selector if multiple accounts
- [ ] Publishing result shown inline (success URL / failure message)
- [ ] Free user: "Publish now" not visible

## Permission Gating
- [ ] Free plan → cannot connect accounts
- [ ] Free plan → cannot publish
- [ ] Free plan → publishing queue shows upgrade message
- [ ] Paid plan → all publishing features available
- [ ] Workspace isolation: members see only their workspace's publishing data

## Error Handling
- [ ] Expired token: "Your Facebook connection expired. Reconnect to publish."
- [ ] API rate limit: "Meta API rate limit reached. Try again in X minutes."
- [ ] Network timeout: "Could not reach Meta. Post will retry automatically."
- [ ] Content too long: platform-specific character limit shown
- [ ] Missing permissions: "MarketOS needs X permission. Reconnect your account."
- [ ] Media upload failed: "Media could not be attached to post."

## Data Integrity
- [ ] Content `publish_status` is set correctly after each state transition
- [ ] `publish_logs` entry created for every publish attempt
- [ ] `published_at` set only on successful publish
- [ ] `published_url` stores platform post URL
- [ ] `publish_error` stores error message on failure
- [ ] Soft delete: archived content is not queued for publishing

## Mobile
- [ ] Publishing queue responsive (no horizontal scroll)
- [ ] Connected accounts list responsive
- [ ] Publishing history responsive
- [ ] All buttons have adequate touch targets

## TypeScript
- [ ] `tsc --noEmit` exits with code 0
