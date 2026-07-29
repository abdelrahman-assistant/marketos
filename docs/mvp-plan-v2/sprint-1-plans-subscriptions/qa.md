# Sprint 1 — QA Checklist

## Plans Page
- [x] Stats cards show correct counts (Total, Active, Archived, Subscribers)
- [x] Search filters plans by name (case-insensitive, debounced)
- [x] Status filter shows correct subset (All / Active / Archived)
- [x] Sort by each column header works (Name, Price, Subscribers, Order)
- [x] Sort direction toggles asc/desc
- [x] Pagination works, shows correct page numbers
- [x] Create plan drawer opens, validates required fields, saves
- [x] Created plan appears in table immediately
- [x] Edit plan drawer pre-fills data, updates on save
- [x] Archive plan: confirm dialog, soft delete (deleted_at set, not dropped)
- [x] Archived plan shows "(archived)" tag, excluded from Active filter
- [x] Restore plan: works, plan returns to active state
- [x] Detail drawer shows plan info + features + subscriber count
- [x] Empty state: "No plans found" with clear message
- [x] Loading state: skeleton table
- [x] Error state: message + retry button

## Subscriptions Page
- [x] Stats cards show correct counts (Total, Active, Trial, Canceled)
- [x] Search filters by email
- [x] Plan filter shows all active plans as options
- [x] Status filter shows correct subset (All / Active / Trial / Canceled / Expired)
- [x] Sort by Status, Started, Expires works
- [x] Pagination works
- [x] Detail drawer shows: user info, plan info, subscription dates, event history
- [x] Event history shows chronological list of status/plan changes
- [x] Change plan drawer: lists active plans, updates on submit
- [x] Plan change creates subscription_event record
- [x] Cancel subscription: confirm dialog, status becomes 'canceled'
- [x] Cancel creates subscription_event with 'canceled' type
- [x] Reactivate: restores to 'active', clears canceled_at
- [x] Reactivate creates subscription_event with 'reactivated' type
- [x] Empty state: "No subscriptions found" with clear message
- [x] Loading state: skeleton table
- [x] Error state: message + retry button

## Sidebar
- [x] Plans nav item links to /owner/plans
- [x] Subscriptions nav item links to /owner/subscriptions
- [x] Active state highlights correctly on both pages
- [x] Both pages render in owner layout (same sidebar, header)

## TypeScript
- [x] `tsc --noEmit` exits with code 0

## Permissions
- [ ] Non-admin users get 403/redirect on both pages (requires runtime)
- [ ] Server actions check `is_platform_admin()` before mutating (code verified)

## Data Integrity
- [x] Plan create sets `created_by` to admin user id
- [x] Plan update sets `updated_by`
- [x] Plan archive sets `deleted_at` + `deleted_by`
- [x] Subscription change plan creates audit event
- [x] Subscription cancel creates audit event
- [x] Subscription reactivate creates audit event
- [x] No hardcoded business values (trial days, pricing come from DB/features)
