# Critical Fix Sprint

## Goal
Fix all P0 (critical) and P1 (high) bugs identified in the Admin Dashboard audit. Make the Owner Dashboard production-ready.

## Scope
- Settings page hardcoded values → load from DB
- Workspace ownership transfer bug
- Publishing History success rate calculation
- Overview dashboard fake metrics
- Payments user email resolution
- Audit Logs export filter compliance
- System Health real API checks
- Sprint A: security gates on all admin actions (`requirePlatformAdmin`), dashboard ordering bug, SQL-count-based publishing dashboard, N+1 fixes
- Sprint B: SQL aggregation via RPCs (0031 indexes, 0032 admin AI stats RPCs), subscription stats via GROUP BY
- Sprint D: failure audit logging on all critical mutations, secrets audit (see `phase-3-logging-secrets.md`)

## Files Modified
- src/app/owner/settings/page.tsx
- src/app/owner/settings/OwnerSettingsClient.tsx
- src/lib/actions/admin-settings.ts (new)
- src/lib/actions/admin-members.ts
- src/lib/actions/admin-subscriptions.ts
- src/lib/actions/admin-publishing.ts
- src/lib/actions/admin-audit.ts
- src/lib/actions/admin.ts
- src/lib/actions/system-health.ts
- src/lib/actions/admin-feature-flags.ts
- src/lib/actions/admin-ai-usage.ts
- src/lib/actions/admin-plans.ts
- src/lib/actions/admin-workspaces.ts
- src/lib/services/AuditService.ts
- src/app/owner/page.tsx
- src/app/owner/publishing/history/page.tsx
- src/app/owner/publishing/page.tsx
- supabase/migrations/0031_performance_indexes.sql (new)
- supabase/migrations/0032_admin_ai_usage_aggregation.sql (new)

## Risks
- Settings page mutations could corrupt paymob config if validation is wrong
- Ownership transfer could lock out workspace owners if logic is wrong
- System health API calls could timeout or leak credentials
- Migrations 0031/0032 not yet applied to a database — apply via `supabase db push` and verify RPCs return the expected shapes (verified against migration source, not a live DB)

## Rollback Plan
1. Revert all file changes via git: `git checkout -- <files>`
2. If DB migration included, run down migration
