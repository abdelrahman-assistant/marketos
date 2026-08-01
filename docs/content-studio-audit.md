# Content Studio Audit

## 1. Overall Status

The Content Studio (Post Editor) is **NOT Production Ready**. Approximately **22.5%** complete. Core issues: only 2 of 6 platforms have real publishing APIs, all previews are static HTML mocks, and critical features (carousel, cross-posting, duplicate) are missing. The backend for Meta platforms (FB/IG) is functional, but the product experience is incomplete and would mislead users.

---

## 2. Real Features ✅

| Feature | Status | Notes |
|---------|--------|-------|
| Content CRUD | ✅ | createContent, updateContent, softDeleteContent, restoreContent via Supabase |
| Single media upload | ✅ | Cloudinary API (JPG, PNG, WebP, MP4 ≤50MB) |
| Auto-save | ✅ | 2s delay via useAutosave |
| Draft saving | ✅ | Status set to 'draft' |
| Scheduling | ✅ | Status set to 'scheduled', stored in DB |
| Meta OAuth | ✅ | Facebook/Instagram via /api/auth/meta |
| Meta publishing | ✅ | publishSingleItem → publishToFacebook/publishToInstagram |
| Publish logs | ✅ | Supabase publish_logs table |
| Connected accounts | ✅ | Supabase connected_accounts table |
| Token refresh | ✅ | Auto-refresh on expiry (publishing.ts:177-195) |
| Content length validation | ✅ | validateContentLength (meta/errors.ts:154-164) |
| AI suggestions | ⚠️ | Real if NEXT_PUBLIC_NARA_ROUTER_URL configured |
| Media browser | ✅ | Fetches from Supabase media table |

---

## 3. Partial Features ⚠️

| Feature | What's Missing |
|---------|----------------|
| AI | Falls back to MockAiProvider if NaraRouter unavailable |
| Scheduler | Requires external cron job (CRON_API_KEY) to trigger |
| Instagram publishing | Blocks image-only posts (requires media) |
| Media upload | No carousel, no video trimming, no image cropping |
| Timezone handling | No timezone support for scheduling |
| Retry logic | No automatic retries for failed publishes |
| Platform fields | CTA/location/link/visibility saved to DB but NOT sent to platform APIs |

---

## 4. Fake Features ❌

| Feature | Why Fake |
|---------|----------|
| LinkedIn publishing | No OAuth, no API integration |
| X publishing | No OAuth, no API integration |
| Threads publishing | No OAuth, no API integration |
| TikTok publishing | No OAuth, no API integration |
| Instagram Preview | Static HTML mock (InstagramPreview.tsx) |
| Facebook Preview | Static HTML mock (FacebookPreview.tsx) |
| Threads Preview | Static HTML mock (ThreadsPreview.tsx) |
| X Preview | Static HTML mock (XPreview.tsx) |
| TikTok Preview | Static HTML mock (TikTokPreview.tsx) |
| LinkedIn Preview | Static HTML mock (StudioPreviewPanel.tsx:59-90) |
| Platform switcher | Local state only, no backend validation |
| Visibility select | Local state only, not sent to platform APIs |
| Allow comments toggle | Local state only, not sent to platform APIs |
| Campaign select | Local state only, campaign_id saved but campaign string not saved |
| Tags input | Local state only, saved to DB but no platform-specific handling |
| Remove media | Local state only, no DB cleanup |
| Duplicate post | Not implemented |
| Cross-posting | Not implemented |
| Carousel support | Not implemented |
| Reels/Stories/Shorts | Not implemented |
| First comment | Not implemented |
| Alt text | Not implemented |
| Location tagging | Field exists but not sent to platform APIs |
| CTA button | Field exists but not sent to platform APIs |
| Link preview | Field exists but not sent to platform APIs |

---

## 5. Platform Readiness

| Platform | Create | Preview | Publish | Status |
|----------|--------|---------|---------|--------|
| Facebook | ✅ | ❌ Mock | ✅ | Partial |
| Instagram | ✅ | ❌ Mock | ✅ | Partial |
| Threads | ✅ | ❌ Mock | ❌ No API | ❌ Fake |
| X | ✅ | ❌ Mock | ❌ No API | ❌ Fake |
| LinkedIn | ✅ | ❌ Mock | ❌ No API | ❌ Fake |
| TikTok | ✅ | ❌ Mock | ❌ No API | ❌ Fake |

---

## 6. Backend Connections

**Server Actions:**
- content.ts: getScheduledContent, getContents, getContent, createContent, updateContent, softDeleteContent, restoreContent
- publishing.ts: getConnectedAccounts, disconnectAccount, getPublishLogsByWorkspace, getPublishLogsForContent, getPublishableContent, upsertPublishLog, publishSingleItem, storeConnectedAccount
- media.ts: getMedia
- billing.ts: generateAiWithLimit

**Database Tables:**
- content
- publish_logs
- connected_accounts
- media
- workspaces
- workspace_members

**APIs:**
- Supabase (PostgreSQL)
- Cloudinary (media upload)
- Meta Graph API (Facebook/Instagram OAuth + publishing)
- NaraRouter (AI — conditional)

---

## 7. Blocking Issues

1. **4 platforms have no publishing API** (LinkedIn, X, Threads, TikTok)
2. **All previews are static HTML mocks** (will mislead users)
3. **No carousel support** (cannot post multiple images/videos)
4. **No cross-posting** (cannot publish to multiple platforms at once)
5. **No duplicate post** (cannot copy existing posts)
6. **Instagram publishing requires media** (blocks image-only posts — BUG)
7. **StudioMetadata fields not sent to platform APIs** (CTA, location, link, visibility, comments do nothing)
8. **Scheduler requires external cron job** (won't work without CRON_API_KEY + external trigger)
9. **AI is mock by default** (requires NEXT_PUBLIC_NARA_ROUTER_URL to be real)
10. **campaign field not saved to DB** (only campaign_id is persisted)

---

## 8. Final Verdict

**Not Ready**

Only 2 of 6 platforms have real publishing, and all previews are fake. Critical features (cross-posting, carousel, duplicate) are missing. Would cause user frustration and data loss in production.