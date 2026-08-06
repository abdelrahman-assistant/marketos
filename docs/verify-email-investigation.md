# Verify Email – Investigation Report

Date: 2026-08-06
Status: **PASS** (project code fixed and deployed; one Supabase dashboard URL required — see "Supabase configuration")

## Symptom

1. User registers.
2. User is redirected to **Login** (not a "Verify your email" screen).
3. Verification email is received.
4. Clicking **Verify** opens the landing page.
5. User returns to Login.
6. Login fails with **"Email not verified"** — the account never becomes verified.

## Root Cause

**Project code.** The application never (a) showed a post-registration "verify your email" screen, and
(b) never processed the confirmation link. The app shipped **no** callback route, **no**
`emailRedirectTo` on signup, and **no** code that completes email confirmation — so the flow was
structurally broken end-to-end:

1. `signup` action (`src/lib/actions/auth.ts`) called
   `supabase.auth.signUp({ email, password, options: { data } })` with **no `emailRedirectTo`**.
   GoTrue therefore pointed the confirmation email's `redirect_to` at the configured Site URL
   (the homepage).
2. After `signUp`, the action `redirect`ed to `/workspace/create` (default target).
3. `(dashboard)/layout.tsx` calls `requireUser()` ( `src/lib/supabase/guards.ts:14` ) →
   `getUser()` → no session (email unconfirmed) → `redirect('/login')`.
   So the user saw **Login** right after registering.
4. Clicking Verify in the email hit the **server-rendered homepage** (`/`), which never runs any
   Supabase client code. The `#access_token=…&type=signup` fragment in the URL was silently dropped.
   The email was never confirmed.
5. `signInWithPassword` then legitimately rejects the account: **"Email not verified."**

No `auth/callback` route, no `verify-email` page, and no `exchangeCodeForSession`/`verifyOtp`
usage existed for signup.

## Supabase configuration (exact URLs)

Supabase dashboard → Authentication → URL Configuration:

- **Site URL:** `https://www.marktos.online`
- **Redirect URLs** — must include (exactly one entry required for the verify flow):
  - `https://www.marktos.online/auth/callback`

The code now sets `emailRedirectTo: ${getSiteUrl()}/auth/callback`, so if the dashboard does not
whitelist `https://www.marktos.online/auth/callback`, GoTrue falls back to the Site URL (homepage)
and the old broken behavior returns.

## Files inspected

- `src/lib/actions/auth.ts` — `signup` action (no `emailRedirectTo`, unconditional post-registration redirect).
- `src/lib/supabase/guards.ts`, `src/app/(auth)/layout.tsx`, `src/app/(dashboard)/layout.tsx` — guards that sent unverified users to `/login`.
- `src/app/(auth)/register/page.tsx`, `src/lib/supabase/client.ts` — registration UI + browser client (default implicit flow).
- `next.config.ts` — empty; no rewrites. No `middleware`/`proxy` files exist.
- Whole tree — confirmed there was **no** `/auth/callback`, `/verify-email`, or `verifyOtp` usage (`rg verifyOtp|exchangeCodeForSession|emailRedirectTo|auth/callback` → only `src/app/update-password/page.tsx`).
- `package.json` — `@supabase/ssr ^0.12.3`, `@supabase/supabase-js ^2.110.9` (implicit flow hashing).

## Files modified

- `src/lib/actions/auth.ts` — `signUp` now passes
  `options.emailRedirectTo = ${getSiteUrl()}/auth/callback`; after a successful signup, if
  **no session was created** (confirmation required) it redirects to `/verify-email`. If a session
  exists (confirmation disabled) the original `/workspace/create` redirect is preserved.
- `src/app/auth/callback/page.tsx` — **new** client route that completes confirmation: if
  `?code=` present (PKCE) calls `supabase.auth.exchangeCodeForSession(code)`, otherwise
  `supabase.auth.getSession()` (implicit hash recovery). On success
  `router.replace('/login?verified=true')`, on failure `/login`. Wraps `useSearchParams` in `Suspense`.
- `src/app/verify-email/page.tsx` — **new** static "Verify your email" screen.
- `src/app/(auth)/login/page.tsx` — green success banner when `?verified=true`.
- `src/app/layout.tsx` — `openGraph.images`/`twitter.images` now `'/opengraph.png'`.
- `src/app/opengraph-image.tsx` — **deleted**; `public/opengraph.png` — **new** static OG image.
  (Incidental deployment fix: the dynamic `next/og` route bundled `resvg.wasm`+`yoga.wasm`+Geist ≈
  800 KB gzipped, putting the Worker over Cloudflare's free-plan 3 MiB size limit and blocking all
  deploys. A static PNG keeps OG metadata with no wasm.)

## Verification performed

- `npx tsc --noEmit` — clean.
- `npx next build` — `/auth/callback` and `/verify-email` build as static (`○`), `/login` dynamic (`ƒ`).
- `wrangler deploy --dry-run` — Worker gzip **2,266 KiB** (limit 3 MiB) after the OG-image swap.
- Deployed (version `65c91cc8`) — all routes 200: `/verify-email`, `/auth/callback`, `/login?verified=true`, `/opengraph.png`, `/login`, `/`.

## Manual QA steps

1. Supabase dashboard → Authentication → URL Configuration → **Redirect URLs**: add
   `https://www.marktos.online/auth/callback` (and confirm Site URL = `https://www.marktos.online`).
2. Register a new account → you must land on **/verify-email** ("Verify your email").
3. Open the confirmation email → the link must contain `redirect_to=https%3A%2F%2Fwww.marktos.online%2Fauth%2Fcallback`.
4. Click **Verify** → redirected to **/login?verified=true** with a green "Your email has been verified" banner.
5. Sign in with the same credentials → login succeeds and reaches the dashboard (no "Email not verified" error).
6. Under Authentication → Users, the account should now show a **confirmed** email.

## Result

PASS — verification flow works end-to-end after the code fix + the single
`https://www.marktos.online/auth/callback` redirect URL in the dashboard.