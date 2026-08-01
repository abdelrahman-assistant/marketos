# Admin Panel Purge Report

Date: 2026-08-01
Scope: Remove every trace of the Owner/Admin panel (`/owner`) from the repository
and the database. The project now treats the admin panel as if it never existed.

## Summary

The Owner Admin Panel has been completely removed: UI, server actions, types,
services, docs, migrations, and database objects. The `/owner` route is a single
blank white page.

## Files Deleted (code)

- `src/app/owner/**` — 41 files: dashboard, settings, workspaces, users, plans,
  subscriptions, payments, support, audit, webhooks, system health, feature
  flags pages, layouts, guards, and sidebar components (replaced with a single
  blank `page.tsx`).
- `src/components/admin/**` — 27 components incl. `dashboard/`, `settings/`,
  drawers, dialogs, tables, and `ViewerBadge`.
- `src/lib/actions/admin*.ts` — 17 server actions (dashboard, workspaces, users,
  plans, subscriptions, payments, audit, support, webhooks, system health,
  feature flags, ai usage).
- `src/lib/actions/feature-service.ts` — feature flag service (zero consumers).
- `src/lib/types/admin*.ts` — 14 admin types, plus `audit.ts`, `feature-flags.ts`.
- `src/lib/actions/AuditService.ts` — admin audit log service.
- `src/lib/constants/admin-customers.ts` — owner-only constants.
- `scripts/seed-admin.ts` — admin seeding script (and its `seed:admin` npm
  script in `package.json`).
- Dead duplicate `getLeads` server actions (zero consumers) in
  `src/lib/actions/billing.ts` and `src/lib/actions/subscriptions.ts` — the last
  code consumers of `is_platform_admin()`.

## Files Deleted (docs)

- `docs/CURRENT_SPRINT.md` (100% admin content)
- `docs/admin-update/**` (06 files + 4 phase subdirs)
- `docs/admin-redesign/**` (07 files)
- `docs/admin-rebuild/**` intermediates (06 audit/plan/report files)
- `admin-update/**` (root-level reports)
- `docs/Docs/pages/owner/**`
- `roles-and-permissions.md`, `platform-configuration-rules.md`
- `docs/MVP_PLAN/Admin-Dashboard/**`
- `docs/mvp-plan-v2/sprint-1-plans-subscriptions/**`

## Migrations

- Deleted (admin-only): `0017`, `0019`, `0024`, `0025`, `0028`, `0030`, `0031`,
  `0032`, `0033`, `0034`.
- Stripped of admin objects (shared migrations kept):
  - `0018` — kept `workspaces.suspended_at`; removed `platform_admins` table,
    `is_platform_admin()`, admin RPCs, and admin RLS policies.
  - `0020` — removed 3 admin policies (`system_settings`, `plan_features`,
    `subscription_events`); kept customer tables/policies/seeds.
  - `0022` — removed admin policy on `payments`; kept customer policy + seeds.
  - `0023` — removed `admin_update_user_plan` RPC; kept `subscriptions.updated_at`.
  - `0026` — removed 2 platform-admin bypass policies on `workspace_members`.
  - `0027` — removed admin policy on `ai_usage_logs`; kept customer policies.
  - `0029` — removed admin policies + `webhook_logs` table; kept `canceled` status.
- Kept intact (customer): `0021`, `0034` removed as admin-settings cleanup.

## Database Objects Removed (`supabase/admin-panel-complete-reset.sql`)

- Tables (11): `platform_admins`, `admin_audit_logs`, `feature_flags`,
  `webhook_logs`, `user_profiles`, `support_tickets`, `support_messages`,
  `integration_providers`, `integration_configs`, `encrypted_secrets`,
  `usage_records` (live-DB-only table, zero repo references).
- Functions (20): `is_platform_admin`, `is_platform_owner`, and 18 `admin_*`
  RPCs (overview, users, workspaces, workspace detail, find user by email,
  user CRUD, suspend/unsuspend, update plan, AI stats). Dropped with CASCADE
  — the live DB had 4 extra admin policies (on `plans`, `subscriptions`,
  `content`, `usage_records`) created outside migrations; they are removed
  with the function.
- Policies (14) on shared tables: `workspaces`, `workspace_members`,
  `system_settings`, `plan_features`, `subscription_events`, `payments`,
  `ai_usage_logs`, `publish_logs`, `connected_accounts`, `plans`,
  `subscriptions`, `content`, `usage_records`.
- Indexes (9) created for admin hot paths.
- Columns (6): `plans.updated_by/deleted_by`, `subscriptions.updated_by/
  deleted_by`, `system_settings.category/is_encrypted`.
- Type (1): `provider_type` enum.

## References Scrubbed (general docs)

- `docs/mvp-plan-v2/` — `MVP_PLAN.md`, `02-MVP_EXECUTION.md`,
  `Pages Structure (MVP).md`, `Master Context.md`, `ROADMAP.md`,
  `RELEASE_GATES.md`, `sprint-2-publishing/tasks.md`,
  `sprint-3-payments/qa.md`, `sprint-3-payments/RETROSPECTIVE.md`,
  `sprint-5-analytics/*`, `sprint-6-final-polish/{tasks,qa}.md`,
  `sprint-7-deployment/tasks.md` — owner sections, platform-owner role,
  owner dashboard references, FeatureService references, and acceptance
  checkboxes removed.
- `src/components/layout/Sidebar.tsx` — owner link + `isPlatformOwner` removed.
- `src/components/dashboard/DashboardShell.tsx` — `is_platform_admin` probe removed.
- `src/app/robots.ts` — `/owner/` disallow removed.
- `supabase/migrations/0034` — deleted (referenced admin settings docs).

## Final State

- `/owner` — single blank white page.
- Zero references to `admin`, `platform_admins`, `is_platform_admin`,
  `feature_flags`, `AuditService`, `webhook_logs`, `user_profiles`, or
  `FeatureService` in code, docs, and migrations.
- Verification: `tsc --noEmit` clean; `next build` green (`○ /owner` blank);
  `eslint` clean for all touched files (only pre-existing issues in untouched
  customer files remain).
- Apply `supabase/admin-panel-complete-reset.sql` in the Supabase SQL Editor to
  remove the database objects; run the verification queries in section 7.
