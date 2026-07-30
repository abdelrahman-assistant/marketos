# MarketOS — Admin Dashboard Control Center Roadmap

## Current State Analysis

### ✅ Fully Implemented

| Area | Location | Status |
|------|----------|--------|
| Users Management | `/owner/users` | Full CRUD + suspend/unsuspend + plan change |
| Workspaces Management | `/owner/workspaces` | Full CRUD + suspend/archive/restore |
| Plans Management | `/owner/plans` | Full CRUD + archive/restore + feature management |
| Subscriptions Management | `/owner/subscriptions` | Full CRUD + change plan/cancel/reactivate |
| Payments | `/owner/payments` | Read-only with filtering |
| Analytics | `/owner/analytics` | Read-only with deterministic metrics |
| System Health | `/owner/system-health` | Read-only with real checks |
| Settings | `/owner/settings` | Partial (Paymob config via system_settings) |
| Overview Dashboard | `/owner` | Read-only stats |

### 🟡 Partially Implemented

| Area | What Exists | What's Missing |
|------|-------------|----------------|
| Feature Flags | UI with local state toggles | Database persistence, server-side enforcement |
| AI Usage | Page shell, placeholder UI | Real tracking table, usage logging, charts |
| Audit Logs | Page shell, placeholder UI | Table, RPC functions, logging service |
| Support | Page shell with sample data | Database tables, CRUD, conversation threads |

### ❌ Not Yet Implemented

| Area | Required For | Why Critical |
|------|--------------|-------------|
| Content Admin | Content moderation | Cannot manage user posts, enforce policies |
| Workspace Members Admin | Team management | Cannot reassign ownership, manage roles |
| Publishing Admin | Publishing control | Cannot retry failed posts, monitor queue |
| Audit Logging Service | Accountability | No tracking of admin actions |
| Support Ticket System | Customer support | No way to track/resolve user issues |
| AI Usage Tracking | Monetization | Cannot enforce limits, track usage |
| Feature Flags Persistence | Configuration | Flags reset on page refresh |

## Admin Update Plan

| # | Phase | Duration | Business Value |
|---|-------|----------|----------------|
| 1 | Audit Logs + Content Admin | 5 days | Accountability + Content Moderation |
| 2 | Workspace Members + Support | 5 days | Team Management + Customer Support |
| 3 | AI Usage + Feature Flags | 3 days | Usage Tracking + Configuration |
| 4 | Publishing Administration | 5 days | Publishing Control + Monitoring |
| 5 | Admin Polish | 3 days | Production Quality |

**Total estimated:** ~21 development days

### Dependency Graph

```
Subscription Foundation (done)
  │
  ├── Sprint 1 (Plans/Subscriptions UI) — done
  │
  └── Admin Update Phases:
        │
        ├── Phase 1 (Audit + Content) — requires no dependencies
        │     │
        │     ├── Audit Logs: tracks all admin actions
        │     │
        │     └── Content Admin: moderate user content
        │
        ├── Phase 2 (Members + Support) — requires Phase 1 audit
        │     │
        │     ├── Workspace Members: manage teams
        │     │
        │     └── Support: ticket system
        │
        ├── Phase 3 (AI + Flags) — independent
        │     │
        │     ├── AI Usage: real tracking
        │     │
        │     └── Feature Flags: database persistence
        │
        ├── Phase 4 (Publishing) — requires Phase 1 audit
        │     │
        │     └── Publishing Admin: queue, retry, monitor
        │
        └── Phase 5 (Polish) — all features must exist first
```

### Go/No-Go Decision Points

| After Phase | Question | Action if No-Go |
|------------|----------|-----------------|
| 1 | Can admins track all actions and moderate content? | Fix before adding more admin features |
| 2 | Can admins manage teams and support users? | Core admin workflow broken — stop and fix |
| 3 | Is AI usage tracked and flags persisted? | Configuration and limits broken — stop and fix |
| 4 | Can admins control publishing queue? | Core value broken — stop and fix |
| 5 | Is every admin page production-ready? | Do NOT consider admin complete until this passes |

## Hardening Policy

Product Hardening is NOT a separate phase. Every phase includes hardening for its own features:

- **Load states**: skeletons for every data fetch
- **Empty states**: helpful message + next action for every list/table
- **Error states**: human-readable message + retry for every failure
- **Mobile**: all layouts reflow on 375px width
- **Keyboard**: Tab, Enter, Escape navigation
- **Performance**: LCP < 2s, no layout shift
- **Console**: zero errors
- **Audit**: every mutation logs to admin_audit_logs
- **Permissions**: every action checks `is_platform_admin()`

Phase 5 (Admin Polish) catches anything missed across all phases.

## Engineering Standards

All phases must respect:
- [Database Entity Standard](../../Docs/15-database-entity-standard.md)
- [CRUD Implementation Standard](../../Docs/14-crud-implementation-standard.md)
- [Platform Configuration Rules](../../Docs/platform-configuration-rules.md)
- [MarketOS Development Rules](../../Docs/MarketOS%20Development%20Rules.md)
- [MarketOS UI/UX Rules](../../Docs/MarketOS%20UI%20UX%20Rules.md)

## Design Principles

1. **No new database tables unless justified** — prefer adding columns to existing tables
2. **Server Actions over RPCs** — business logic lives in TypeScript, not SQL
3. **Workspace is the billing unit** — subscriptions belong to workspaces
4. **Configuration-driven** — business rules come from `system_settings`, not code
5. **Every phase must be demo-able** — no partial features
6. **Hardening is part of every phase** — never add unhardened code
7. **Audit everything** — every admin mutation logs to admin_audit_logs
8. **Reuse existing patterns** — follow established admin UI/UX conventions

## Existing Assets to Reuse

### Server Actions Pattern
- `admin-workspaces.ts`: `requirePlatformAdmin()`, `getClient()`, revalidation
- `admin-plans.ts`: CRUD with archive/restore pattern
- `admin-subscriptions.ts`: List with search/filter/sort/pagination
- `admin-users.ts`: User management with suspend/unsuspend

### UI Components Pattern
- `OwnerPageHeader`: Consistent page headers
- `Card`: Standard card styling
- `Drawer`: Slide-over panels for detail/edit
- `ConfirmDialog`: Confirmation for destructive actions
- `Skeleton` / `SkeletonCard`: Loading states
- `EmptyState`: Empty list/table states
- Table patterns: sortable headers, pagination, filters

### Database Pattern
- Soft delete: `deleted_at` column + `is('deleted_at', null)` queries
- Audit columns: `created_by`, `updated_by`, `created_at`, `updated_at`
- RLS: Platform admin check via `is_platform_admin()` RPC
- Status enums: consistent status values with CHECK constraints

### RPC Functions Pattern
- `is_platform_admin()`: Verifies admin status
- `admin_get_*()`: List functions with search/filter/sort/pagination
- `admin_*()`: Mutation functions with audit event creation
