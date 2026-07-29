# Sprint 1: Plans & Subscription Management (Owner)

**Duration:** 3 days
**Pillar:** Monetize

## Sprint Goal

Give the platform owner full control over subscription plans and customer subscriptions via the admin panel.

## Why This Sprint Now

The subscription foundation (database, server actions, FeatureService) is already complete. Before we can sell plans (Sprint 3), the owner needs to:
1. Create and configure plans with features and limits
2. View and manage customer subscriptions
3. Change plans, cancel, reactivate subscriptions

## Scope

- Plans page (`/owner/plans`): CRUD with create/edit drawers, archive/restore, feature management
- Subscriptions page (`/owner/subscriptions`): list with search/filter/sort, detail drawer with event history, change plan, cancel, reactivate
- Sidebar: re-add Plans and Subscriptions nav items
- **Hardening included**: all states (loading, empty, error), mobile, keyboard

## Dependencies

- Subscription Foundation (0020 migration) — already deployed
- `subscriptions.ts` server actions — already exist

## Expected Result

The owner can:
- See all plans with subscriber counts
- Create/edit plans with features (trial days, pricing, feature limits)
- Archive/restore plans
- View all subscriptions with search, filter by plan/status
- View subscription details with event history
- Change a customer's plan, cancel, or reactivate

## Definition of Done

- [x] Plans page renders with live data
- [x] Subscriptions page renders with live data
- [x] Create/edit plan with features works end-to-end
- [x] Archive/restore plan works
- [x] Change plan, cancel, reactivate subscription works
- [x] All states: loading (skeleton), empty (helpful message), error (retry)
- [x] Mobile responsive (375px)
- [x] Keyboard navigation (Tab, Enter, Escape)
- [ ] Zero console errors (requires runtime verification)
- [x] TypeScript compiles clean (`tsc --noEmit` exits 0)

## Risks

- None significant — both pages were previously built; this is a focused rebuild
