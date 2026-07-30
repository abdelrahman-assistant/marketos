# Phase 3 — QA Checklist

## AI Usage Page

### Functional Tests
- [ ] Page loads without errors
- [ ] Page header renders correctly ("AI Usage")
- [ ] All stats cards render with values

### Stats Cards
- [ ] Total Generations shows correct count
- [ ] Today's Generations shows correct count
- [ ] This Month's Generations shows correct count
- [ ] Active AI Users shows correct count
- [ ] Avg Generations per User calculates correctly
- [ ] Avg Generations per Workspace calculates correctly
- [ ] Most Used Model shows correct model with count
- [ ] Plan Limit Compliance shows correct percentage

### Charts
- [ ] Daily Usage chart renders without errors
- [ ] Daily chart shows last 30 days
- [ ] Daily chart updates when date range changes
- [ ] Weekly Usage chart renders without errors
- [ ] Weekly chart shows last 12 weeks
- [ ] Monthly Usage chart renders without errors
- [ ] Monthly chart shows last 12 months
- [ ] Charts are responsive (resize with container)
- [ ] Charts show loading state
- [ ] Charts show empty state when no data

### Top Consumers
- [ ] Top Users table shows correct data
- [ ] Top Users: rank, email, generations, percentage all correct
- [ ] Top Workspaces table shows correct data
- [ ] Top Workspaces: rank, name, generations, percentage all correct
- [ ] Percentages sum to ~100%

### Usage Logs
- [ ] Search input debounces correctly
- [ ] Search filters by user email
- [ ] Search is case-insensitive
- [ ] Search clears when input is empty
- [ ] Workspace filter dropdown shows all workspaces
- [ ] Workspace filter correctly filters logs
- [ ] Model filter dropdown shows all models
- [ ] Model filter correctly filters logs
- [ ] Date range filter works correctly
- [ ] Multiple filters combine correctly (AND logic)
- [ ] Clearing all filters shows all logs

### Table
- [ ] All columns render: User, Workspace, Model, Generations, Date
- [ ] User shows email
- [ ] Workspace shows name
- [ ] Model shows model name
- [ ] Generations shows count
- [ ] Date shows formatted timestamp
- [ ] Sort by User works
- [ ] Sort by Workspace works
- [ ] Sort by Model works
- [ ] Sort by Generations works
- [ ] Sort by Date works
- [ ] Sort direction toggles on second click

### Pagination
- [ ] Pagination shows correct page numbers
- [ ] Pagination shows total count
- [ ] Clicking next/previous changes page
- [ ] Direct page input works
- [ ] Page size can be changed
- [ ] Pagination resets to page 1 when filters change

### States
- [ ] Loading: skeleton stats + skeleton charts + skeleton table
- [ ] Empty: "No AI usage data yet" with helpful message
- [ ] Error: error message + retry button
- [ ] Error: retry button reloads data

---

## Feature Flags Page

### Functional Tests
- [ ] Page loads without errors
- [ ] Page header renders correctly ("Feature Flags")
- [ ] Flags are fetched from database (not local state)
- [ ] All existing flags from Phase 0 are present

### Flag Cards
- [ ] Each flag renders as a card
- [ ] Flag card shows: label, description, toggle
- [ ] Toggle position matches value (on/off)
- [ ] Toggle is clickable
- [ ] Toggle shows loading state during update

### Toggle Functionality
- [ ] Clicking toggle changes value
- [ ] Change persists across page refresh
- [ ] Change is reflected in database
- [ ] Change creates audit log entry
- [ ] Multiple toggles can be changed rapidly
- [ ] Toggle shows error if update fails

### Add New Flag
- [ ] "Add New Flag" button is visible
- [ ] Clicking opens drawer
- [ ] Drawer has fields: Key, Description, Value
- [ ] Key field is required
- [ ] Key field validates uniqueness
- [ ] Description field is optional
- [ ] Value field is toggle (default off)
- [ ] Save button creates new flag
- [ ] Save shows loading state
- [ ] Save shows success toast
- [ ] Save closes drawer
- [ ] New flag appears in list
- [ ] Cancel button closes drawer without saving

### Edit Flag
- [ ] "Edit" button is visible on each flag
- [ ] Clicking opens drawer
- [ ] Drawer shows: Key (read-only), Description (editable), Value (toggle)
- [ ] Description field pre-filled
- [ ] Value toggle matches current value
- [ ] Save button updates flag
- [ ] Save shows loading state
- [ ] Save shows success toast
- [ ] Save closes drawer
- [ ] Changes reflected in list
- [ ] Cancel button closes drawer without saving

### Delete Flag
- [ ] Delete button is visible on each flag
- [ ] Clicking opens confirm dialog
- [ ] Dialog shows flag key
- [ ] Dialog shows warning
- [ ] Dialog requires "I understand" checkbox
- [ ] Confirm button deletes flag
- [ ] Confirm shows loading state
- [ ] Confirm shows success toast
- [ ] Flag removed from list
- [ ] Cancel button closes dialog without deleting

### States
- [ ] Loading: skeleton flag cards
- [ ] Empty: "No feature flags found" with "Add your first flag" CTA
- [ ] Error: error message + retry button

---

## AI Usage Logging Integration

### Generation Functions
- [ ] Caption generation logs to ai_usage_logs
- [ ] Hashtag generation logs to ai_usage_logs
- [ ] Hook generation logs to ai_usage_logs
- [ ] Improve writing logs to ai_usage_logs
- [ ] Each log has correct user_id
- [ ] Each log has correct workspace_id
- [ ] Each log has generations = 1
- [ ] Each log has correct model name
- [ ] Logging fails gracefully (doesn't break AI)

### Data Integrity
- [ ] Logs are created for successful generations only
- [ ] Logs include timestamp
- [ ] Logs are immutable (no update/delete)

---

## Feature Flag Service Integration

### FeatureService
- [ ] FeatureService reads from feature_flags table
- [ ] FeatureService caches flag values
- [ ] Cache invalidates on flag update
- [ ] Fallback to database on cache miss
- [ ] All feature checks use FeatureService

### Existing Features
- [ ] AI content feature respects ai_content flag
- [ ] Team collaboration respects team_collab flag
- [ ] Analytics respects analytics flag
- [ ] Publishing respects publishing flag
- [ ] Monetization respects monetization flag
- [ ] Media library respects media_library flag
- [ ] Referrals respects referrals flag
- [ ] Dark mode respects dark_mode flag

---

## Permission Tests

- [ ] Non-admin user redirected from /owner/ai-usage
- [ ] Non-admin user redirected from /owner/feature-flags
- [ ] Non-admin user gets 403 on AI usage API endpoints
- [ ] Non-admin user gets 403 on feature flags admin API endpoints
- [ ] Admin user can access both pages
- [ ] Admin user can perform all actions

---

## Security Tests

- [ ] No SQL injection possible in search/filter inputs
- [ ] No XSS possible in flag descriptions
- [ ] Feature flags cannot have duplicate keys
- [ ] AI usage logs cannot be modified or deleted

---

## RLS Tests

- [ ] ai_usage_logs: platform admins can read all
- [ ] ai_usage_logs: users can read their own usage
- [ ] ai_usage_logs: no one can write except via server actions
- [ ] feature_flags: platform admins can read all
- [ ] feature_flags: platform admins can create/update/delete
- [ ] feature_flags: no one else can access

---

## Mobile Tests (375px)

### AI Usage Page
- [ ] Page header stacks correctly
- [ ] Stats cards stack vertically (2 columns)
- [ ] Charts resize to container width
- [ ] Top consumers tables scroll horizontally
- [ ] Usage logs table scrolls horizontally
- [ ] Filters stack vertically
- [ ] Pagination controls stack

### Feature Flags Page
- [ ] Page header stacks correctly
- [ ] Flag cards stack vertically
- [ ] Flag cards are full-width
- [ ] Toggle is large enough (44x44px touch target)
- [ ] Add/Edit/Delete buttons are accessible
- [ ] Drawers are full-width

---

## Accessibility Tests

### AI Usage Page
- [ ] All interactive elements have focus ring
- [ ] Tab order is logical through filters
- [ ] Tab order is logical through table
- [ ] Enter submits search
- [ ] Charts have ARIA labels
- [ ] Screen reader announces chart data

### Feature Flags Page
- [ ] All interactive elements have focus ring
- [ ] Tab order is logical through flag cards
- [ ] Tab order is logical through drawers
- [ ] Enter submits forms in drawers
- [ ] Escape closes drawers
- [ ] Toggle has ARIA label (on/off state)

---

## Regression Tests

- [ ] Existing owner pages still work
- [ ] Existing admin actions still work
- [ ] Existing audit logging still works
- [ ] AI generation still works for users
- [ ] Feature flags in UI still control feature visibility
- [ ] No TypeScript errors introduced
- [ ] No console errors on any existing page

---

## Edge Cases

### AI Usage
- [ ] Empty database: page shows empty state
- [ ] Very large number of logs: pagination works, no performance issues
- [ ] Logs with null workspace: handled gracefully
- [ ] Logs with null user: handled gracefully
- [ ] Date range with no results: shows empty state
- [ ] Chart with no data: shows empty chart state

### Feature Flags
- [ ] Empty database: page shows empty state with CTA
- [ ] Flag with very long description: truncates or wraps
- [ ] Flag with very long key: truncates in UI
- [ ] Trying to create duplicate key: shows error
- [ ] Trying to edit non-existent flag: shows error
- [ ] Trying to delete non-existent flag: shows error

---

## Failure Scenarios

### AI Usage
- [ ] Database connection fails: shows error state with retry
- [ ] Chart aggregation fails: shows error, doesn't break page
- [ ] AI generation fails: doesn't log usage (only log on success)

### Feature Flags
- [ ] Database connection fails: shows error state with retry
- [ ] Toggle fails: shows error, reverts toggle position
- [ ] Add flag fails: shows error, doesn't close drawer
- [ ] Edit flag fails: shows error, doesn't close drawer
- [ ] Delete flag fails: shows error, doesn't close dialog

---

## Performance Checklist

- [ ] AI usage page: initial load < 2s
- [ ] AI usage page: chart data load < 500ms
- [ ] AI usage page: search/filter < 500ms
- [ ] Feature flags page: initial load < 1s
- [ ] Feature flags page: toggle update < 200ms
- [ ] No layout shift when data loads
- [ ] Charts render efficiently (no lag on large datasets)
- [ ] Skeletons reserve correct space
