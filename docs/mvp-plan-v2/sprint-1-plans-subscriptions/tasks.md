# Sprint 2 — Implementation Tasks

## Phase A: Plans Server Actions (Day 1)

- [ ] Create `src/lib/actions/admin-plans.ts` with:
  - `getPlansList(params)` — paginated, searchable, sortable, filter by status
  - `getPlanDetail(id)` — plan + features + subscriber count
  - `createPlan(data)` — with feature entries in plan_features
  - `updatePlan(id, data)` — name, price, trial_days, sort_order, is_active
  - `updatePlanFeature(planId, featureKey, featureValue)` — upsert
  - `archivePlan(id)` — soft delete
  - `restorePlan(id)` — recover from soft delete
  - `getPlansForFilter()` — simple name list for select dropdowns
- [ ] All actions use `requirePlatformAdmin()` from `admin-workspaces.ts`
- [ ] All actions revalidate `/owner/plans`

## Phase B: Subscriptions Server Actions (Day 1)

- [ ] Create `src/lib/actions/admin-subscriptions.ts` with:
  - `getSubscriptionsList(params)` — paginated, search by email/plan, filter by plan/status, sortable
  - `getSubscriptionDetail(id)` — subscription + plan + user info + event history
  - `adminChangePlan(subscriptionId, newPlanId, reason?)` — update + audit event
  - `adminCancelSubscription(subscriptionId, reason?)` — set canceled + audit event
  - `adminReactivateSubscription(subscriptionId)` — restore to active + audit event
- [ ] All actions use `requirePlatformAdmin()`
- [ ] All actions revalidate `/owner/subscriptions`

## Phase C: Plans Page UI (Day 2)

- [ ] Create `src/app/owner/plans/page.tsx`:
  - Stats cards: Total, Active, Archived, Subscribers
  - Search input with debounce
  - Status filter dropdown (All / Active / Archived)
  - Sortable table: Name, Price, Trial, Subscribers, Order
  - Actions menu per row: View, Edit, Archive/Restore
  - Pagination
- [ ] Create plan drawer: name, price, trial days, sort order, active toggle
- [ ] Edit plan drawer: pre-populated with plan data
- [ ] Detail drawer: plan info, features list with values
- [ ] Confirm dialog for archive/restore
- [ ] All states: loading (skeleton), empty (helpful message), error (retry)

## Phase D: Subscriptions Page UI (Day 2-3)

- [ ] Create `src/app/owner/subscriptions/page.tsx`:
  - Stats cards: Total, Active, Trial, Canceled
  - Search input (by email)
  - Plan filter dropdown
  - Status filter dropdown (All / Active / Trial / Canceled / Expired)
  - Sortable table: Customer, Plan, Status, Amount, Started, Expires
  - Actions menu per row: View, Change plan, Cancel/Reactivate
  - Pagination
- [ ] Detail drawer: subscription info, user info, plan info, event history timeline
- [ ] Change plan drawer: select new plan from active plans list
- [ ] Confirm dialogs for cancel/reactivate
- [ ] All states: loading (skeleton), empty (helpful message), error (retry)

## Phase E: Sidebar + Navigation (Day 3)

- [ ] Add Plans and Subscriptions back to OwnerSidebar nav items
  - Plans: icon CreditCard, href /owner/plans
  - Subscriptions: icon Receipt, href /owner/subscriptions
- [ ] Verify both pages render in the owner layout
- [ ] Verify active state highlighting works

## Phase F: Initial Data + Verification (Day 3)

- [ ] Seed a few sample subscriptions for testing (or use existing)
- [ ] Walk through: create plan → edit plan → archive → restore
- [ ] Walk through: view subscriptions → filter → search → view detail → change plan → cancel → reactivate
- [ ] Run `tsc --noEmit` and fix any errors
- [ ] Manual QA pass (see qa.md)
