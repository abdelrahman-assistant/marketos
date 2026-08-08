# Fix Meta "Invalid Scopes" error — (v3, final — user-approved)

## Verification (2026-08-07)
1. Meta official "Business Login for Instagram" doc (updated Mar 13, 2026): current scope values are
   `instagram_business_basic`, `instagram_business_content_publish`, ... (replacing `business_basic` etc., deprecated 2025-01-27).
2. Live evidence from our own app: the error `Invalid Scopes: instagram_basic, instagram_content_publish` proves these
   names are rejected by App 1476910251152517 — no intermediate test cycle needed.
3. Postiz issue #1578 (June 2026): identical error; accepted fix = `instagram_basic` → `instagram_business_basic`.
4. `pages_manage_posts`: valid scope; rejected only because the "Manage everything on your Page" use case isn't
   enabled in the dashboard (Meta forum + Postiz #1216).
5. `publish_video`: unused by our publish code (FB path = text/photos) and unavailable in this app's use-case config → drop.

## Scope change (single step)
```
before: pages_show_list,pages_manage_posts,publish_video,instagram_basic,instagram_content_publish
after:  pages_show_list,pages_manage_posts,instagram_business_basic,instagram_business_content_publish
```

## Execution order (user-mandated: NO deploy until Dashboard is confirmed)

### Step 1 — Code (execute)
- `src/lib/meta/oauth.ts`: replace scope string (above). Nothing else in code.

### Step 2 — Pin META_API_VERSION=v26.0 (execute)
- `.env.local`: uncomment/set `META_API_VERSION=v26.0`
- `.dev.vars`: add `META_API_VERSION=v26.0`
- `printf 'v26.0' | wrangler secret put META_API_VERSION`

### Step 3 — HOLD for user: Dashboard confirmation (user, cannot be automated)
App Dashboard (App ID 1476910251152517):
- [ ] Use Cases → **Manage everything on your Page** → Customize → `pages_show_list` + `pages_manage_posts` = **Ready for testing**
- [ ] Add **Instagram API with Facebook Login** use case → `instagram_business_basic` + `instagram_business_content_publish` = **Ready for testing**
- [ ] Valid OAuth Redirect URIs: `https://www.marktos.online/api/auth/meta/callback` AND `http://localhost:3000/api/auth/meta/callback`
- [ ] App Domains: `marktos.online`
- [ ] Privacy / Terms / Data Deletion (already live)

User replies "dashboard done" → proceed.

### Step 4 — Deploy + verify (execute after Step 3 confirmation)
- `npx tsc --noEmit`, eslint on changed files
- `npm run deploy`
- curl `https://www.marktos.online/api/auth/meta?workspace_id=<uuid>&platform=facebook` → expect 307 to
  `https://www.facebook.com/v26.0/dialog/oauth?client_id=1476910251152517&...&scope=pages_show_list,pages_manage_posts,instagram_business_basic,instagram_business_content_publish&response_type=code`
- User tests Facebook Login from Settings → Publishing; report any new OAuth/Token/Page-selection error.

### Step 5 — Docs (execute after deploy verified)
- Update scope lists in `docs/app-review/META-PRE-FLIGHT-AUDIT.md` + `META-APP-REVIEW.md` (remove `publish_video`,
  swap to `instagram_business_*`).

## Constraints
- No business logic / schema / scheduling / publishing changes. Secrets server-side only. No debug logs shipped
  (curl prints the dialog URL — replaces any `console.log(authUrl)` idea).
- Future consideration (out of scope): Meta now recommends "Instagram API with Instagram Login" for new apps; ours
  stays on the Facebook Login path per task constraints.
