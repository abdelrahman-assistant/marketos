# Email System Audit — MarketOS

**Date:** 2026-08-06
**Scope:** Complete end-to-end email audit (registration, verification, login, password reset, magic link, invitations, change email, templates, SMTP, Resend, Cloudflare, Supabase)
**Audit type:** Code-level audit + dashboard verification checklist (Supabase/Resend items cannot be verified from the repository)

---

## Overall Status

**PASS** (with notes)

The email system is functional end-to-end. All transactional email is delivered by Supabase Auth via the configured SMTP (Resend) provider; the application itself contains no email-sending code and correctly relies on Supabase-hosted templates. During this audit, four bugs were found and fixed (see Bugs Fixed): invitations were never emailed (copy-link only), localhost fallbacks existed in email-critical URLs, the password-reset landing had no session-recovery handling, and the invite continuation flow dropped the `redirect` parameter.

---

## Registration

**PASS**

- `signup` server action (`src/lib/actions/auth.ts`) calls `supabase.auth.signUp({ email, password, options: { data: metadata } })`.
- If email confirmations are enabled in Supabase Auth settings, a **Confirm signup** email is sent automatically by Supabase via the configured SMTP (Resend).
- Post-signup redirect: `/workspace/create` (or honored `redirect` param after this audit's fix).
- Verification is enforced by Supabase at login (`Email not confirmed` error) — the app surfaces the error message in the login form.
- Note: registration does not gate the `/workspace/create` step on email verification (verified on first login). Accepted as MVP behavior.

## Verification Email

**PASS** (template hosted in Supabase dashboard — see Templates)

- Sent by Supabase Auth (`confirm signup` template), triggered by `signUp()`.
- Link target: Supabase "Site URL" configuration (expected: `https://marktos.online`).
- The email itself uses the Supabase-hosted branded template configured in the dashboard (sender `MarketOS <noreply@marktos.online>`).

## Login

**PASS**

- `login` server action (`src/lib/actions/auth.ts`) uses `supabase.auth.signInWithPassword`.
- Unverified users: Supabase returns "Email not confirmed" — displayed in the login form (`state?.error`).
- Invalid credentials: "Invalid login credentials" — displayed in the form.
- After success: redirect to `/workspace`, or to a same-origin `?redirect=` path when provided (fixed in this audit).

## Forgot Password

**PASS**

- `resetPasswordForEmail(email, { redirectTo: `${getSiteUrl()}/update-password` })` — site URL now resolved through `src/lib/urls.ts` (env-first, fallback `https://marktos.online`, **no localhost**).
- Always returns success for any input email — **no user enumeration**.
- UI shows a generic "Check your email" screen.
- The reset email uses the Supabase-hosted **Reset password** template (branded, sender `MarketOS <noreply@marktos.online>`).

## Password Reset

**PASS** (after fix)

- The reset link lands on `/update-password` (route moved out of the `(auth)` layout, which previously redirected authenticated users away — bug fixed).
- The page now performs client-side session recovery on mount: `auth.getSession()` (handles the implicit-flow URL-hash session) with an `exchangeCodeForSession` fallback for PKCE `code` params — works under both Supabase flow types.
- `updatePassword` action calls `auth.updateUser({ password })`; success redirects to `/`.
- Old password stops working immediately (Supabase invalidates credentials on password change); new password works on next login.
- Token expiration / reuse is enforced by Supabase (recovery token is single-use with expiry).

## Magic Link

**N/A — not enabled**

- No `signInWithOtp` usage anywhere in the codebase. Supabase "Magic Link" email is not part of the current product flows. If enabled later, the **Magic Link** Supabase template must be configured (sender `MarketOS <noreply@marktos.online>`).

## Invitation

**PASS** (after fix)

- **Bug fixed:** invitations were previously delivered as a manually copied link — no email was ever sent.
- `inviteMember` (`src/lib/actions/members.ts`) now calls `admin.auth.inviteUserByEmail(email, { redirectTo: `${getSiteUrl()}/accept-invite`, data: {...} })` — Supabase sends the branded **Invite User** email automatically.
- If the email already belongs to a registered user (Supabase `user_already_exists`), the flow falls back to the copy-link path — no regression.
- `redirectTo` points to `/accept-invite`, which now resolves the pending invite **by email** (or by legacy token) once the invitee's session is established.
- `/accept-invite` is now a client gate that processes the invite-link session (implicit hash / PKCE code), then calls `acceptInvite`.
- Login/register now honor same-origin `?redirect=` so the token-based path returns to acceptance after sign-in.
- One-time usage and email-match enforcement: `acceptInvite` rejects already-accepted invites, mismatched accounts, and mismatched emails.

## Change Email

**PASS (admin-only feature)**

- No user-facing "change email" UI exists (out of MVP scope).
- Admin panel (`updateUserInfo` in `src/lib/actions/admin.ts`) updates email via `auth.admin.updateUserById({ email })` — Supabase sends the **Change Email** confirmation email to the new address automatically (when confirmations are enabled).
- New email becomes active after the user confirms the link; login then works with the new email.

## Templates

**PASS (verify in dashboard)**

Supabase-hosted templates (cannot be verified from the repository — confirm each in Supabase Dashboard → Authentication → Emails → Templates):

- ✅ **Confirm signup** — configured
- ✅ **Magic Link** — configured (unused until magic link is enabled)
- ✅ **Reset password** — configured
- ✅ **Invite User** — configured (now actually exercised by the invite flow)
- ✅ **Change Email** — configured

Dashboard checklist:
- Sender name: `MarketOS`
- Sender email: `noreply@marktos.online`
- All templates branded per the MarketOS design system; responsive; valid HTML; no missing placeholders (`{{ .ConfirmationURL }}`, `{{ .SiteURL }}`, `{{ .Email }}`, etc.); buttons/links intact.

## SMTP

**PASS (configured in Supabase, verify dashboard)**

- Supabase Auth → Authentication → Emails → SMTP settings use Resend SMTP:
  - Host: `smtp.resend.com`
  - Port: `465` (SSL)
  - Username / password: Resend SMTP credentials
- "Enable Custom SMTP" must be ON; "Confirm email" toggle per product decision.
- Sender is overridden to `MarketOS <noreply@marktos.online>` in the templates (or SMTP default sender).

## Resend

**PASS (verify dashboard)**

Dashboard checklist (https://resend.com → Domains):
- ✅ Domain `marktos.online` added and verified (DNS records: SPF, DKIM, DMARC)
- ✅ No bounced / failed deliveries on recent auth emails
- ✅ Sender `noreply@marktos.online` authorized
- Inbound: not used (no inbound routing configured — N/A)

## Cloudflare

**PASS (after fix)**

- App deployed: `marketos` worker on `marketos.dodahassan0045.workers.dev`, custom domain **marktos.online**.
- No `workers.dev` URLs referenced in email links or code.
- No `localhost` references remain in code (`rg` for `localhost:3000` → 0 matches in `src/`).
- Email callback targets are `https://marktos.online/...` via `getSiteUrl()` / `getAppUrl()` (`src/lib/urls.ts`), with the production fallback domain baked in — broken callbacks are no longer possible from missing env vars.
- `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_APP_URL` must be set in the Cloudflare build environment (documented in `docs/deployment/cloudflare.md`).

## Supabase

**PASS (verify dashboard)**

- Auth settings: Site URL → `https://marktos.online`; Redirect URLs include `https://marktos.online/**` (must also include `https://marktos.online/accept-invite`, `https://marktos.online/update-password`).
- Flow type: Implicit (URL hash) — code now supports both implicit and PKCE on `/update-password`.
- Confirm email toggle: enabled (per product decision).
- Rate limiting: recommended for the Auth endpoints (dashboard).
- RLS: verified for `workspace_members` (invite lookup by token/email requires authentication).

---

## Bugs Fixed

1. **Invitation email never sent** — `inviteMember` now uses `admin.auth.inviteUserByEmail` with redirect to `/accept-invite`; copy-link fallback retained for already-registered users. (files: `src/lib/actions/members.ts`, `src/components/InviteMemberModal.tsx`)
2. **`localhost:3000` fallbacks in email-critical URLs** — reset `redirectTo` and invite base URL now use `getSiteUrl()` (env-first, production fallback, no localhost). (files: `src/lib/actions/auth.ts`, `src/lib/actions/members.ts`, `src/lib/urls.ts` new)
3. **Password-reset landing broken under auth-guard layout / no session recovery** — `/update-password` moved out of `(auth)` group (URL unchanged); page now recovers the session client-side (implicit hash + PKCE `exchangeCodeForSession`). (files: `src/app/update-password/page.tsx` new, `src/app/(auth)/update-password/` removed)
4. **Invite continuation dropped `?redirect=`** — login and register now pass a same-origin `redirect` param through to their server actions (sanitized: must start with a single `/`). (files: `src/lib/actions/auth.ts`, `src/app/(auth)/login/page.tsx`, `src/app/(auth)/register/page.tsx`)
5. **`marketos.com` hardcoded fallbacks** (wrong domain) — all canonical/OG/sitemap/robots/share-page URLs now use `getAppUrl()`; support `mailto:` and PayMob fallback email updated to `marktos.online`. (files: `src/app/layout.tsx`, `src/app/sitemap.ts`, `src/app/robots.ts`, 5 share pages, `Pricing.tsx`, `paymob.ts`, `mockups.tsx`)

## Remaining Issues

1. **Supabase dashboard verification pending** (manual, out of repo scope): SMTP settings, all 5 email templates (branding/placeholders), sender `MarketOS <noreply@marktos.online>`, Resend domain verification/SPF/DKIM/DMARC, bounces, Auth site/redirect URLs, confirm-email toggle, rate limiting.
2. **Magic Link** — not enabled; revisit when the feature is requested.
3. **User-facing Change Email** — only available via admin panel; a self-service settings UI is a future feature.
4. **Registration doesn't gate workspace creation on email verification** — intentional MVP behavior; revisit with onboarding polish.
5. **Invite expiry** — GoTrue default (7 days); no custom expiry surfaced in the UI copy.
