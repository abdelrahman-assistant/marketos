# Phase 3: Publishing Engine

## Phase Goal
Build a robust, automated publishing engine that handles scheduled content reliably. This phase implements the background job infrastructure needed for production use, ensuring scheduled posts are published automatically without manual intervention.

## Scope
- Implement automated cron-based publishing queue
- Add queue locking to prevent concurrent processing
- Implement parallel processing for independent items
- Add retry logic for failed publishing attempts
- Add publishing notifications for users
- Implement content length validation

---

## Tasks

### Task 1: Implement Automated Publishing Cron Job
- **Description**: Create a Cloudflare Cron Trigger that hits `/api/cron/publish` every 5-15 minutes to process scheduled content. The route already exists but needs to be triggered automatically.
- **Why it is needed**: Currently, publishing is manual or event-driven. For scheduled content to work, a cron job must trigger the queue processor periodically.
- **Priority**: HIGH
- **Files that will be created/modified**:
  - Cloudflare Cron Trigger configuration (via wrangler or dashboard) — `*/10 * * * *` schedule
  - `src/app/api/cron/publish/route.ts` — add CRON_API_KEY validation (already present)
- **Dependencies**: None

### Task 2: Add Queue Locking to Prevent Concurrent Processing
- **Description**: Implement a locking mechanism (using Cloudflare KV or Durable Objects) to prevent multiple cron triggers from processing the same workspace's queue simultaneously. This prevents duplicate publishing.
- **Why it is needed**: Without locking, concurrent cron executions could process the same items multiple times, leading to duplicate posts.
- **Priority**: HIGH
- **Files that will be created/modified**:
  - `src/lib/publishing/queue.ts` — add locking with KV/Durable Objects
  - `src/app/api/cron/publish/route.ts` — check lock before processing
- **Dependencies**: None (KV/Durable Objects are Cloudflare features)

### Task 3: Implement Parallel Processing for Independent Items
- **Description**: Modify the queue processor to publish multiple non-dependent items concurrently using `Promise.all`. Items for the same account/platform should still be processed sequentially to avoid rate limits.
- **Why it is needed**: Sequential processing is slow for workspaces with many scheduled items. Parallel processing improves throughput while respecting platform limits.
- **Priority**: MEDIUM
- **Files that will be created/modified**:
  - `src/lib/publishing/queue.ts` — group items by account, process groups sequentially, items within groups in parallel
- **Dependencies**: Task 2 (locking)

### Task 4: Add Retry Logic for Failed Publishing Attempts
- **Description**: Implement a retry mechanism for failed publishing attempts. Store failed items with a retry count and delay, then retry them in subsequent cron runs. Implement exponential backoff for retries.
- **Why it is needed**: Transient failures (network issues, rate limits) should not cause permanent publishing failures. Automatic retries improve reliability.
- **Priority**: HIGH
- **Files that will be created/modified**:
  - `src/lib/publishing/queue.ts` — add retry logic with backoff
  - `src/types/index.ts` — add `retry_count` and `next_retry_at` to `PublishLog`
  - Supabase migration: add columns to `publish_logs` table
- **Dependencies**: Task 2 (locking)

### Task 5: Add Publishing Notifications
- **Description**: Notify users when their scheduled content is published or fails. Add email notifications (via Resend) and/or in-app notifications for publishing results.
- **Why it is needed**: Users need feedback on their scheduled content. Notifications improve transparency and user trust.
- **Priority**: MEDIUM
- **Files that will be created/modified**:
  - `src/lib/notifications/publishing.ts` (new) — notification utilities
  - `src/lib/publishing/queue.ts` — call notification on success/failure
  - `src/app/api/cron/publish/route.ts` — ensure notifications are sent
- **Dependencies**: None

### Task 6: Implement Client-Side Content Length Validation
- **Description**: Add real-time validation in the content creation UI to check if the caption/text exceeds platform character limits before the user schedules it. Use the existing `validateContentLength` function.
- **Why it is needed**: Prevents publishing failures due to content that's too long. Improves user experience by catching issues early.
- **Priority**: MEDIUM
- **Files that will be created/modified**:
  - Content creation components (e.g., in Content Studio) — add validation on change
  - `src/lib/meta/errors.ts` — ensure `validateContentLength` is exported and works for all platforms
- **Dependencies**: None

### Task 7: Add Concurrent Publishing Limits
- **Description**: Implement a limit on the number of concurrent publishing requests per workspace or account to prevent hitting platform rate limits. Use a semaphore or rate limiter.
- **Why it is needed**: Prevents the system from overwhelming platform APIs and triggering rate limit errors.
- **Priority**: MEDIUM
- **Files that will be created/modified**:
  - `src/lib/publishing/queue.ts` — add concurrency limits
  - `src/lib/rate-limit.ts` — extend to include publishing concurrency
- **Dependencies**: Task 1 (rate limiting utilities from Phase 2)

---

## Expected Result After Completion
- Scheduled content is published automatically every 10 minutes via cron
- No duplicate publishing due to queue locking
- Multiple items are processed in parallel for better throughput
- Failed items are retried automatically with exponential backoff
- Users receive notifications when content is published or fails
- Content length is validated before scheduling
- Concurrent publishing is limited to prevent rate limit issues

---

## Testing Plan

### Manual Tests
1. **Cron Trigger Test**
   - Manually trigger the cron endpoint `/api/cron/publish?workspace_id=...`
   - Verify scheduled content is published
   - Verify the response includes processed count and any errors

2. **Queue Locking Test**
   - Trigger the cron endpoint twice in quick succession for the same workspace
   - Verify only one execution processes items (check logs)
   - Verify no duplicate posts are created

3. **Parallel Processing Test**
   - Schedule multiple items for different accounts
   - Trigger the cron
   - Verify items are processed concurrently (faster than sequential)

4. **Retry Logic Test**
   - Force a publishing failure (e.g., by disconnecting the account)
   - Verify the item appears in the queue with a retry count
   - Reconnect the account and trigger cron
   - Verify the item is retried and published successfully

5. **Notification Test**
   - Schedule content and wait for cron to process it
   - Verify the user receives a notification (email or in-app)

6. **Content Length Validation Test**
   - Create content with a caption exceeding Instagram's limit (2200 chars)
   - Attempt to schedule it
   - Verify an error appears before scheduling

7. **Concurrency Limit Test**
   - Schedule many items for the same account
   - Trigger the cron
   - Verify items are processed at a controlled rate (not all at once)

### Automated Tests
- Unit test: queue locking logic
- Integration test: cron endpoint with mock data
- Integration test: parallel processing logic
- Integration test: retry logic with backoff
- Integration test: notification delivery
- Unit test: content length validation

### Acceptance Criteria
- [ ] Cron trigger publishes scheduled content automatically
- [ ] Queue locking prevents duplicate processing
- [ ] Parallel processing improves throughput
- [ ] Failed items are retried automatically
- [ ] Users receive publishing notifications
- [ ] Content length is validated before scheduling
- [ ] Concurrent publishing is limited

---

## Risks
- **Cron Trigger Reliability**: Cloudflare Cron Triggers may have delays. Mitigation: Use a shorter interval (e.g., 5 minutes) and implement queue locking.
- **Lock Contention**: Long-running queue processing may block other workspaces. Mitigation: Use workspace-specific locks and set reasonable timeouts.
- **Notification Spam**: Too many notifications may annoy users. Mitigation: Allow users to configure notification preferences.
- **Retry Storm**: Aggressive retries may overwhelm the system. Mitigation: Implement maximum retry count and exponential backoff.
- **Platform API Changes**: Platforms may change their limits or behavior. Mitigation: Make limits configurable and monitor for changes.

---

## Deployment Checklist
- [ ] Configure Cloudflare Cron Trigger for `/api/cron/publish` (every 10 minutes)
- [ ] Set `CRON_API_KEY` in Cloudflare Workers Secrets
- [ ] Deploy queue locking with KV/Durable Objects
- [ ] Deploy parallel processing logic
- [ ] Deploy retry logic with backoff
- [ ] Deploy publishing notifications
- [ ] Deploy client-side content length validation
- [ ] Deploy concurrency limits
- [ ] Test cron trigger in staging
- [ ] Verify no duplicate publishing occurs
- [ ] Verify notifications are delivered correctly