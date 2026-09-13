# MarketOS Social Accounts & Publishing — Architecture Audit

> Type: analysis only. No code, schema, or PRD modified.
> Sources: `docs/PRD-skills-prd.md` (product requirements), `prisma/schema.prisma` (`ConnectedAccount`, `Content`, `PublishLog`), `src/lib/meta/*`, `src/lib/tiktok/*`, `src/lib/x/*`, `src/lib/publishing/*`, `src/app/api/auth/*/callback`, official Meta / Instagram / TikTok / X docs (fetched Sep 2026).
> Labels: **CONFIRMED** = verified in official docs or repo code · **LIKELY** = strong multi-source 2026 evidence, re-validate in portal · **REQUIRES PLATFORM APPROVAL** = blocked until review/audit passes · **UNKNOWN / NEEDS VALIDATION** = do not build on assumption.

---

# 1. Executive Summary

Your assumption ("user pastes a secret/API key per client social account") is **incorrect — do not build that**. **CONFIRMED** correct model:

- **One set of MarketOS developer credentials** (1 Meta App, 1 TikTok app, 1 X app) stored server-side in env.
- Per client account: **OAuth authorization** → MarketOS receives a **user/page access token + (where supported) refresh token**, discovers the client's Pages/IG accounts via API, user **picks the asset**, MarketOS **encrypts and stores per-workspace tokens**.
- Publishing uses stored tokens server-side. No client secret ever touches the browser or the end user.

MarketOS already implements ~70% of this correctly (direct OAuth for Meta/TikTok/X, AES-256-GCM token encryption in `src/lib/crypto.ts`, Redis-distributed queue lock, retry+refresh in `src/lib/publishing/queue.ts`, workspace check in `validation.ts`).

**Recommendation (one decision): build direct integrations, Meta + Instagram first, TikTok second, X gated/delayed — no unified provider at this stage.** Reasons: (a) Meta/TikTok native APIs are free and you already built them; (b) unified vendors ($149–$599/mo base + per-profile) destroy your EGP-unit economics pre-PMF and still require BYOK for X in 2026; (c) the single biggest launch blocker is **platform approval, not code** — Meta App Review (Tech Provider / Advanced Access) + TikTok scope approval + audit (else private-only posts) + X pay-per-use billing. Fix the 6 critical gaps below before launch.

**Critical gaps found (must-fix before multi-client SaaS):**
1. `ConnectedAccount @@unique([platform, accountId])` is **global, not per-workspace** — same FB Page/IG in two workspaces collides; Meta callback `upsert` then silently keeps the *old* workspace (cross-client leak vector).
2. Meta callback **auto-connects ALL Pages** to one workspace with no picker — breaks Workspace = Client model (Client A pages land in Client B workspace).
3. Mixed permission families in `src/lib/meta/oauth.ts` scope string (`pages_*` + `instagram_business_*`) — official docs define two incompatible families (FB Login vs IG Login); **NEEDS VALIDATION**, likely App Review rejection.
4. Page-token lifetime stored as user-token `expires_in` — long-lived Page tokens **do not expire by time** (**CONFIRMED**); current expiry UX will false-positive "expired".
5. X 2026 pricing: **no free tier for new apps, ~$0.015/post, ~$0.20/post with URL, 403 `client-forbidden` unless app is in production/pay-per-use** (**LIKELY**, re-validate in X portal) — unpriced X publishing = unbounded cost + failed publishes.
6. TikTok unaudited = **private-only posts** (**CONFIRMED**) + `PULL_FROM_URL` needs verified domain (**CONFIRMED**) — MVP will "work" but look broken to users until audit passes.

---

# 2. Problem Definition

You got stuck at: "where do I get a secret key per Facebook/Instagram/TikTok account?" That mental model applies to **API-key services** (e.g., maps keys), not social publishing.

Actual model (**CONFIRMED** across all four platforms):

| Concept | What it is | Who owns it | Example |
|---|---|---|---|
| Developer/app credentials | MarketOS identity with the platform | MarketOS (you), once | `META_APP_ID/SECRET`, `TIKTOK_CLIENT_KEY/SECRET`, `X_CLIENT_ID/SECRET` |
| OAuth authorization | Client (or agency acting as client admin) clicks "Connect", logs into the platform, grants scopes | Client's FB user / TikTok user / X user | "Allow MarketOS to manage Pages / publish videos / post tweets" |
| Platform account/asset | The publishable target | Client | FB Page A, IG professional A, TikTok user A, X user A |
| Access token | Short/long-lived secret to call API as that asset | Stored encrypted per workspace | Page access token, TikTok `access_token`, X user token |
| Refresh token | Trades for a new access token | X + TikTok yes; Meta Page tokens no-refresh model | `offline.access` (X), TikTok refresh |
| Account/page IDs | Which asset the token targets | Discovered via API after OAuth | `page.id`, `ig.id`, X `user.id` |

So the per-workspace flow is: Workspace (Client A) → Settings → Connect → platform login → grant → MarketOS lists *that grant's* assets → user selects Page A / IG A → encrypted `ConnectedAccount` row scoped to Workspace A. Repeat in Workspace B for Client B. The agency operator must have admin/task rights on each client's asset (or the client clicks connect themselves) — there is no way for MarketOS to bypass that, by design.

---

# 3. Platform-by-Platform Analysis

## Meta / Facebook

- **OAuth flow (CONFIRMED):** `GET https://www.facebook.com/{v}/dialog/oauth?client_id&redirect_uri&state&scope` → code → server `GET graph.facebook.com/{v}/oauth/access_token` (code exchange) → `fb_exchange_token` (short→long-lived user, ~60d) → `GET /me/accounts` (or `/{user-id}/accounts`) with long-lived user token → per-Page `access_token`. Code in `lib/meta/oauth.ts` + `accounts.ts` follows this correctly.
- **App requirements (CONFIRMED):** one Meta App (Business type for Business Login), Facebook Login product, exact Valid OAuth Redirect URI, Live Mode for public users.
- **Scopes (REQUIRES PLATFORM APPROVAL / NEEDS VALIDATION):** current code requests `pages_show_list,pages_manage_posts,instagram_business_basic,instagram_business_content_publish`. Official docs define **two families that must not mix**: FB-Login family (`instagram_basic`, `instagram_content_publish`, `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`, …) vs IG-Login family (`instagram_business_basic`, `instagram_business_content_publish`, …). Your string mixes `pages_*` with `instagram_business_*`. **LIKELY** wrong; decide one login family (recommend FB Login for Business since you need Pages + IG together) and correct scopes to e.g. `pages_show_list,pages_read_engagement,pages_manage_posts,instagram_basic,instagram_content_publish`. Also `publish_video` is required for Page video (**CONFIRMED** in Manage-a-Page docs) but missing from scope string.
- **App review (REQUIRES PLATFORM APPROVAL, CONFIRMED):** as a Tech Provider serving businesses you don't own → Advanced Access + App Review (use-case + screencast per permission) + Business Verification + annual Data Use Checkup. Dev-mode tokens only work for app-role users — this alone blocks "real SaaS" until approved.
- **Account types (CONFIRMED):** publish requires the grantor can perform `CREATE_CONTENT`/`MANAGE`/`MODERATE` tasks on the Page. No personal-profile publishing via this API.
- **Discovery (CONFIRMED):** `GET /me/accounts` → `{id,name,access_token}` per Page; matches `getUserPages()`.
- **Token types/expiry (CONFIRMED):** user short-lived (hours) → user long-lived (~60d) → Page long-lived (**no time expiry**, invalidated by password change, permission removal, app restriction, PPA/2FA issues). Your callback stores user-level `expires_in` against the *Page* token — fix (see §13).
- **Publishing (CONFIRMED):** `POST /{page-id}/feed|photos|videos`; media via public URL; Page Publishing Authorization (PPA) and 2FA can hard-fail publishes with no pre-check API — surface as reconnect/verify UX.
- **Rate limits/webhooks/status (LIKELY/CONFIRMED):** Graph rate limiting + `X-RateLimit-*`-style throttling; webhooks for page/feed changes available (`META_WEBHOOK_VERIFY_TOKEN` scaffolding exists); post IDs/URLs returned for status. Exact numeric caps vary — enforce backoff, don't hardcode.
- **Re-auth:** any invalidation → user must redo Login; SDK auto-refresh only applies to native mobile flows, not your server flow.

## Instagram

- **Hard prerequisite (CONFIRMED):** target must be a **Professional account (Business or Creator) linked to a Facebook Page** (FB-Login path). **Personal accounts are NOT supported.** The grantor must perform tasks on the linked Page. Your onboarding must detect and explain: personal → convert; unlinked → link; no task rights → ask client admin.
- **OAuth (CONFIRMED):** same Facebook Login as above; no separate "Instagram secret per account". After OAuth: `GET /{page-id}?fields=instagram_business_account{…}` → IG ID. Matches `getPageInstagramAccount()`.
- **Scopes (REQUIRES PLATFORM APPROVAL):** `instagram_basic` + `instagram_content_publish` (+ `pages_read_engagement`; + `ads_management`/`ads_read` if BM-granted role; product-tagging adds `catalog_management` + shop perms). See scope-family warning above.
- **Publishing (CONFIRMED):** two-step: `POST /{ig-id}/media` (container: `image_url|video_url`, `media_type`, `caption`, carousel flags) → poll container `status_code` → `POST /{ig-id}/media_publish?creation_id=`. Media must be publicly fetchable (Cloudinary signed/public URL strategy required). **LIKELY** limit 50–100 API posts / IG / 24h rolling (docs show both 50 and 100 across versions — enforce 50 client-side, handle limit errors). IG **requires media** (your queue already enforces — good). PPA/2FA failures apply transitively via linked Page.
- **Approval (REQUIRES PLATFORM APPROVAL):** same Tech-Provider Advanced Access gate as Meta. No approval = no multi-client SaaS.

## TikTok

- **OAuth (CONFIRMED):** Login Kit: `https://www.tiktok.com/v2/auth/authorize/?client_key&scope&redirect_uri&state` → code → `POST open.tiktokapis.com/v2/oauth/token/` (`authorization_code` → `refresh_token` grants). Your `lib/tiktok/oauth.ts` matches. Scopes in code (`user.info.basic,video.upload,video.publish`) match Content Posting API.
- **Products/scopes (REQUIRES PLATFORM APPROVAL):** enable Content Posting API + Direct Post in app dashboard; `video.upload` (inbox/draft) vs `video.publish` (direct post) each need approval **and** per-user grant. Photo posting uses `/v2/post/publish/content/init/` with `post_mode`+`media_type` (your `errors.ts` only models video — gap).
- **Sandbox/audit trap (CONFIRMED, highest TikTok risk):** **unaudited clients post to private/SELF_ONLY only**; public posting requires passing TikTok audit. MVP demo will "succeed" but be invisible — communicate explicitly.
- **Media transfer (CONFIRMED):** `FILE_UPLOAD` (init → `upload_url` valid 1h → chunked PUT → poll `publish_id` via post-status endpoint) vs `PULL_FROM_URL` (**requires verified domain/URL-prefix ownership**, https, no redirects, accessible for 1h). Cloudinary URLs are **not** your verified domain — plan to serve via verified MarketOS domain or switch to `FILE_UPLOAD`.
- **Tokens (LIKELY / NEEDS VALIDATION):** short-lived access + rotating refresh; persist both atomically on every refresh; exact lifetimes vary — do not hardcode, use `expires_in` + pre-emptive refresh. Revocation via `/v2/oauth/revoke/`.
- **Caps/errors (CONFIRMED families):** `spam_risk_too_many_posts`, daily active-user caps, ≤5 pending inbox shares/24h, `url_ownership_unverified`, `privacy_level_option_mismatch` (must query `/creator_info/query/` and honor user's privacy options — product-guidance violation if hardcoded).

## X

- **OAuth (CONFIRMED):** OAuth 2.0 Authorization Code **with PKCE (S256)** + `state`; scopes in code (`tweet.read tweet.write users.read offline.access`) are correct and complete for posting. `offline.access` is mandatory for refresh — without it tokens die in ~2h and users reconnect forever. Your `lib/x/oauth.ts` implements PKCE/verifier/challenge correctly.
- **App/pricing gate (LIKELY — re-validate in X portal before promising; treat as blocking):** multiple 2026 sources agree: **no free tier for new developers; pay-per-use default (~$0.015/text post, ~$0.20/post containing a URL, reads metered, 2M read cap); legacy Basic/Pro closed to new signups; posts 403 `client-forbidden` unless app is in production/pay-per-use package with credits.** This single item can exceed your entire Pro-plan margin on link-heavy customers. Gate X behind explicit opt-in + cost pass-through or delay.
- **Publishing (CONFIRMED families):** `POST api.x.com/2/tweets` (immediate only — **no native scheduling**; your Redis queue is the scheduler, correct). Text limits depend on the *account's* subscription (280 vs 25k) — cannot hardcode; media upload is a separate v1.1 flow that historically requires **OAuth 1.0a user context** — if you need image/video tweets, OAuth 2.0 alone is **UNKNOWN / NEEDS VALIDATION** in your current `publishTweet` path (verify whether it is text-only today).
- **Tokens (CONFIRMED pattern):** access ~2h; **refresh token rotates on every use — old value dies immediately; both tokens must be persisted in one atomic write** (your queue updates both but not transactionally with publish — race under concurrency; see §7). Revoke via `/2/oauth2/revoke`.
- **Limits (LIKELY):** ~100 posts/15min/user, ~10k/24h/app; duplicate-text rejection; 429 with `x-rate-limit-*` headers. Programmatic replies restricted on self-serve tiers (2026).

---

# 4. OAuth Architecture

Correct architecture (all platforms): **single MarketOS app → per-workspace OAuth grant → per-asset token**.

```
MarketOS env (ONE per platform)          Workspace A (Client A)            Platform
META_APP_ID/SECRET ─┐
TIKTOK_KEY/SECRET ──┼─ /api/auth/{meta,tiktok,x}?workspace={A}&platform={p}
X_CLIENT_ID/SECRET ─┘        │ state+nonce+workspace signed, httpOnly cookie
                             ▼
                    User clicks Connect → platform login → grant scopes
                             │ code → callback
                             ▼
                    validate state │ exchange code server-side
                    discover assets (pages/IG/creator/me)
                    USER PICKS asset (missing today for Meta — fix)
                    encrypt (AES-256-GCM) → ConnectedAccount(workspace=A)
```

Per-platform deltas: Meta needs code→long-lived-user→per-page-token + IG resolution + PPA/2FA handling; TikTok needs scope approval + audit + upload-mode + privacy-options query; X needs PKCE verifier round-trip + `offline.access` + rotation-safe persist + funded/production app. Common hardening (all): signed `state` binding workspace+platform+nonce+expiry, exact redirect-URI match, one-time code, server-only secrets, minimal-scope requests, token-validity probe before storing `ACTIVE`.

Failure matrix: OAuth success + discovery empty → guided empty-state (Meta `?meta=nopages|noig` exists — good; extend to TikTok/X); wrong account picked → allow rename/disconnect/re-pick (do not auto-republish); user cancels (`error=access_denied`) → silent return, no row; code exchange fail → error redirect + log without secrets; expiry → pre-emptive refresh (X/TikTok) or re-login prompt (Meta Page invalidation); refresh fail → mark `EXPIRED`, pause queue for that account, FCM + settings banner; external revoke/permission loss/page-owner change/IG-unlink/social-deletion → next API 4xx maps to `REVOKED`, pause, notify, require reselect; platform API change → version-pinned clients + adapter seam (see §7) + admin kill-switch per platform.

---

# 5. Workspace / Client / Connected Account Model

Current `Workspace → ConnectedAccount` is **conceptually right for "1 workspace = 1 client/brand"** (your PRD's model) but **insufficient as implemented** for a real agency product:

- A `ConnectedAccount` row today conflates three things: **connection/grant** (who authorized, which OAuth grant, refresh lineage) + **asset identity** (platform + `accountId` + name/avatar) + **credential** (ciphertext + expiry + status). That is why the global `@@unique([platform, accountId])` breaks multi-workspace use and why "reconnect same Page in Workspace B" is undefined.
- You do **not** need a separate `Client/Brand` table if you keep the "workspace IS the client" invariant (recommended — matches billing/roles/content scoping). If you ever need multi-brand inside one workspace, add `Client` then — not now.
- What you need conceptually (naming recommendation; **no schema change in this task**): `Workspace 1—* SocialConnection` (the grant: platform, workspace, grantor user, scopes granted, status) `1—* SocialAsset` (the publishable target: Page A vs IG A are **separate assets** sharing one grant where applicable) each with its own encrypted credential + expiry + `lastValidatedAt` + `disconnectedAt`. Meta's "one OAuth → N pages + M IGs" maps naturally; TikTok/X map 1:1. `PublishLog` must reference the **asset**, not just the connection, and `Content→Asset` selection must be explicit per post (today queue picks "first connected account for platform" — ambiguous the moment a workspace holds >1 Page).
- Minimal direction (for later, not now): scope uniqueness to `(workspaceId, platform, accountId)`, add asset display fields (`displayName`, `handle`, `avatarUrl`, `pageId`↔`igId` link), `grantedScopes`, `grantorUserId`, `lastValidatedAt`, `lastError`, and a `SocialOAuthState` nonce table (or signed stateless JWT) replacing bare-cookie state.

---

# 6. Security Threat Model

Scope: cross-workspace/client publish + OAuth + token store. Method: auth-patterns (AuthN vs AuthZ, server-side enforcement) + OWASP API Top 10 (BOLA/BFLA/BOPA/auth).

| # | Attack / failure | Where today | Mitigation (required) |
|---|---|---|---|
| 1 | Cross-workspace publish (A→B) — BOLA | `validation.ts` checks workspace equality (good) but Meta `upsert` key is global; queue selects "first account for platform" | Per-request server assertion `account.workspaceId == content.workspaceId`; unique per workspace; explicit `connectedAccountId` per content; test matrix A×B in CI |
| 2 | Silent workspace re-parenting | Meta callback upsert updates token but not `workspaceId` on conflict | Treat `(platform,accountId)` in another workspace as conflict → block with "already connected in Workspace X" or explicit transfer flow with audit |
| 3 | Privilege escalation (Viewer connects/publishes) | Callback checks `workspace.ownerId` only, ignores `WorkspaceMember` roles | Enforce RBAC: connect = Owner/Admin; publish = Owner/Admin/Editor; Viewer read-only; every route + action re-checks membership server-side |
| 4 | OAuth CSRF / login-fixation | `state` in cookie vs query compared (good) but unsigned + workspace in separate cookie | Signed `state` (HMAC) binding `workspace+platform+nonce+exp`; `__Host-` cookies, `SameSite=Lax`, one-time consume; exact redirect match |
| 5 | Code replay / injection | `code` regex + length (good) | Keep; add single-use nonce + 10-min expiry + PKCE for X (exists) |
| 6 | Token theft at rest | AES-256-GCM with 32B key (good) | Keep; add key rotation/version prefix (`enc:v1:` already — good), restrict `ENCRYPTION_KEY` to server, never log plaintext, decrypt only in server queue/publish path |
| 7 | Refresh-race (X/TikTok rotation) | Refresh then two separate updates | Atomic persist (single `update` of both tokens + expiry in one DB write; serialize per-account with Redis lock `publish:account:{id}`) |
| 8 | Stale-token publish storm | Expiry checked per item (good) | Add pre-flight `token_expires_at - skew` check + `validateMedia` before creating `publishing` log; mark `EXPIRED` and skip further attempts until reconnect |
| 9 | Revoked externally, still "connected" | Status only set on explicit disconnect | Map platform 401/403 subcodes → `REVOKED/EXPIRED`, pause queue for account, FCM + banner with one-click reconnect |
| 10 | SSRF via media URL / webhook forgery | Cloudinary URLs + `PULL_FROM_URL` future | Allowlist fetch, no redirects for TikTok pull, verify `META_APP_SECRET`/`TIKTOK_WEBHOOK_SECRET` signatures (scaffold exists — enforce + timestamp tolerance) |
| 11 | Audit inversion (who published what to whom) | `PublishLog` + `AdminAuditLog` exist | Log every connect/disconnect/reconnect/publish-attempt with actor, workspace, asset, platform post ID, error class; immutable append-only |
| 12 | Orphaned access after member removal / disconnect | Disconnect revokes at platform (good) | On member removal/disconnect: revoke at platform, null ciphertexts, set `REVOKED`, cancel queued items for that asset, notify owner |

Disconnect semantics: revoke at platform best-effort → destroy ciphertext → status `REVOKED` → queue skips → logs retained. Reconnect = new OAuth grant (new row or re-activate after asset re-pick, preserving history). Ownership transfer = explicit "move asset" action, never implicit via upsert.

---

# 7. Publishing Architecture

Current pipeline `CalendarEvent/Content(scheduled) → Redis workspace lock → per-account groups → platform client → PublishLog → FCM` is sound. Keep it; harden the seam.

Proposed module (deep-module reading: one small interface, platform adapters behind it):

```text
SocialProvider (interface: connectUrl / handleCallback / listAssets / refresh /
                validateMedia / publish / getStatus / disconnect)
 ├── MetaProvider (FB Page + IG via Page token; container poll for IG)
 ├── TikTokProvider (FILE_UPLOAD vs PULL_FROM_URL; privacy-options; status poll)
 └── XProvider (text/media paths; rotation-safe refresh; duplicate guard)
Queue (orchestration only: lock → due items → idempotency → per-asset serialize →
       refresh-if-needed → publish → logs → notify)
```

Assessment of your sketched methods: good, but (a) split `publish` into `createDraft/container + publish + getStatus` for IG/TikTok async flows; (b) add `probeHealth()` (cheap token/permission check for banners/cron); (c) add `classifyError()` mapping to `TOKEN_EXPIRED|REVOKED|RATE_LIMITED|INVALID_MEDIA|DUPLICATE|PLATFORM_DOWN|NEEDS_APPROVAL` — retry only the retryable; (d) make `validateMedia` platform-aware (dimensions/duration/size/caption/link rules) and run *before* queueing.

Queue correctness (required): idempotency key per `(contentId, assetId)` (DB unique on `publishing` attempt or Redis `SET NX`); workspace lock (exists, 600s — good) **plus** per-account lock to serialize refresh; retry max 3 with 10m→exponential backoff capped 24h (exists — good) + jitter; rate-limit respect (429 → honor reset header, pause asset); partial multi-platform = independent per-asset attempts, aggregate per-platform results (never fail-closed across platforms); dead-letter after max retries with `lastError` + manual "retry" action; `PublishLog` per attempt (`queued→publishing→published|failed`, `platformPostId/Url`, `errorClass`, `attemptedAt/publishedAt`); FCM success/fail + re-auth deep link; cron sweeper for stuck `publishing` rows.

Your `queue.ts` specifics: `mapAccount` decrypt-per-row is correct server-side; `getConnectedAccount` first-match is the ambiguity to remove; Meta refresh path calling user-token `fb_exchange_token` with a *Page* token is suspect (Page tokens don't refresh that way — re-login instead); TikTok/X refresh-then-retry blocks are right but need atomic persistence.

---

# 8. Universal Post vs Platform Variants

**Recommendation: `ContentItem` (canonical) + `PlatformVariant` overrides (per target asset).** One universal row alone will fail in production.

Why: character limits (X account-tier-dependent vs 2,200 TikTok vs FB/IG caption semantics), media matrices (IG media-required + container flow; TikTok video/photo-only + privacy levels; X media path distinct; FB link-friendly vs X $0.20/link cost), hashtags/mentions/link handling, aspect/duration/codec rules, and per-platform status (`published` on FB but `failed` on TikTok is normal) cannot live in one flat `caption + mediaUrls + platform` row — which is exactly what `Content{platform, platforms:Json, mediaUrls[]}` does today (single `platform` drives the queue; `platforms` JSON is unenforced).

Model: keep `Content` as canonical intent (title/caption/master media/campaign/schedule) + `ContentVariant{contentId, assetId/platform, captionOverride, mediaOverride, privacyLevel, status, platformPostId/Url, errorClass}`; queue fans out per variant; validation runs per variant at draft time (fail fast in editor, not at 9am publish). Migration-safe: backfill one variant per existing `Content.platform`. Editor UX: "common" fields + per-platform tabs showing only applicable controls (e.g., TikTok privacy selector from live `creator_info`, X link-cost warning).

---

# 9. Direct Integration vs Unified Provider

| Dimension | A: Direct (current path) | B: Unified (Ayrshare/Buffer/Postiz/…) | C: Hybrid |
|---|---|---|---|
| Architecture | MarketOS ↔ each platform OAuth+API; own queue | MarketOS → vendor → platforms; vendor owns OAuth/refresh/media flows | Direct for Meta/IG (+TikTok), vendor only if a platform proves too costly |
| Implementation | 60–70% done (Meta/TikTok/X OAuth+queue exist); remaining = picker, scope fix, variant model, hardening | Weeks to first post (one API + hosted OAuth), but multi-profile mapping + webhook rework | Direct now; vendor behind `SocialProvider` seam later |
| Dev time to MVP | 3–5 wks hardening (picker, approvals, TikTok audit, X gating) | 1–2 wks integration + vendor review | Same as A; vendor optional |
| Maintenance | Platform change handled by you (version pin + adapter) | Vendor absorbs changes (their selling point) | Absorb core; outsource edge |
| Reliability | Full control + own retries/logs; subject to your ops | Vendor 99.99% claims but extra hop + opaque failures | Core deterministic |
| Approval burden | **You** do Meta App Review + TikTok approval/audit + X app funding (unavoidable for SaaS) | Vendor holds *their* approvals; **you still need X BYOK app + credits in 2026** (Ayrshare docs: BYO X keys required, per-request headers) | Same as A for covered platforms |
| Token mgmt | You own rotation/encryption (already built) | Vendor holds user tokens (less code, more trust) | You hold core tokens |
| Security/privacy | Tokens stay in your PG; smallest blast radius | Client tokens + content transit vendor; DPA/subprocessor review required | Minimal exposure |
| Lock-in | None | Profiles, history, webhooks, pricing tied to vendor | Contained |
| Cost at your stage | Meta/TikTok ~$0 + X metered (pass-through). Cheapest pre-PMF | **Ayrshare $149 (1 profile) → $299 (10) → $599 (30), no free tier; Post-for-Me $10/1k posts; self-host Postiz free + ops.** At 30 clients ≈ $599/mo before infra — vs ~350 EGP Pro plan. **Kills unit economics.** | Direct base + optional vendor per-platform |
| Scalability/debug | Linear; full logs | Fast scale, black-box debug | Best of both |
| Features | Any native capability (containers, privacy levels, product tags) | Lowest-common-denominator + vendor lag on new endpoints | Native where it matters |
| Fit for MarketOS now | **Best** — you already paid the build cost; remaining work is approval + hardening, which vendors don't remove (X BYOK/audit remain) | Worst pre-PMF; revisit at 300+ profiles or if Meta review repeatedly fails | Only if a platform (X) proves uneconomic to own |

Verdict inside table: **A now; C only as X-escape-hatch; B no.**

---

# 10. Recommended Architecture for MarketOS

**Direct-native, workspace-scoped, asset-explicit (Option A hardened):**

- One MarketOS app per platform (env secrets, version-pinned clients: `META_API_VERSION`, TikTok `v2`, X `v2`).
- `Workspace → SocialConnection → SocialAsset(s)` conceptually; enforce `(workspace, platform, accountId)` uniqueness; asset picker mandatory post-OAuth (fix Meta auto-connect-all).
- `SocialProvider` interface with `MetaProvider/TikTokProvider/XProvider` adapters; queue owns locking/idempotency/retry/notify, never platform details.
- Canonical `Content` + `PlatformVariant` fan-out; per-variant validation at draft time.
- AES-256-GCM token store (keep), atomic rotation writes, per-account locks, `probeHealth` cron → `ACTIVE|EXPIRED|REVOKED` + UX banners + FCM.
- Launch order: Meta+IG (core value) → TikTok (audit-gated) → X (cost-gated). No vendor dependency.

---

# 11. MVP Recommendation

**Minimum viable social publishing:** **Meta (FB Pages) + Instagram (professional, FB-linked) only**, one asset per platform per workspace, explicit picker, draft-time validation, scheduled queue with retry, `PublishLog` + FCM, disconnect/reconnect. This is the only slice that is (a) free, (b) already 70% built, (c) reviewable as one Meta submission, (d) mappable 1:1 to Workspace=Client.

1. **Build now:** scope-family fix + `publish_video`; Meta asset picker; per-workspace uniqueness; RBAC on connect/publish; Page-token `never-expires` handling; IG media-required + container-poll + 50/24h guard; `classifyError` + pause-on-revoke; TikTok `FILE_UPLOAD` path in parallel (code exists) but keep behind "beta/audit pending" flag.
2. **Require before launch:** Meta App Review (Advanced Access) + Business Verification; TikTok `video.upload`+`video.publish` approval; TikTok audit for public visibility; verified domain if using `PULL_FROM_URL`; X app moved to production/pay-per-use with funded credits (even if X stays hidden).
3. **Postpone:** X public launch (gate behind plan/cost confirmation + media-path validation); multi-asset-per-platform-per-workspace; auto-schedule slots; comment/DM management; analytics beyond success-rate; any unified vendor.
4. **Highest risk order:** (1) Meta review rejection/delay (kills SaaS) → submit early with screencasts; (2) X cost surprise ($0.20/link × scheduled volume) → meter + warn + pass-through; (3) TikTok private-only confusion → explicit UX + audit fast-track; (4) global-unique collision causing cross-client publish → schema-scope fix + tests; (5) IG prerequisite failures (personal/unlinked/no-rights) → pre-flight checklist UX.

---

# 12. PRD Problems

PRD line under audit: *"Connect Meta/X/TikTok via OAuth (`ConnectedAccount` stores encrypted tokens, auto-refresh)."* — **too vague to build/launch a multi-client SaaS.** Gaps:

1. No app-credential model (whose `APP_ID`? per-user secrets? — implies wrong architecture).
2. No OAuth flow per platform (redirects, state, PKCE, code exchange, discovery, picker).
3. No scopes/permissions listed; mixes login families; missing `publish_video`, `pages_read_engagement`, TikTok `video.upload` vs `video.publish`, X `offline.access` semantics.
4. No approval/audit gates (Meta Advanced Access/App Review, TikTok approval + public-visibility audit, X production/pay-per-use funding).
5. No account-type constraints (IG professional+Page-linked only; FB task rights; TikTok privacy options; X account-tier limits).
6. No asset model (Page vs IG vs user; multi-asset; picker; `(workspace,platform,accountId)` uniqueness — current global unique is wrong).
7. Token lifetimes wrong ("auto-refresh" for all — Meta Page tokens don't refresh; X/TikTok rotate).
8. No media/validation matrix per platform (IG media-required, TikTok video/photo + verified domain, X media path undefined, link-cost).
9. No scheduling semantics (X has none native; due-window, lock TTL, backoff, DLQ, stuck-row sweeper undefined).
10. No multi-platform fan-out semantics (single `platform` vs `platforms` JSON vs variants; partial-failure handling undefined).
11. No security model (RBAC, workspace isolation test, state/CSRF, rotation atomicity, revocation mapping, audit log).
12. No observability/SLOs per platform (success rate, latency, error classes, re-auth funnel).
13. No cost model (X per-post/link metering vs plan pricing).
14. No disconnect/reconnect/transfer semantics; no webhook/signature requirements.
15. No launch gating (what ships without which approval).

---

# 13. Proposed PRD Requirements

Drop-in replacements (no PRD edit made here):

- **SOC-APP-01:** MarketOS owns exactly one OAuth app per platform; app secrets live server-side only; clients never supply API secrets. (Accept: secrets absent from client bundle + logs.)
- **SOC-OAUTH-02:** Per-platform OAuth: Meta code→long-lived-user→per-page-token + IG resolution; TikTok Login Kit code exchange; X code+PKCE with `offline.access`. Signed `state` binds workspace+platform+nonce+10min expiry; exact redirect match; one-time code. (Accept: replay/CSRF tests pass.)
- **SOC-SCOPE-03:** Request minimum scopes: Meta `pages_show_list,pages_read_engagement,pages_manage_posts,publish_video,instagram_basic,instagram_content_publish` (single login family, validated); TikTok `user.info.basic,video.upload,video.publish`; X `tweet.read,tweet.write,users.read,offline.access`. (Accept: App Review submission matches exactly.)
- **SOC-APPROVAL-04:** Launch-gated on Meta Advanced Access + Business Verification; TikTok scope approval; TikTok public-visibility audit; X app in production with funded credits. Unaudited TikTok surfaces "private-only until audit" banner. (Accept: gate checklist in admin.)
- **SOC-ASSET-05:** Post-OAuth asset picker mandatory; store `(workspaceId,platform,accountId)` unique; Page and linked IG are separate assets; reconnect re-picks. Auto-connect-all forbidden. (Accept: two workspaces can hold distinct Pages of same grant without collision.)
- **SOC-TOKEN-06:** Page tokens treated as non-expiring-by-time (health-probed, not countdown); X/TikTok refresh pre-emptively with atomic rotation persist + per-account lock; any 401/403-class maps to `EXPIRED|REVOKED`, pauses asset queue, triggers FCM + banner. (Accept: rotation-race test, revoke test.)
- **SOC-PUBLISH-07:** Queue: due-window (scheduled ≤ now, ≥ 7d), workspace+account locks, idempotency `(content,variant,asset)`, max 3 tries, 10m exponential backoff + jitter, 429-honoring, per-asset serialization, DLQ + manual retry. `PublishLog` per attempt with error class + platform IDs. (Accept: duplicate-run publishes once; 429 pauses asset.)
- **SOC-VARIANT-08:** Canonical content + per-platform variants with overrides (caption/media/privacy); draft-time `validateMedia` per target; partial multi-platform success allowed with per-platform statuses. (Accept: X-280 vs TikTok-2200 + IG-media-required enforced pre-queue.)
- **SOC-SEC-09:** Connect = Owner/Admin; publish = Owner/Admin/Editor; server-side workspace-equality assertion on every publish; signed audit on connect/disconnect/publish; ciphertext destroy on disconnect + queued-cancel. (Accept: cross-workspace publish test fails closed; pentest of callback RBAC.)
- **SOC-COST-10:** X publishing metered (LIKELY $0.015/post, $0.20 with URL — confirm in portal); link-containing posts show cost warning; plan-level X quota + overage handling defined before X launch. (Accept: cost dashboard + cap enforcement.)
- **SOC-OBS-11:** SLOs: publish success >95→99%, queue p95 <5min, per-platform error-class breakdown, re-auth funnel, webhook verification enforced. (Accept: dashboards + alerts.)

---

# 14. Implementation Roadmap

- **Phase 0 — Correctness (1 wk, no schema change):** fix Meta scope family + add `publish_video`/`pages_read_engagement`; stop auto-connect-all (temp: connect first/default Page + banner) pending picker; document Page-token non-expiry (stop false "expired"); add X cost warning + hide X behind feature flag until funded; add TikTok "private until audit" banner.
- **Phase 1 — Workspace safety (1–2 wks, needs scoped schema change later):** per-workspace uniqueness + conflict UX; explicit `connectedAccountId` per content/variant; RBAC on callbacks (member roles, not just owner); signed state; atomic rotation writes + per-account locks; `classifyError` + pause-on-revoke + health probe.
- **Phase 2 — Approvals (parallel, longest pole):** Meta App Review submission (screencasts per permission) + verification; TikTok scope approval + audit + domain verification; X production app + credits + media-path validation. Do not launch multi-client until Phase 2 Meta passes.
- **Phase 3 — Variants + UX (2 wks):** canonical + variant model; per-platform editor tabs + draft validation (IG media, TikTok privacy/verified-URL, X length/link-cost); asset picker polish; re-auth banners + FCM deep links; stuck-`publishing` sweeper + DLQ UI.
- **Phase 4 — Scale (later):** multi-asset per platform, auto-schedule, analytics, comment management, X GA with metering, vendor re-evaluation only if scale or review forces it.

---

# 15. Final Decision

**Build direct Meta + Instagram now as the shippable SaaS core; add TikTok behind its audit gate; keep X implemented but hidden until pricing/approval is funded and explicit. Do not adopt a unified provider pre-PMF.** The code already chose the right architecture — finish it with the asset picker, scope correction, workspace-scoped uniqueness, RBAC, and platform approvals. Your users never bring secrets; they bring **admin rights + one OAuth click per workspace**, and MarketOS handles tokens, refresh, isolation, retries, and proof (`PublishLog`) from there.

*Confidence: architecture direction CONFIRMED; Meta scope-family correction + X 2026 pricing + TikTok token lifetimes REQUIRE portal/docs re-validation at implementation time — do not hardcode lifetimes, caps, or prices.*
