# Meta (Facebook/Instagram) App Review Report — MarketOS (OS Markt)

**Date:** August 7, 2026
**Scope:** App Dashboard configuration for Meta App Review / Advanced Access submission
**Basis:** Current MarketOS implementation (`src/lib/meta/*`, auth routes, legal pages) + Meta official documentation (developers.facebook.com: Graph API Changelog, Instagram Platform App Review, Pages API, Video API, Webhooks for Pages).

> **Note:** No Meta Developer Console page content was provided yet. Values marked **UNKNOWN** must be copied from your App Dashboard (`developers.facebook.com/apps/<APP_ID>/`). Fields below are organized by dashboard page. Everything is verified against the official docs listed under each section.

---

## 0. CRITICAL BLOCKER — App credentials not deployed

| | |
|---|---|
| **Field** | Cloudflare Worker secrets `META_APP_ID`, `META_APP_SECRET` |
| **Current value** | **Not set.** `wrangler secret list` shows only `CRON_API_KEY`, `ENCRYPTION_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `X_CLIENT_ID`, `X_CLIENT_SECRET`. Verified live: `GET https://www.marktos.online/api/auth/meta?workspace_id=...` returns **500** (`src/lib/meta/oauth.ts:8-13` throws "META_APP_ID and META_APP_SECRET must be set"). |
| **Recommended value** | `wrangler secret put META_APP_ID` and `wrangler secret put META_APP_SECRET` (from App Dashboard → App Settings → Basic) |
| **Reason** | OAuth, token exchange, and Graph API calls all fail without them. The Meta integration is currently **non-functional in production**. |
| **Official Meta requirement** | A valid App ID/Secret pair is required for all Facebook Login and Graph API calls. |
| **Required action** | Add both secrets, redeploy (`npm run deploy`), re-verify `/api/auth/meta` returns a redirect to Facebook's dialog. |

---

## 1. App Settings → Basic

### App ID / App Secret
- **Current value:** UNKNOWN (in your App Dashboard) — not set as worker secrets (see Block 0).
- **Recommended value:** The App ID and App Secret of the production Meta app. App Secret shown via App Dashboard → Settings → Basic → Show.
- **Reason:** Consumed by `src/lib/meta/oauth.ts:9-10` for the login dialog and server-side code exchange.
- **Official Meta requirement:** Required. Never ship the App Secret client-side; our exchange happens server-side (`exchangeCodeForToken`), which is correct.
- **Required action:** Set secrets (Block 0).

### App Name
- **Current value:** UNKNOWN
- **Recommended value:** "MarketOS" (must match the name users see in the login consent screen).
- **Official Meta requirement:** Required. Name shown in the Facebook/Instagram authorization dialog.

### App Icon
- **Current value:** UNKNOWN
- **Recommended value:** 1024×1024 PNG, on-brand.
- **Official Meta requirement:** **Required before submission** — listed as an action item in the App Review flow ("App icon (1024x1024)"). Missing icon blocks submission.
- **Required action:** Upload in App Settings → Basic.

### App Category
- **Current value:** UNKNOWN
- **Recommended value:** "Business Tools" (SaaS scheduling/publishing tool).
- **Official Meta requirement:** Required in App Review action items ("App Category").
- **Required action:** Select the category that best matches a social media publishing tool.

### Business Email
- **Current value:** UNKNOWN
- **Recommended value:** The email where App Review results and developer alerts are sent.
- **Official Meta requirement:** Required (set in Developer Settings, referenced in App Review action items).

### App Domains
- **Current value:** UNKNOWN
- **Recommended value:** `marktos.online` **and** `www.marktos.online`
- **Reason:** The marketing site lives at `marktos.online` (see og:url in the deployed HTML) while the app runs at `www.marktos.online`. Both must be listed or Facebook Login can fail domain checks.
- **Official Meta requirement:** App Domains must match the domain of the Site URL / redirect URIs. OAuth redirect URIs are matched **exactly** (scheme + host + port + path).
- **Required action:** Add both domains.

### Privacy Policy URL
- **Current value:** UNKNOWN in dashboard; the page exists at `https://www.marktos.online/privacy`
- **Recommended value:** `https://www.marktos.online/privacy`
- **Reason:** This page already contains the "Meta Platform Data" and "Meta Permissions" sections required by Meta (verified in `src/app/privacy/page.tsx:33-51`).
- **Official Meta requirement:** **Required** before App Review. Must be a public HTTPS URL on the app's own domain.
- **Warning:** Do not use a URL on another domain — reviewers reject privacy policies hosted off-domain.
- **Required action:** Set the URL in App Settings → Basic.

### Data Deletion Instructions URL
- **Current value:** UNKNOWN in dashboard; the page exists at `https://www.marktos.online/data-deletion`
- **Recommended value:** `https://www.marktos.online/data-deletion`
- **Reason:** The page documents Meta-side revocation (Facebook/Instagram Apps and websites settings, Accounts Center) — exactly what Meta wants.
- **Official Meta requirement:** Apps using Facebook Login must provide a Data Deletion Callback URL **or** Data Deletion Instructions URL. Missing it is a common automatic rejection.
- **Required action:** Set the URL. (Callback URL is optional — instructions URL satisfies the requirement.)

### User Data Deletion — deletion of hosted content
- **Current value:** The `/data-deletion` page also documents email-based deletion via `mailto:support@marktos.online` (privacy page footer, `src/app/privacy/page.tsx:277`).
- **Recommended value:** Keep as-is.
- **Official Meta requirement:** Users must be able to request deletion of data you hold; instructions must be reachable.
- **Required action:** None (already implemented).

---

## 2. Facebook Login → Settings (product)

### Valid OAuth Redirect URIs
- **Current value:** UNKNOWN in dashboard. Code builds it dynamically: `${origin}/api/auth/meta/callback` (`src/app/api/auth/meta/route.ts:15`).
- **Recommended value:** `https://www.marktos.online/api/auth/meta/callback`
- **Reason:** This is the exact value the app sends to Meta. The redirect URI is compared to the whitelist **exactly** — trailing slashes, case, and scheme must match byte-for-byte.
- **Official Meta requirement:** Required for Facebook Login. If unset, OAuth fails with "URL Blocked: This redirect failed because the redirect URI is not whitelisted in the app's Client OAuth Settings."
- **Warning:** Because the app derives the URI from the request origin, the OAuth flow **only works on `www.marktos.online`**. Logging in via the workers.dev preview URL will fail OAuth — expected, not a bug.
- **Required action:** Add the URI. Do **not** add wildcard domains like `*.marktos.online`.

### Site URL
- **Current value:** UNKNOWN
- **Recommended value:** `https://www.marktos.online/`
- **Official Meta requirement:** Required for web apps using Facebook Login.

### Enforce HTTPS / Use Strict Mode
- **Current value:** Production is served over HTTPS by Cloudflare.
- **Recommended value:** Keep enabled (defaults on).
- **Official Meta requirement:** Required; HTTPS-only.

### Login behavior / redirect
- **Current value:** Server-side redirect flow with `response_type=code`, `state` CSRF token (validated in `src/app/api/auth/meta/callback/route.ts:54`). No client-side SDK — fully server-side OAuth. ✓ Compliant.
- **Recommended value:** Keep as-is.
- **Required action:** None. (This is the correct pattern for a server-side web app; no "Embedded Browser OAuth Login" settings apply.)

---

## 3. Use cases & permissions (Advanced Access)

The app requests exactly these scopes in `src/lib/meta/oauth.ts:21` (updated 2026-08-07 — see #3 below for the renames):

```
pages_show_list,pages_manage_posts,instagram_business_basic,instagram_business_content_publish
```

> **2026-08-07 change:** `publish_video` removed (never used — FB path publishes text/photos only). `instagram_basic` → `instagram_business_basic` and `instagram_content_publish` → `instagram_business_content_publish` (old short-form Instagram scope values were deprecated by Meta on 2025-01-27 and rejected by the OAuth dialog).

### pages_show_list
- **Current value:** Requested in OAuth scope. Used by `getUserPages()` → `GET /me/accounts` (`src/lib/meta/accounts.ts:8`) and `getPageInstagramAccount()` → `GET /{page_id}?fields=instagram_business_account{...}` (`accounts.ts:22`).
- **Recommended value:** Keep.
- **Reason:** Required to list the user's Pages and to resolve each Page's linked Instagram Business account.
- **Official Meta requirement:** Required for `/me/accounts` and for `feed` webhook subscriptions. **Advanced Access requires App Review**.
- **Required action:** Include in the "Pages API" use case submission.

### pages_manage_posts
- **Current value:** Requested. Used by `publishToFacebook()` → `POST /{page_id}/feed` and `POST /{page_id}/photos` (`src/lib/meta/publish.ts:85-116`).
- **Recommended value:** Keep.
- **Reason:** The core Facebook publishing permission.
- **Official Meta requirement:** `POST /{page-id}/feed` and photo publishing require `pages_manage_posts` (Pages API docs). App Review required for Advanced Access.
- **Required action:** Include in submission; demo video must show text and photo posts being created.

### publish_video — REMOVED 2026-08-07 ✅
- **Previous value:** Requested in the scope string, and disclosed on the privacy page as "to upload and publish video content to Facebook and Instagram" (`src/app/privacy/page.tsx:49`).
- **Reason for removal:** The code **never publishes video to Facebook** — `publishToFacebook()` handles text and photos only (`publish.ts:53-130`). Instagram video/Reels publishing goes through `instagram_business_content_publish`, not `publish_video`. The permission was rejected as invalid by the OAuth dialog ("Invalid Scopes") for this app's use-case config.
- **Required action:** ✅ Done 2026-08-07 — `publish_video` line removed from `/privacy`.

### instagram_business_basic
- **Current value:** Requested (renamed from `instagram_basic` on 2026-08-07). Used to read `{id, username, name, profile_picture_url}` of the linked IG account (`accounts.ts:22`).
- **Recommended value:** Keep.
- **Reason:** Needed to discover and display the Instagram Business account bound to the Page.
- **Official Meta requirement:** The current scope value per Meta's "Business Login for Instagram" doc (updated Mar 2026); listed under "Instagram API with Facebook Login" permissions. **Advanced Access requires App Review + Business Verification.**
- **Required action:** Submit under the Instagram use case; the account name/username/picture must be visibly rendered in the app (Settings → connected accounts shows them — good, `AccountsClient.tsx` renders account rows).

### instagram_business_content_publish
- **Current value:** Requested (renamed from `instagram_content_publish` on 2026-08-07). Used by `publishToInstagram()` → `POST /{ig_id}/media` + `POST /{ig_id}/media_publish` (`publish.ts:151-166`).
- **Recommended value:** Keep.
- **Reason:** The only permission that lets the app publish images/videos/Reels to the connected IG account.
- **Official Meta requirement:** Current scope value per Meta docs; Advanced Access requires **App Review + Business Verification**. Requires **at least 1 successful API call** with this permission before submission.
- **Required action:** Perform one real IG publish from the app (with a tester account) before submitting; screencast must show the publish flow end-to-end.

### Permission not requested that you might expect (no action needed)
- `pages_read_engagement` — **Not needed.** `getPostStatus()` (`publish.ts:182`) exists but is **dead code** — no caller in `src/`. Nothing reads Page posts. Do not add it.

---

## 4. App Review → Requests (submission flow)

### Use case selection
- **Current value:** N/A
- **Recommended value:** Two separate requests:
  1. **Pages API — Posting content** (covers `pages_show_list`, `pages_manage_posts`), and
  2. **Instagram content publishing** (covers `instagram_business_basic`, `instagram_business_content_publish`).
- **Official Meta requirement:** Review is per use case / per permission; each permission is evaluated individually.
- **Required action:** Submit both; do not bundle unrelated permissions.

### App can be loaded and tested externally
- **Current value:** MarketOS is a public web app — reviewers can reach `https://www.marktos.online`, register, and connect a Page/IG account. ✓
- **Recommended value:** Confirm in the submission.
- **Official Meta requirement:** Required action item.
- **Required action:** Create a reviewer test account (or confirm reviewers can self-register); provide the URL.

### Login button visible + brand guidelines
- **Current value:** Settings → Accounts shows "Connect Facebook" / "Connect Instagram" buttons.
- **Recommended value:** Ensure the screencast shows the OAuth consent screen (Facebook's "Log in with Facebook" dialog) — reviewers must see the user explicitly granting the permissions.
- **Official Meta requirement:** Required.
- **Warning:** A screencast without the consent screen is a top rejection reason.

### Step-by-step use case description
- **Current value:** N/A — must be written per submission.
- **Recommended value:** Describe the flow: user connects FB Page → app lists Pages → user selects → app schedules/publishes text + photos (FB) and images/videos/Reels (IG) at the chosen time; account can be disconnected at any time (token revocation implemented, `src/lib/actions/publishing.ts` `disconnectAccount`).
- **Official Meta requirement:** Required; per-permission justification must name the concrete feature and why a narrower scope won't work.
- **Required action:** Write per-permission justifications grounded in the above code facts.

### Demo video / screencast
- **Current value:** N/A
- **Recommended value:** Record with a **real** Facebook Page + linked Instagram Business account (not a test user), showing: login → consent screen → account listed in Settings → publishing a post (FB) and an image (IG) from the studio → success state in the app.
- **Official Meta requirement:** Required. One screencast per permission; requested data must visibly render in the app UI.
- **Warning:** Test-user accounts, missing consent screens, and "success token only" demos cause rejection.

### At least 1 successful API call per permission
- **Current value:** Pending — Meta OAuth is currently broken in production (Block 0).
- **Official Meta requirement:** Required before requesting Advanced Access for certain permissions.
- **Required action:** After secrets are set: connect a test FB account, publish once to FB and once to IG, then submit.

### App Verification details
- **Current value:** N/A
- **Recommended value:** Provide: platform "Web"; Site URL `https://www.marktos.online/`; step-by-step reviewer login instructions (register → create workspace → Settings → Accounts → Connect Facebook/Instagram); optional reviewer credentials if you supply a test account.
- **Official Meta requirement:** Required action item in the submission.

---

## 5. Business Verification

- **Current value:** UNKNOWN
- **Recommended value:** Complete Meta Business Verification in Business Manager **before** submitting App Review.
- **Official Meta requirement:** **Required** for Advanced Access (Instagram API overview: "This access level requires App Review and Business Verification"). Attempting review before verification passes is the most common sequencing mistake.
- **Required action:** Verify the business identity first; do not submit before it completes.

---

## 6. App mode, roles, and testing

### App Mode
- **Current value:** UNKNOWN
- **Recommended value:** Keep in **Development** while testing, switch to **Live** before submitting for review (Advanced Access applies only to Live apps).
- **Official Meta requirement:** Apps in Development Mode are blocked from receiving Advanced Access.
- **Required action:** Switch to Live when ready. Until then, only users with app roles can use the integration (Standard Access).

### App roles / test users
- **Current value:** N/A
- **Recommended value:** Add yourself + a real FB/IG account holder as testers/developers on the app while in Development Mode.
- **Official Meta requirement:** Standard Access works only for people with roles on the app or business portfolio that claimed it.
- **Required action:** Add roles for pre-review testing.

---

## 7. Graph API version

- **Current value:** **`META_API_VERSION=v26.0` set 2026-08-07** — wrangler secret + `.env.local` + `.dev.vars`. All three modules read the env var (`oauth.ts:4`, `accounts.ts:4`, `publish.ts:5`) → production runs **v26.0**.
- **Recommended value:** Keep `v26.0` (current release July 29, 2026); v22.0 (previous default) is supported **only until May 20, 2027**.
- **Reason:** Official changelog: latest is **v26.0 (July 29, 2026)**; v22.0 (introduced Jan 21, 2025) is supported **only until May 20, 2027**. Running an old version works today but is unnecessary risk; the version drives the OAuth dialog URL too (`oauth.ts:6`).
- **Official Meta requirement:** Versions are retired on a rolling ~2-year schedule.
- **Required action:** `wrangler secret put META_API_VERSION` (or use `wrangler vars put`), redeploy, re-test OAuth + publish. No code change needed since all three modules read the env var.

---

## 8. Webhooks (optional — recommended later, not required for review)

- **Current value:** Endpoint exists: `POST /api/webhooks/meta` with GET verification + HMAC-SHA256 signature check (`src/app/api/webhooks/meta/route.ts`). Returns 501 until configured. Feed events are only logged (no DB writes yet).
- **Recommended value (if enabling):**
  - App Dashboard → Webhooks → Pages product: Callback URL `https://www.marktos.online/api/webhooks/meta`, Verify token = the value of `META_WEBHOOK_VERIFY_TOKEN` secret.
  - Requires `META_APP_SECRET` (already needed for OAuth) and `META_WEBHOOK_VERIFY_TOKEN`.
  - Subscribe pages via `POST /{page_id}/subscribed_apps?subscribed_fields=feed` with a Page access token.
- **Official Meta requirement:** `feed` webhooks require **`pages_manage_metadata` + `pages_show_list`** permissions (Webhooks for Pages docs). `pages_manage_metadata` is **NOT currently requested** — enabling real feed webhooks means adding it (and extending the App Review submission and privacy disclosures).
- **Required action:** Only do this when real-time monitoring is actually needed. Webhooks are **optional** for App Review of a publishing app — they are not a submission requirement.
- **Warning:** Do not add `pages_manage_metadata` speculatively — every requested permission must be demonstrated in review.

---

## 9. Data Use Checkup

- **Current value:** N/A
- **Recommended value:** Complete it in the App Dashboard before submission.
- **Official Meta requirement:** Required prerequisite for App Review.
- **Required action:** Fill it in; answers must match the privacy policy (data collected: page/IG name, ID, picture, tokens; purpose: publishing; retention: until account disconnect or data deletion request).

---

## 10. Already-compliant implementation (no action)

Verified in code — keep as-is:
- **CSRF protection:** `state` param generated and validated (`meta/route.ts:14`, `callback/route.ts:54`). ✓
- **Tokens encrypted at rest** with `ENCRYPTION_KEY` (AES, `src/lib/crypto.ts`), including refresh tokens. Satisfies Platform Policy IV.1. ✓
- **Long-lived token exchange** via `fb_exchange_token` (`oauth.ts:44-57`) with `token_expires_at` persisted. ✓
- **Token revocation on disconnect** (`DELETE /{app_id}/permissions`, `oauth.ts:70-80`). ✓
- **Legal pages:** Meta-specific privacy sections (Meta Platform Data + Meta Permissions), terms (publishing responsibilities), data-deletion instructions. ✓
- **Rate limiting + retry with backoff** on Graph calls (`src/lib/rate-limit.ts`, `publish.ts:16-41`). ✓

---

## Missing requirements

1. **`META_APP_ID` / `META_APP_SECRET` secrets** — **SET 2026-08-07** (wrangler secrets + `.env.local` + `.dev.vars`); `/api/auth/meta` now redirects to the Facebook dialog. ✅
2. **App Dashboard values UNKNOWN** (need console access or screenshots): App Icon, Category, Business Email, App Domains, Privacy Policy URL, Data Deletion URL, Site URL, Valid OAuth Redirect URI, App Mode, Business Verification status, Data Use Checkup status, and the Pages/Instagram use cases ("Ready for testing").
3. **`META_API_VERSION`** — **SET to `v26.0` 2026-08-07.** ✅
4. **publish_video scope** — **removed 2026-08-07** (scope string + docs). Remaining: `/privacy` copy still lists it — remove the line.
5. **Webhook secrets** (`META_WEBHOOK_VERIFY_TOKEN`) — only if enabling webhooks; skip otherwise.

## Possible App Review issues

1. ~~Unused `publish_video` permission~~ — **resolved 2026-08-07** (removed from scope).
2. ~~**Privacy page inaccuracy**~~ — **resolved 2026-08-07**: `/privacy` updated to the current scope set (`pages_show_list`, `pages_manage_posts`, `instagram_business_basic`, `instagram_business_content_publish`).
3. **Business Verification not completed before submission** — Advanced Access will be denied.
4. **Screencast mistakes** — test-user account, missing consent screen, or no visible data rendering (account row must appear in Settings).
5. **Inconsistent privacy/legal disclosures** — review answers must match `/privacy` wording.
6. **Speculative permissions** (e.g., `pages_manage_metadata` for webhooks) without demonstration.

## Final checklist

- [x] `wrangler secret put META_APP_ID` + `META_APP_SECRET`; redeploy; confirm `/api/auth/meta` redirects to Facebook dialog (verified 2026-08-07 — 307 to `https://www.facebook.com/v26.0/dialog/oauth?client_id=1476910251152517`)
- [x] Set `META_API_VERSION=v26.0` (2026-08-07)
- [ ] Dashboard: App icon (1024×1024), Category, Business Email, App Domains (`marktos.online`, `www.marktos.online`)
- [ ] Dashboard: Privacy Policy URL `https://www.marktos.online/privacy`
- [ ] Dashboard: Data Deletion Instructions URL `https://www.marktos.online/data-deletion`
- [ ] Dashboard (Facebook Login): Valid OAuth Redirect URI `https://www.marktos.online/api/auth/meta/callback` (+ `http://localhost:3000/api/auth/meta/callback`); Site URL `https://www.marktos.online/`
- [ ] Dashboard: enable **Manage everything on your Page** use case (`pages_show_list`, `pages_manage_posts` = Ready for testing) and **Instagram API with Facebook Login** (`instagram_business_basic`, `instagram_business_content_publish` = Ready for testing)
- [x] Remove `publish_video` from scope + fix `/privacy` copy (both done 2026-08-07)
- [ ] Complete Business Verification (before submission)
- [ ] Complete Data Use Checkup
- [ ] Development Mode: add tester roles; run 1 successful FB publish + 1 successful IG publish
- [ ] Switch app to Live Mode
- [ ] Submit two use cases (Pages posting; Instagram content publishing) with per-permission justifications, real-account screencasts showing the consent screen and Settings account rendering, reviewer login instructions
