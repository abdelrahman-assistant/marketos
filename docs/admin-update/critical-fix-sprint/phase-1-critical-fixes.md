# Phase 1 — Critical Fixes (P0)

## 1. Settings Page

### Problem
- Platform Name and Support Email hardcoded as `defaultValue`
- No save functionality for General section
- Reset Platform Data button has no onClick, no action

### Changes
- [ ] Load platform name + support email from `system_settings` table
- [ ] Store settings via upsert
- [ ] Add validation
- [ ] Add loading state
- [ ] Add error state
- [ ] Add success toast
- [ ] Reset button: confirmation dialog + server action + audit log

## 2. Workspace Ownership Bug

### Problem
`transferWorkspaceOwnership()` passes the same `user_id` for both `currentOwnerId` and `newOwnerId`.

### Changes
- [ ] Fix Member Detail drawer to collect new owner ID separately
- [ ] Verify ownership transfer works
- [ ] Add audit log

## 3. Publishing History Success Rate

### Problem
Formula uses page-level `published` count with global `total`.

### Changes
- [ ] Calculate success rate from the filtered dataset, not page rows vs global

## 4. Overview Dashboard

### Problem
- `yesterdayTotal = 0` kills all KPI deltas
- `activeSubscriptions: 0` for plan distribution chart
- `plan: '—'` for top workspaces
- Static sparkline arrays
- `count: 0` for support tickets in Action Center

### Changes
- [ ] Replace static sparklines with `null` (hide them)
- [ ] Remove fake deltas (kpiDelta always null)
- [ ] Fix plan distribution to show real subscription counts
- [ ] Fix top workspaces plan names
- [ ] Show `—` when no data instead of `0`
