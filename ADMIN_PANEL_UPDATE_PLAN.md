# Admin Panel Update Plan — Fit to Actual Business Logic

> Generated from code read (2026-09-16). Source files cited inline. Goal: make `/admin/*` reflect and control the real Prisma + billing + workspace logic instead of placeholders.

## 1. Current admin surface (what exists)

| Route | File | State |
|---|---|---|
| `/admin` (Users + stats) | `src/app/(admin)/admin/page.tsx`, `src/app/(admin)/admin/AdminPageClient.tsx` | Working: stats, search, plan filter, user drawer (profile, subs history, workspaces, notes, activity), edit name/email/plan, delete, CSV export |
| `/admin/analytics` | `src/app/(admin)/admin/analytics/page.tsx` | Working: DAU/WAU/MAU (from `lastLoginAt`), 30d new-users + revenue series, plan distribution, conversion/churn, top users by workspace count |
| `/admin/workspaces` | `src/app/(admin)/admin/workspaces/page.tsx` | Placeholder "Coming soon" |
| `/admin/revenue` | `src/app/(admin)/admin/revenue/page.tsx` | Placeholder "Coming soon" |
| `/admin/settings` | `src/app/(admin)/admin/settings/page.tsx` | Placeholder "Coming soon" |
| `/admin/audit` | `src/app/(admin)/admin/audit/page.tsx` | Placeholder "Coming soon" |
| Layout + guard | `src/app/(admin)/admin/layout.tsx`, `src/components/admin/AdminSidebar.tsx` | `requireUser()` + `isAdminUser()` check, redirect to `/workspace` if not admin |
| APIs | `src/app/(admin)/admin/api/route.ts`, `.../api/[userId]/route.ts`, `.../api/[userId]/workspaces/route.ts`, `.../api/export/route.ts` | Users list, update user+plan, delete user, per-user workspaces, CSV export |
| Logic | `src/lib/actions/admin.ts` | `getAdminStats`, `getAdminUsers`, `getUserDetails`, `getAllPlans`, `updateUserPlan`, `updateUserInfo`, `deleteUser`, `getAdminAnalytics`, notes + audit |

## 2. Business-logic source of truth (must match)

### 2.1 Plans — THREE conflicting catalogs (critical)

1. `prisma/seed.ts:40-80` seeds: `free` (0 EGP, 1 ws, 30 posts/mo, 50 AI/day, 500MB), `pro` (350 EGP, 5 ws, 500 posts, 1000 AI/day, 10GB, trial 14d), `team` (900 EGP, 25 ws, 5000 posts, 5000 AI/day, 50GB, trial 14d).
2. `src/lib/payments/paymob.ts:38-41` hardcodes `PAYMOB_PLANS = { starter: 30000, pro: 60000 }` cents (= 300 / 600 EGP). Names `starter/pro` do not exist in seed.
3. `src/app/api/payments/create/route.ts:16` only accepts `['starter','pro']` → buying `team` or seed-`pro` is impossible; buying `starter` fails `planRow` lookup if DB only has seed plans.
4. `src/app/MarketingPage.tsx:349-391` shows: Free (3 ws) + Pro (150 EGP/mo or 1200 EGP/yr, 10 ws). Matches neither seed nor Paymob.
5. `src/lib/actions/billing.ts:129-144` self-heal fallback free plan: 1 ws, 30 posts, **5 AI/day**, 100MB — fourth variant.

**Decision required:** pick ONE catalog (recommend seed `free/pro/team` + add monthly/annual price columns), then update Paymob map, payments API allowlist, marketing page, and billing fallback together.

### 2.2 Subscriptions are dual-scoped (user AND workspace)

- Schema `prisma/schema.prisma` (`Subscription`): `userId` required, `workspaceId` optional, `status`, `planId`, `expiresAt`, `trialEndsAt`, `gracePeriodEndsAt`, `paymentProvider/Id`, `amountEgp`.
- User-level flow: `billing.ts:getCurrentPlanInfo()` (finds latest `active` sub by `userId`), `checkWorkspaceCreationLimit()`, `checkAiGenerationLimit()`, `cancel/reactivateSubscription()`.
- Workspace-level flow: `subscriptions.ts:getWorkspacePlanInfo()` (prefers `workspaceId` sub in `active/trial`, falls back to user sub, else auto-creates `free` gated by `subscription.auto_create_free` setting).
- Cron `src/app/api/cron/check-expired/route.ts`: expires `active` past `expiresAt` → `expired`; downgrades past-grace `canceled/expired` → `expired` + `free` plan.
- Admin today (`admin.ts:updateUserPlan`, `getCurrentPlansByUser`, `getAdminUsers`) only reads/writes **user-level `active`** subs. Workspace-level subs are invisible in admin. Any workspace-scoped paid customer looks `free` in admin.

### 2.3 Workspace lifecycle (admin has no controls)

- `Workspace`: `suspendedAt` (= paused), `archivedAt`, `deletedAt` (soft delete). Helpers in `src/lib/actions/workspace.ts:264-294`: `changeWorkspaceStatus`, `archiveWorkspace` (soft), `updateWorkspaceSettings`.
- Admin `deleteUser()` (`admin.ts:555-593`) **hard-deletes** owned workspaces (`deleteMany`) — inconsistent with soft-delete everywhere else, destroys audit trail.
- No admin UI to suspend/unsuspend, archive/restore, transfer ownership, or view members/content counts per workspace.

### 2.4 Payments (Paymob)

- Create: `api/payments/create` → creates/updates a `pending` sub with `paymentProvider=paymob`.
- Webhook: `api/payments/webhook` verifies HMAC, on `transaction.approved` sets sub `active` + 30d expiry + creates `Payment(status=completed)`; on failure sets `expired` + `payment_failed` event.
- `Payment` statuses: `pending/completed/failed/refunded` (`src/types/index.ts:172`). Admin `getAdminStats` sums only `completed` — correct, but Revenue page doesn't exist to show pending/failed/refunded, MRR, or per-plan breakdown. No refund action exists.

### 2.5 System settings keys in use (none editable in admin)

| Key | Used in | Meaning |
|---|---|---|
| `site_name` | seed | display name |
| `signups_enabled` | seed (never enforced in `auth.ts:createUser`) | needs enforcement or removal |
| `maintenance_mode` | seed (never enforced in middleware/guards) | needs enforcement or removal |
| `subscription.auto_create_free` | `subscriptions.ts:68` | auto-create free workspace sub |
| `billing.grace_period_days` | `subscriptions.ts:183` | cancel grace window |
| `paymob.api_key/hmac_secret/integration_id/iframe_id` | `paymob.ts:14-29` | fallback to DB if env missing |

### 2.6 Identity / roles

- `isAdminUser()` duplicated in `src/lib/auth.ts:226` and `src/lib/actions/admin.ts:781` (profile OR user flag). Keep one canonical import.
- `User`: `emailVerified`, `isAdmin`, `displayName`, `avatarUrl`. `Profile` mirrors `displayName/avatarUrl/isAdmin`.
- Admin can edit name/email/plan but cannot: verify email, reset password, toggle `isAdmin`, suspend login (no `status` column — admin `status: active/inactive/suspended` is **derived**, not stored: `admin.ts:241` = has-active-sub ? active : inactive; `suspended` never occurs).
- Signup (`auth.ts:createUser`) does not check `signups_enabled`.

### 2.7 Orphaned / admin-invisible models

- `Lead` (`billing.ts:createLead`, `subscriptions.ts:createLead`) — no admin list.
- `Referral` (`referrals.ts`) — `getReferrals()` returns `[]` stub; schema is user-scoped codes, UI legend missing.
- `AiUsageLog` (`ai-usage.ts:logAiUsage`) — written on AI gen, never shown in admin.
- `PublishLog`, `ConnectedAccount` — per-workspace health, not surfaced.
- `SubscriptionEvent` — written on plan change/cancel/expire/payment, only partially shown (per-user drawer history).

## 3. Gaps ranked (fix order)

1. **P0 — Unify plan catalog** (§2.1). Nothing else is trustworthy until prices/limits/names match across seed, Paymob, payments API, billing fallback, marketing.
2. **P0 — Admin must show both subscription scopes.** User drawer + users table under-report paid workspace-subs.
3. **P0 — `updateUserPlan` rewrites history** (`admin.ts:352-356` updates existing row's `planId` in place). Should close old sub + create new sub + event, set `amountEgp/expiresAt`, handle `workspaceId` param.
4. **P1 — Implement Workspaces page** (search, owner, status, members/content counts, suspend/archive/restore/transfer, link to owner drawer).
5. **P1 — Implement Revenue page** (MRR, completed/pending/failed/refunded tables, per-plan revenue, subscription lifecycle filters trial/active/canceled/expired/pending).
6. **P1 — Implement Settings page** (plan editor for all `Plan` fields + `isActive/sortOrder`; system settings editor for §2.5 keys; Paymob config viewer).
7. **P1 — Implement Audit page** (global `AdminAuditLog` + `SubscriptionEvent` feed, filters by action/admin/target, CSV export; log `deleteUser`, suspend, refund).
8. **P2 — Fix `getAdminUsers` scalability**: in-memory load-all + JS filter (`admin.ts:148-177`, also duplicated in `export/route.ts:29-40`). Move to Prisma `where` + `skip/take` + `count`.
9. **P2 — User status model**: either add real `User.status`/`suspendedAt` or remove fake `suspended` badge; add admin actions actually supported (verify email, reset password, toggle admin).
10. **P2 — `deleteUser` safety**: switch to soft-delete workspaces, clean `MediaFile/PasswordResetToken/EmailVerificationToken/UserProfile`, write audit entry, block self-delete (API already blocks self email change; extend to delete + demote).
11. **P2 — Analytics honesty**: `active_*` counts use `lastLoginAt` which is only set on password login (check `auth.ts` callers); OAuth/session-refresh activity invisible. Add `plan_distribution` zero-fill for plans with 0 users; add trial vs active split.

## 4. Proposed admin IA (no new deps)

```
/admin                    Users (keep, fix scopes + statuses + pagination)
/admin/workspaces         NEW — full table + actions
/admin/revenue            NEW — MRR + payments + subscriptions
/admin/settings           NEW — Plans tab + System tab + Paymob tab (read-only secrets)
/admin/audit              NEW — audit + subscription events
/admin/analytics          keep + trial split + AI-usage chart (optional)
```

Sidebar already links all six (`AdminSidebar.tsx:18-25`) — no nav change needed.

## 5. Per-page spec

### 5.1 `/admin` (Users) — fixes, not redesign
- Columns: add `Status` from real enum (`trial/active/past-due/canceled/expired/pending/free`) + `Scope` badge (`user`/`workspace:n`) + `Expires`.
- Filters: plan (existing) + status multi-select + `trial only` + `expired ≤30d`. Server-side via query params; reuse for export CSV (export must apply same filters + include new columns).
- Drawer additions: workspace-scoped subs list (with workspace name link), `Extend 30d`, `Grant trial (plan+days)`, `Cancel (with grace)`, `Verify email`, `Reset password (send link)`, `Toggle admin` (with self-guard + audit). Keep notes + activity; add subscription events into activity feed.
- Delete: confirm dialog must list owned workspaces count + choose soft-delete (default) vs hard-delete (danger, requires reason). Audit `user_deleted` with metadata.

### 5.2 `/admin/workspaces` (new)
- Data: `id, name, owner (email), members count, content count, status (active/paused/archived/deleted), plan (resolved via getWorkspacePlanInfo logic), created/updated`. Server component with pagination + search (name + owner email) + status filter.
- Row actions: `View` (drawer: settings, members, recent content, connected accounts, publish failures), `Suspend/Unsuspend`, `Archive/Restore`, `Transfer ownership` (email input + audit), `Force delete` (reason required).
- Backend: add `getAdminWorkspaces(page,search,status)` + `adminSuspendWorkspace/adminArchiveWorkspace/adminTransferWorkspace` in `admin.ts`, each writing `AdminAuditLog`. Reuse `requireWorkspaceAccess`-independent admin path (admin bypass with audit).

### 5.3 `/admin/revenue` (new)
- KPI cards: MRR (sum active non-free `amountEgp` or plan price prorated; define formula in code comment), `Collected (completed)`, `Pending`, `Failed`, `Refunded`, `Active paid subs`, `Trials`.
- Tables: `Payments` (user, plan, provider, orderId, amount, status, created/completed, link sub) with status filter + `Mark refunded` action (updates payment + audit + optional sub cancel); `Subscriptions` (user/workspace, plan, status, started/expires, amount) with lifecycle actions (cancel/expire/extend).
- Webhook health: show recent `payment_failed` events count + last webhook error (from `SubscriptionEvent.metadata`).

### 5.4 `/admin/settings` (new)
- **Plans tab:** table of all `Plan` rows (including inactive) with inline edit: `name, priceEgp (+ annual price if added), workspaceLimit, postsPerMonth, aiGenerationsPerDay, storageMb, hasPublishing, trialDays, isActive, sortOrder, features JSON`. `Create plan` + `Deactivate` (never hard-delete if subs reference it). Warn when name not in Paymob map / payments allowlist.
- **System tab:** key/value editor for §2.5 keys with type-aware inputs (bool for signups/maintenance, int for grace days, text for site name). Enforce `signups_enabled` in `createUser` + `maintenance_mode` in `guards.ts:requireUser` as part of this task.
- **Paymob tab:** show which of the 4 keys resolve from env vs DB (mask secrets, e.g. `****1234`), `Test auth` button (calls `getAuthToken`), display `PAYMOB_PLANS` map vs `plans` table diff.

### 5.5 `/admin/audit` (new)
- Unified feed: `AdminAuditLog` (admin actions) + `SubscriptionEvent` (billing lifecycle). Filters: action type, admin, target user, date range. CSV export. Ensure every new admin mutation in §5.1–5.4 calls `logAudit` (export it from `admin.ts`).

### 5.6 `/admin/analytics` (keep + small fixes)
- Split `plan_distribution` into active vs trial; zero-fill missing plans so `team` doesn't vanish.
- Add `AI generations (30d)` series from `AiUsageLog` (group by day) — cheap, high value for limit tuning.
- Footnote data source (`lastLoginAt`-based activity) to avoid misreading OAuth users as inactive.

## 6. Backend/API changes (all in existing files)

| File | Change |
|---|---|
| `src/lib/actions/admin.ts` | Export `logAudit`; add `getAdminWorkspaces`, `adminSetWorkspaceStatus`, `adminTransferWorkspace`, `adminExtendSubscription`, `adminGrantTrial`, `adminCancelSubscription`, `adminRefundPayment`, `upsertPlan`, `setSystemSetting`, `getSystemSettings`, `getAdminPayments`, `getAdminSubscriptions`, `getGlobalAuditLog`; fix `updateUserPlan` to close+create (not in-place `planId` update); replace in-memory user filtering with Prisma pagination; include workspace-scoped subs in `getCurrentPlansByUser`/`getAdminUsers`/export |
| `src/app/(admin)/admin/api/*` | Add `GET /admin/api/workspaces`, `GET /admin/api/payments`, `GET /admin/api/subscriptions`, `GET /admin/api/audit`, `PUT /admin/api/plans/[id]`, `PUT /admin/api/settings`; keep auth pattern (`getCurrentUser` + `isAdminUser` → 401/403) |
| `src/lib/payments/paymob.ts` | Derive `PAYMOB_PLANS` from `plans` table (or env map), remove hardcoded `starter/pro`; keep cents conversion explicit |
| `src/app/api/payments/create/route.ts` | Validate `planName` against DB active plans instead of hardcoded list |
| `src/lib/actions/billing.ts` | Align fallback free-plan constants with seed; document which wins (DB > fallback) |
| `src/app/MarketingPage.tsx` | Prices/limits/features must render from `getPlans()` (server fetch) or be manually synced with seed in same PR — no third copy |
| `src/lib/auth.ts` + `guards.ts` | Enforce `signups_enabled` + `maintenance_mode` (or delete those settings keys if intentionally unused) |
| `prisma/seed.ts` | After catalog decision, update seed + add missing `systemSetting` rows (`subscription.auto_create_free`, `billing.grace_period_days`, paymob placeholders) with `upsert` instead of count-guard so existing DBs heal |

## 7. Schema notes (no migration needed for MVP of this plan)

- No new tables required. All UI maps to existing models. Optional follow-ups: `Plan.annualPriceEgp`, `User.suspendedAt`, `Payment.refundedAt`.
- If annual pricing is adopted (marketing shows 1200 EGP/yr), prefer adding `annual_price_egp` column over overloading `priceEgp`.

## 8. Security / audit rules for every admin mutation

- Server-side `isAdminUser` check (never trust client); self-delete/self-demote/self-email-change blocked with 400 + audit attempt.
- `reason` required for plan change, suspend, delete, refund (already enforced for plan change in `AdminPageClient.tsx:205` — extend to others).
- All mutations write `AdminAuditLog` with `adminId, action, targetType, targetUserId/targetId, reason, metadata{from,to}`.
- Secrets (Paymob) never returned full to client; mask in API.

## 9. Acceptance criteria

- [ ] Marketing, seed, Paymob map, payments allowlist, billing fallback show identical plan names/prices/limits (single test asserts equality).
- [ ] Admin users table + export include workspace-scoped paid subs; a user with only a workspace `pro` sub no longer shows `free`.
- [ ] `updateUserPlan` creates new sub + closes old + writes `plan_changed` event (verified in drawer history), instead of mutating `planId`.
- [ ] Workspaces/Revenue/Settings/Audit pages functional (no "Coming soon"), each mutation audited.
- [ ] `getAdminUsers` uses DB pagination (`skip/take` + `count`) — 10k-user smoke test without OOM.
- [ ] `npm run build` + `tsc --noEmit` pass; admin routes return 403 for non-admin, 401 logged-out (manual curl check).

## 10. Suggested execution phases

1. **Phase A (data truth):** catalog decision → seed + Paymob + payments API + billing fallback + marketing sync.
2. **Phase B (users correctness):** fix `updateUserPlan`, add workspace-scope to admin reads, DB pagination, real statuses.
3. **Phase C (new pages):** Workspaces → Revenue → Settings → Audit (each: action + API + page + audit log).
4. **Phase D (hardening):** delete safety, self-guards, settings enforcement, analytics fixes, tests.
