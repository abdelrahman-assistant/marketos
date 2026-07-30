# Phase 3: AI Usage Tracking + Feature Flags Persistence

**Duration:** 3 days
**Pillar:** Configuration + Monitoring

## Phase Goal

Implement real AI usage tracking to monitor and limit generations, and persist feature flags in the database so they survive page refreshes and can be managed by any admin. All configuration must be database-driven, not hardcoded.

## Why This Phase Now

Phase 1 and 2 established audit and management capabilities. Now we need:
1. **AI Usage Tracking** — Monitor AI generations per user/workspace to enforce plan limits
2. **Feature Flags Persistence** — Move feature toggles from local state to database for consistency across sessions

Without these, the platform cannot enforce usage limits or maintain consistent feature configuration.

## Scope

### AI Usage Tracking
- `ai_usage_logs` table: user_id, workspace_id, generations, model, created_at
- Track every AI generation call (caption, hashtag, hook, improve)
- Server action: `logAiUsage(userId, workspaceId, generations, model)`
- Admin page: `/owner/ai-usage` with:
  - Stats: Total generations, Today's usage, This month's usage
  - Charts: Daily/weekly/monthly usage trends
  - Top users by generation count
  - Top workspaces by generation count
  - Filter by: date range, user, workspace, model
  - Per-plan limits from `plan_features` table
  - Usage vs limit visualization

### Feature Flags Persistence
- `feature_flags` table: key, value (boolean), description, created_at, updated_at
- Seed default flags from existing local state
- Server actions: `getFeatureFlags()`, `updateFeatureFlag(key, value)`
- Update existing `/owner/feature-flags/page.tsx` to:
  - Fetch flags from database on load
  - Update database on toggle
  - Show loading state during save
  - Show error if save fails
  - Add description field for each flag
  - Add "Add new flag" capability

### Hardening Included
- All states: loading (skeleton), empty (helpful message), error (retry)
- Mobile responsive (375px)
- Keyboard navigation (Tab, Enter, Escape)
- Audit logging on every mutation
- Permission checks on every action

## Dependencies

- Phase 1 (Audit Logs) — audit service must be active
- Subscription Foundation (0020 migration) — plan_features table exists
- Existing feature flags UI — needs database backend

## Expected Result

The owner can:
- View real AI usage data across all users and workspaces
- See usage trends in charts (daily/weekly/monthly)
- Identify top users/workspaces by AI consumption
- Filter usage by date range, user, workspace, model
- See plan limits and usage vs limit for each workspace
- Toggle feature flags that persist across sessions
- Add new feature flags with descriptions
- Edit existing feature flags

## Definition of Done

- [ ] AI usage logs table exists with correct schema
- [ ] AI usage logging integrated into all AI generation calls
- [ ] AI usage page renders with live data
- [ ] AI usage: stats cards show correct counts
- [ ] AI usage: charts render without errors
- [ ] AI usage: top users/workspaces lists work
- [ ] AI usage: search/filter/sort all work
- [ ] Feature flags table exists with correct schema
- [ ] Feature flags seeded with default values
- [ ] Feature flags page fetches from database
- [ ] Feature flags: toggle persists across refresh
- [ ] Feature flags: changes take effect immediately
- [ ] Feature flags: add new flag works
- [ ] Feature flags: edit description works
- [ ] All states: loading, empty, error on both pages
- [ ] Mobile responsive (375px)
- [ ] Keyboard navigation (Tab, Enter, Escape)
- [ ] Zero console errors on /owner/ai-usage and /owner/feature-flags
- [ ] TypeScript compiles clean (`tsc --noEmit` exits 0)
- [ ] Non-admin users get 403 on both pages
- [ ] All mutations create audit log entries
- [ ] QA checklist passed
- [ ] Retrospective written

## Risks

- **AI usage volume** — High-usage platforms may generate many logs; consider aggregation for charts
- **Feature flag caching** — Need to ensure UI updates immediately when flags change
- **Plan limits** — Must correctly read limits from plan_features and compare with usage

## Architecture Notes

### Reuse Existing Patterns
- Use `requirePlatformAdmin()` from `admin-workspaces.ts` for all auth checks
- Use existing table UI patterns: Card, Skeleton, EmptyState
- Use existing chart patterns from analytics page
- Use AuditService from Phase 1 for all logging

### New Patterns to Establish
- Real-time usage tracking with server actions
- Chart data aggregation for performance
- Feature flag service for centralized access

### Database Design
- `ai_usage_logs` — append-only, indexed by user_id, workspace_id, created_at
- `feature_flags` — key is unique, value is boolean, description for documentation

### Server Actions Structure
- `admin-ai-usage.ts` — AI usage tracking and reporting
- Update `admin-plans.ts` or create `admin-feature-flags.ts` — feature flag CRUD

### UI Structure
- `/owner/ai-usage/page.tsx` — AI usage dashboard (replace placeholder)
- `/owner/feature-flags/page.tsx` — update existing page to use database
- Shared components: UsageChart, FeatureFlagRow

### Integration Points
- AI generation functions must call `logAiUsage()` after successful generation
- FeatureService should read from feature_flags table instead of hardcoded values
- All feature checks should use the database-backed service

### Chart Implementation
- Reuse existing chart components from analytics page
- Aggregate data by day/week/month for performance
- Use server-side aggregation to avoid sending raw data to client
