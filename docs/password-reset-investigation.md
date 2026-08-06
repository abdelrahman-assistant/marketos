# Password Reset – Homepage Redirect Investigation

Date: 2026-08-06
Status: Fixed (code) + one dashboard setting required (see Root Cause & Manual QA)

## Symptom

Clicking the "reset password" email link (now correctly pointing at `https://www.marktos.online/update-password`) does not stay on the reset page — the user ends up on the homepage instead.

## Files inspected

- `src/app/update-password/page.tsx` — the reset page (root-level, `'use client'`). Contains a recovery effect (`getSession()`, optional `exchangeCodeForSession(code)`) and disables the submit button while `recovering`. Contains **no** `redirect`, `router.push`, or `window.location` writes.
- `src/app/layout.tsx` — server layout; only fonts, metadata, ThemeProvider, ToastProvider, ErrorBoundary, PlatformProvider. No auth logic.
- `src/components/ThemeProvider.tsx`, `src/components/PlatformProvider.tsx`, `src/components/ui/Toast.tsx`, `src/components/ui/ErrorBoundary.tsx` — no auth listeners, no redirects.
- `src/lib/actions/auth.ts` — the reset flow actions: `resetPassword` (calls `resetPasswordForEmail(email, { redirectTo: ${getSiteUrl()}/update-password })`) and `updatePassword` (calls `supabase.auth.updateUser({ password })`).
- `src/lib/supabase/client.ts` — `createBrowserClient(url, key)`; default implicit flow, no custom listeners.
- `src/config` (`next.config.ts`) — empty; no rewrites/redirects.
- Middleware/proxy — **none exist** (`src/middleware.ts` / `src/proxy.ts` / root variants absent).
- Deployed route check — `GET /update-password` → `200`, `x-nextjs-prerender: 1`, `x-opennext: 1`, **no `Location` header** (no server-side redirect).
- Grep of all client code for `router.push('/')`, `redirect('/')`, `window.location` writes — no hits inside the reset page or its providers.

## Root cause

Two independent causes, both redirecting to the homepage:

1. **GoTrue `/verify` redirect fallback (primary, on email-link click).** The reset email link is
   `https://<project>.supabase.co/auth/v1/verify?token=...&type=recovery&redirect_to=https://www.marktos.online/update-password`.
   Supabase only honors `redirect_to` when the URL is whitelisted in
   **Authentication → URL Configuration → Redirect URLs**. The current config does not whitelist
   `https://www.marktos.online/update-password` (this was already a pending item on the email-system audit checklist),
   so Supabase falls back to the configured **Site URL** — `https://www.marktos.online` — the homepage.
   This happens *before* the page ever loads, so no application code is involved.

2. **Post-submit `redirect('/')` (second, after a successful password change).** `updatePassword`
   ended with `redirect('/')`, so any user who *did* reach the page and submitted was sent to the
   homepage after the update.

Everything else checked out: `/update-password` is a static, root-level page with **no** auth guard,
no middleware, no server/layout/client redirect on load, and it waits for the recovery session (submit
button stays disabled while recovering). The "immediate" homepage redirect on email-link click could not
be produced by the shipped bundle (verified by code audit + 200/no-Location response).

## Why it redirected to the homepage

- Cause 1: Supabase `redirect_to` not whitelisted → GoTrue `/verify` 302s to Site URL home (`https://www.marktos.online`). The recovery fragment is dropped on a server-rendered marketing page, so the user simply sits on the homepage.
- Cause 2: `redirect('/')` after submit.

## Files modified

- `src/lib/actions/auth.ts` — `updatePassword` now `redirect('/login?reset=success')` (was `redirect('/')`).
- `src/app/(auth)/login/page.tsx` — shows a success banner when `?reset=success` is present.

## Why the fix works

- The app never navigates the user away from `/update-password` before they submit — it legitimately holds the page while it restores the recovery session and leaves navigation only after a successful `updateUser`.
- After the password is changed, the user is sent to an **existing page** (`/login?reset=success`) which confirms the change with a banner, instead of the homepage.
- The remaining (dashboard) fix — whitelisting the reset URL — is what stops Supabase from redirecting the link to the homepage in the first place.

## Manual QA steps

1. Supabase dashboard → Authentication → URL Configuration → **Redirect URLs**:
   - add `https://www.marktos.online/update-password` (or the wildcard `https://www.marktos.online/**`)
   - confirm **Site URL** = `https://www.marktos.online`
2. Go to `/login` → "Forgot password?" → enter the test account email.
3. Open the reset email → the link must contain `redirect_to=https://www.marktos.online/update-password`.
4. Click the link → you must **remain on /update-password** (button shown enabled once the session is recovered).
5. Enter a new password → submit → must redirect to **/login?reset=success**.
6. The login page shows the green "password has been updated" banner; sign in with the new password → go to the dashboard.

## Verification performed

- `npx tsc --noEmit` — clean.
- `npx next build` — compiles; `/update-password` static (`○`), `/login` dynamic (`ƒ`).
- Deployed (worker) — version `39197dc5-...`; `GET /update-password` → 200; `GET /login?reset=success` → 200.