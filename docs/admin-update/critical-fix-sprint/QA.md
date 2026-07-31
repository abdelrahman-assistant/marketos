# QA — Critical Fix Sprint

## Manual Tests

### Settings Page
- [ ] Platform Name loads from DB, falls back to env var, never hardcoded
- [ ] Support Email loads from DB, falls back to env var, never hardcoded
- [ ] Save Platform Name works, shows success toast
- [ ] Save Support Email works, shows success toast
- [ ] Validation rejects empty values
- [ ] Reset Platform Data shows confirmation dialog
- [ ] Reset Platform Data executes server action
- [ ] Reset Platform Data creates audit log entry
- [ ] Error state renders when DB is unavailable
- [ ] Loading state renders during save

### Workspace Ownership
- [ ] Transfer dialog shows separate new owner selector
- [ ] Transfer works correctly (new owner becomes owner)
- [ ] Old owner becomes member
- [ ] Audit log entry created
- [ ] Error handled if new owner not a member

### Publishing History
- [ ] Success rate = published / (published + failed) * 100
- [ ] Rate recalculates when filters change
- [ ] Rate is accurate across pagination

### Overview Dashboard
- [ ] No static sparkline SVGs visible
- [ ] KPI cards show `—` when no data
- [ ] Plan Distribution shows real subscription counts
- [ ] Top Workspaces show real plan names
- [ ] Action Center shows real support ticket count

### Payments
- [ ] User email displayed instead of payment ID
- [ ] Workspace/plan info shown

### Audit Logs Export
- [ ] Export with search filter returns matching rows
- [ ] Export with date filters returns time-bounded rows
- [ ] Export with action filter returns matching rows
- [ ] Export with all filters combined works correctly

### System Health
- [ ] DB check reports latency
- [ ] Auth check reports last checked
- [ ] Cloudinary check makes real API call
- [ ] Meta check makes real API call
- [ ] Paymob check makes real API call
- [ ] Resend check makes real API call
- [ ] Failing service reports correctly as down

## Regression Tests
- [ ] All existing owner pages still render
- [ ] TypeScript compiles with zero errors
- [ ] Build succeeds
