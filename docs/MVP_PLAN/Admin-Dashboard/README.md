# Admin Dashboard — Platform Owner Control Center

---

## Goal

A fully separate admin area for the MarketOS platform owner (`owner@marketos.com`) to manage the entire SaaS — users, workspaces, plans, subscriptions, payments, AI usage, system health, and more.

This is **not** a workspace dashboard. It is the control center for the platform itself.

## Dependencies

Phase 08 (Monetization — plans, subscriptions, leads), Phase 10 (Payments — Paymob payment_id, amount_egp), Phase 16 (Team Features — workspace_members RLS).

## Architecture

### Route Group

A top-level `src/app/owner/` directory with its own layout — **outside** the `(dashboard)` route group. This ensures:
- No DashboardShell or workspace sidebar
- No workspace ownership checks
- Completely separate navigation
- URL prefix: `/owner/*`

### Auth

All pages check `user.email === 'owner@marketos.com'` (hardcoded platform owner). Non-owner users are redirected to `/`.

Currently there is no role-based admin system — just the hardcoded email check. This can be upgraded later.

### Design

Follows the existing MarketOS design system:
- CSS variables (`var(--color-*)`) from `globals.css`
- Tailwind CSS v4 (`@theme inline {}`)
- `lucide-react` icons
- Existing `Card`, `Button`, `Skeleton`, `EmptyState` components
- Light/dark theme via `next-themes`

All pages use **placeholder data** — no business logic, no Supabase queries (except the auth check in layout).

---

## Pages

| # | Page | Route | Description |
|---|------|-------|-------------|
| 1 | **Overview** | `/owner` | Summary cards: users, workspaces, subscriptions, MRR, AI usage today |
| 2 | **Platform Analytics** | `/owner/analytics` | Platform-wide charts and trends |
| 3 | **Users** | `/owner/users` | All registered users with status, plan, workspace |
| 4 | **Workspaces** | `/owner/workspaces` | All workspaces with owner, member count, created date |
| 5 | **Plans** | `/owner/plans` | Plan tiers, pricing, feature matrix |
| 6 | **Subscriptions** | `/owner/subscriptions` | All subscriptions with status, plan, amount, dates (migrate from old `/owner/billing`) |
| 7 | **Payments** | `/owner/payments` | Payment transaction history |
| 8 | **Support** | `/owner/support` | Support ticket inbox (placeholder) |
| 9 | **AI Usage** | `/owner/ai-usage` | Daily/weekly AI generation stats across all workspaces |
| 10 | **System Health** | `/owner/system-health` | Service status indicators: API, database, auth, queues |
| 11 | **Audit Logs** | `/owner/audit-logs` | Recent platform actions log |
| 12 | **Feature Flags** | `/owner/feature-flags` | Toggle switches for platform features |
| 13 | **Settings** | `/owner/settings` | Platform owner profile, notification prefs |

---

## Files to Create / Modify

### New Files

| File | Purpose |
|------|---------|
| `src/components/OwnerShell.tsx` | Server layout — checks auth, wraps with sidebar + content area |
| `src/components/OwnerSidebar.tsx` | Client component — 13 nav items, theme toggle, sign out |
| `src/app/owner/layout.tsx` | Imports OwnerShell |
| `src/app/owner/page.tsx` | Overview — stat cards grid |
| `src/app/owner/analytics/page.tsx` | Platform Analytics — chart placeholders |
| `src/app/owner/users/page.tsx` | Users — table placeholder |
| `src/app/owner/workspaces/page.tsx` | Workspaces — table placeholder |
| `src/app/owner/plans/page.tsx` | Plans — card grid placeholder |
| `src/app/owner/subscriptions/page.tsx` | Subscriptions — table placeholder |
| `src/app/owner/payments/page.tsx` | Payments — table placeholder |
| `src/app/owner/support/page.tsx` | Support — inbox placeholder |
| `src/app/owner/ai-usage/page.tsx` | AI Usage — stat cards + chart placeholder |
| `src/app/owner/system-health/page.tsx` | System Health — status card grid |
| `src/app/owner/audit-logs/page.tsx` | Audit Logs — table placeholder |
| `src/app/owner/feature-flags/page.tsx` | Feature Flags — toggle list placeholder |
| `src/app/owner/settings/page.tsx` | Settings — form placeholder |

### Deleted Files

| File | Reason |
|------|--------|
| `src/app/(dashboard)/owner/billing/page.tsx` | Conflicts with new `/owner/` routes; content moved to Subscriptions page |

### Modified Files

None. The new route group is completely independent.

---

## Acceptance Criteria

- [ ] Logging in as `owner@marketos.com` and navigating to `/owner` shows the Owner Overview
- [ ] Owner Sidebar shows all 13 nav items with active state
- [ ] Each page renders with proper layout, title, and empty/placeholder state
- [ ] Non-owner users redirected from `/owner/*` to `/`
- [ ] Theme toggle works in Owner Sidebar
- [ ] Sign out works from Owner Sidebar
- [ ] Mobile sidebar works (hamburger, overlay, slide-in)
- [ ] Design matches existing MarketOS design system (colors, spacing, typography)
- [ ] Zero TypeScript errors
- [ ] Zero ESLint errors
