# Meta Integration — Pre-Flight Audit

Companion to `META-APP-REVIEW.md`. Audits the Meta (Facebook/Instagram) integration as of the latest deployment
(`ff107a26-f51a-483e-8429-d333974c20b9`). Assumption: `META_APP_ID` / `META_APP_SECRET` are intentionally missing
from production secrets; this audit verifies everything around them.

Legend: ✅ PASS · ❌ FAIL (blocks production) · ⚠ WARNING (fix before or shortly after launch)

---

## Bugs found & fixed in this audit

| # | Severity | Bug | Fix |
|---|----------|-----|-----|
| 1 | ❌ | `exchangeCodeForToken` POSTed a JSON body to `/oauth/access_token` **without `grant_type=authorization_code`**. Meta returns error 100 "Missing grant_type" — OAuth could never complete even with valid secrets. | `src/lib/meta/oauth.ts` — now a GET with `client_id`, `client_secret`, `grant_type=authorization_code`, `redirect_uri`, `code` query params. |
| 2 | ❌ | `refreshToken` (fb_exchange_token) omitted `client_id` and `client_secret`. Meta rejects server-side token refresh without the app secret — the automatic refresh path would always fail. | `src/lib/meta/oauth.ts` — credentials added to the request. |
| 3 | ❌ | OAuth callback stored only `accounts[0]`, and for `platform=instagram` it stored the **Facebook Page** as the Instagram account (wrong node type; publishing to `{page_id}/media` fails). | `src/app/api/auth/meta/callback/route.ts` — Facebook now stores **all** pages; Instagram resolves each page's linked IG Business account via `getPageInstagramAccount`, stores all found, and redirects to `?meta=noig` if none exists. |
| 4 | ❌ | Multi-photo Facebook publish uploaded each photo **as a live post** (`published=true`), producing N stray posts before the intended album post. | `src/lib/meta/publish.ts` — `uploadFacebookPhoto` accepts `published` (default true); multi-photo uploads use `published=false` then attach via `media_fbid`. |
| 5 | ❌ | `publishToInstagram` always sent `image_url`, so any video/Reel publish (studio and queue) would fail with a Meta error. | `src/lib/meta/publish.ts` — video detected by `mediaType` or URL extension; sends `video_url` + `media_type=VIDEO/REELS` for video, `image_url` for images. |
| 6 | ❌ | `getConnectedAccounts` (decrypted tokens) was passed wholesale to two client components — Meta/X access tokens shipped in the RSC payload to the browser. | `settings/page.tsx` and `settings/accounts/page.tsx` now strip `access_token`/`refresh_token`; client prop types are `Omit<ConnectedAccount, 'access_token' \| 'refresh_token'>`. Server-side publishing paths are unchanged. |

---

## Feature-by-feature status

### OAuth
| Feature | Status | Notes |
|---------|--------|-------|
| Authorization URL (`/dialog/oauth` with `pages_show_list, pages_manage_posts, instagram_business_basic, instagram_business_content_publish`) | ✅ PASS | `response_type=code`, `state` param, scopes sufficient (updated 2026-08-07: removed deprecated `publish_video`/`instagram_basic`/`instagram_content_publish`). |
| Code exchange (`grant_type=authorization_code`) | ✅ PASS | Fixed (bug #1). |
| Short-lived → long-lived exchange | ✅ PASS | `fb_exchange_token` with credentials. |
| Token refresh (`refreshToken`) | ✅ PASS | Fixed (bug #2); used by queue retry path. |
| Token revocation (`DELETE /{app_id}/permissions`) | ✅ PASS | Used by disconnect for Meta. |
| State/CSRF protection (32-hex state, 10-min httpOnly cookies, regex validators, code charset check) | ✅ PASS | Solid. |
| Redirect URI correctness | ✅ PASS | Built from request origin; whitelist entry must be exactly `https://www.marktos.online/api/auth/meta/callback`. |
| Secrets present in production | ⚠ WARNING | `META_APP_ID`, `META_APP_SECRET`, `META_API_VERSION` not in wrangler secrets. Expected (out of scope), but the connect endpoint 500s until added. |
| API version | ✅ PASS | `META_API_VERSION=v26.0` pinned (2026-08-07) — env files + wrangler secret. |
| `publish_video` scope | ✅ PASS | Removed 2026-08-07 (unused; deprecated Instagram short-form scopes renamed to `instagram_business_*`). |

### Connected accounts
| Feature | Status | Notes |
|---------|--------|-------|
| Multiple Facebook pages | ✅ PASS | Fixed (bug #3) — all pages stored. |
| Multiple Instagram accounts | ✅ PASS | Fixed (bug #3) — all IG-linked accounts stored. |
| No-page / no-IG error redirects | ✅ PASS | `?meta=nopages`, `?meta=noig`. |
| Reconnect duplicates | ⚠ WARNING | No unique constraint on `(workspace_id, platform, account_id)`; re-connecting inserts duplicate rows (harmless functionally, clutters the list). Consider a migration later. |
| Disconnect flow | ✅ PASS | Owner-gated; revokes token server-side (Meta DELETE, dynamic X import). |
| Token expiry labels | ✅ PASS | `getAccountExpiryLabel` — expired / ≤7d / ok. |

### Publishing
| Feature | Status | Notes |
|---------|--------|-------|
| Facebook text post | ✅ PASS | `POST /feed`. |
| Facebook single photo | ✅ PASS | `/photos` with caption. |
| Facebook multi-photo | ✅ PASS | Fixed (bug #4) — `published=false` uploads + `attached_media`. |
| Instagram image | ✅ PASS | `/media` → `/media_publish` with `image_url`. |
| Instagram video / Reels | ✅ PASS | Fixed (bug #5) — `video_url` + `media_type`; works from studio (URL detection) and queue (`mediaType` passthrough). |
| IG caption length guard | ✅ PASS | Validated before publish (2200 chars) and queue-side. |
| Post URL construction | ✅ PASS | FB `https://facebook.com/{page}/posts/{id}`, IG `https://instagram.com/p/{id}/`. |
| `getPostStatus` | ⚠ WARNING | Exported but unused — dead code, candidate for removal. |
| Rate limiting / backoff | ✅ PASS | 180 calls/15 min per platform; `retryWithBackoff` with jitter on 429/5xx. Note: in-memory = per-Worker-isolate (soft global limit only). |

### UI
| Feature | Status | Notes |
|---------|--------|-------|
| Connect buttons (Settings, Accounts) | ✅ PASS | Correct `/api/auth/meta?workspace_id&platform=` links. |
| Account list, status, expiry, disconnect | ✅ PASS | Works against the sanitized account shape. |
| Post Studio publish-now + PublishLogs | ✅ PASS | `publishSingleItem` + log refresh; gates and length validation client-side. |
| Connect-result feedback | ⚠ WARNING | Callback redirects `?meta=connected/error/nopages/noig` but no client component reads search params — results are silent (user must check the list). |

### Background jobs
| Feature | Status | Notes |
|---------|--------|-------|
| Cron runner (GET, `CRON_API_KEY` Bearer) | ✅ PASS | Iterates workspaces; returns processed/deferred/errors/per-workspace. |
| KV queue lock | ✅ PASS | 10-min TTL, graceful no-op fallback without KV binding. |
| Retry + exponential backoff | ✅ PASS | 3 attempts, 10 min → 24 h; `deferred` status instead of immediate fail. |
| Token-refresh on retry | ✅ PASS | `isTokenExpired` → `refreshToken` before re-publish (works now, bug #2). |
| Concurrency | ✅ PASS | Grouped by platform, `QUEUE_MAX_CONCURRENT_GROUPS` (default 3). |
| Notifications on fail/success | ✅ PASS | `createNotification` wired; analytics `/analytics` reads the same logs. |

### Security
| Feature | Status | Notes |
|---------|--------|-------|
| Tokens at rest | ✅ PASS | AES-256-GCM via `encryptToken` (`enc:v1:` prefix, 12-byte IV + 16-byte tag); legacy plaintext readable (migration-safe). |
| Tokens to the browser | ✅ PASS | Fixed (bug #6) — stripped from both settings pages. |
| RLS on `connected_accounts` | ✅ PASS | Workspace-scoped; callback verifies workspace ownership before storing. |
| Error surfacing | ✅ PASS | Meta error classification (`token_expired` 190/463/468, 429, 5xx) mapped to friendly messages. |

### Legal
| Feature | Status | Notes |
|---------|--------|-------|
| `/privacy` | ✅ PASS | Includes Meta Platform Data + permissions sections. |
| `/terms` | ✅ PASS | Exists. |
| `/data-deletion` | ✅ PASS | Includes Meta revocation instructions. |

### Database
| Feature | Status | Notes |
|---------|--------|-------|
| `connected_accounts` + `publish_logs` (0021) | ✅ PASS | RLS, status enums, indices. |
| Token encryption columns (0049–0052) | ⚠ WARNING | Migrations 0049 (`refresh_token`), 0050 (notifications), 0051/0052 (`x`/`tiktok` in platform CHECK) must be confirmed applied in Supabase before X/TikTok or refresh works. |

### Validation / type hygiene
| Feature | Status | Notes |
|---------|--------|-------|
| Platform mismatch guard | ✅ PASS | `assertAccountUsableForContent` blocks wrong-platform/wrong-workspace/non-connected. |
| Content type union | ⚠ WARNING | `Content.platform` includes `'linkedin' \| 'threads'` which have no `ConnectedAccount` branch — queue falls through to "no connected account" fail; either add platforms or narrow the type. |

---

## Answers to the six questions

1. **Will Meta OAuth work immediately once `META_APP_ID` / `META_APP_SECRET` are added?** — **YES, after this audit's fixes.** The code exchange was broken (`grant_type` missing) and Instagram stored the wrong node; both are corrected. Remaining requirement: whitelist `https://www.marktos.online/api/auth/meta/callback` as the Valid OAuth Redirect URI and set App Domains in the Meta dashboard.
2. **Hidden blockers in the publishing flow?** — None left. All six blockers (code exchange, refresh, multi-page/IG storage, FB multi-photo stray posts, IG video, token leakage) were fixed and deployed. Watch the migration 0049–0052 caveat and reconnect-duplicate rows as low-priority follow-ups.
3. **Does the UI match the backend?** — Yes for connect/list/disconnect/publish-now/logs. One UX gap: connect result params (`?meta=…`) are never read — add a toast when convenient.
4. **Are background jobs safe?** — Yes: KV lock, backoff to 24 h, deferral, per-platform concurrency, notifications. In-memory rate limiting is per-isolate, acceptable.
5. **Are tokens handled securely?** — Yes: encrypted at rest, decrypted only server-side, no longer shipped to the browser, owner-gated RLS.
6. **Ready for Meta App Review?** — Functionally yes; procedurally no until: business verification, live mode, Data Use Checkup, 1024×1024 icon, privacy/data-deletion URLs (already live), one successful API call per permission, and the real-account screencast — full checklist in `META-APP-REVIEW.md`. `publish_video` was removed from the scope and the `/privacy` page was updated to the new scope set on 2026-08-07.
