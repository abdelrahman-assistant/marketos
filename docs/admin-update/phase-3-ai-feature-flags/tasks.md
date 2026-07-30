# Phase 3 — Implementation Tasks

## Phase A: AI Usage Database + Logging (Day 1)

- [ ] Create migration `0026_ai_usage_tracking.sql`:
  - Create `ai_usage_logs` table:
    - `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
    - `user_id UUID NOT NULL REFERENCES auth.users(id)`
    - `workspace_id UUID NOT NULL REFERENCES workspaces(id)`
    - `generations INTEGER NOT NULL` (number of generations in this call)
    - `model TEXT` (e.g., 'caption', 'hashtag', 'hook', 'improve')
    - `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`
  - Add indexes:
    - `idx_ai_usage_logs_user_id` on ai_usage_logs(user_id)
    - `idx_ai_usage_logs_workspace_id` on ai_usage_logs(workspace_id)
    - `idx_ai_usage_logs_created_at` on ai_usage_logs(created_at)
    - `idx_ai_usage_logs_model` on ai_usage_logs(model)
  - Enable RLS with platform admin full access
  - Create RLS policy for users to read their own usage

- [ ] Create `src/types/admin-ai-usage.ts`:
  - `AiUsageLog` interface matching table schema
  - `AiUsageStats` interface for aggregated stats
  - `AiUsageListParams` interface for query parameters
  - `AiUsageByDate` interface for chart data

- [ ] Create `src/lib/actions/admin-ai-usage.ts`:
  - `logAiUsage(userId: string, workspaceId: string, generations: number, model: string)` — log a usage event
    - Validates required fields
    - Inserts into ai_usage_logs
    - Returns the created log entry
    - Does NOT require admin (called from user-facing AI functions)
  - `getAiUsageStats(params: { dateRange?: string, workspaceId?: string })` — aggregated stats
    - Returns: total generations, today's count, this month's count
    - Can filter by workspace
  - `getAiUsageByDate(params: { dateRange: string, workspaceId?: string })` — chart data
    - Groups by day/week/month based on dateRange
    - Returns: array of { date: string, count: number }
  - `getTopAiUsers(params: { limit?: number, dateRange?: string })` — top users by generation count
    - Returns: array of { userId: string, email: string, generations: number }
  - `getTopAiWorkspaces(params: { limit?: number, dateRange?: string })` — top workspaces by generation count
    - Returns: array of { workspaceId: string, name: string, generations: number }
  - `getAiUsageList(params: AiUsageListParams)` — paginated list of usage logs
    - Search: user email
    - Filter by: workspace_id, model, date range
    - Sort by: created_at, generations, user_email, workspace_name
    - Pagination: page, pageSize
    - Returns: { data: AiUsageLog[], total: number }
    - Joins: users (email), workspaces (name)
    - Requires `requirePlatformAdmin()`
  - All admin actions revalidate `/owner/ai-usage`

- [ ] Integrate AI usage logging into existing AI functions:
  - `src/lib/actions/ai.ts` or wherever AI generation happens
  - After each successful AI call (caption, hashtag, hook, improve), call:
    - `logAiUsage(user.id, workspace.id, 1, modelName)`
  - Model names: 'caption', 'hashtag', 'hook', 'improve'
  - Handle errors gracefully (don't break AI if logging fails)

---

## Phase B: AI Usage UI (Day 2)

- [ ] Update `src/app/owner/ai-usage/page.tsx` (replace placeholder):
  - Page header: "AI Usage" with description "Track AI generations across the platform"
  - Stats cards row 1:
    - Total Generations (all time)
    - Today's Generations
    - This Month's Generations
    - Active AI Users (users with > 0 generations in last 30 days)
  - Stats cards row 2:
    - Avg Generations per User
    - Avg Generations per Workspace
    - Most Used Model (with count)
    - Plan Limit Compliance (% of workspaces under limit)
  - Charts section:
    - Daily Usage chart (last 30 days)
    - Weekly Usage chart (last 12 weeks)
    - Monthly Usage chart (last 12 months)
    - Chart type: bar or line, responsive
  - Top Consumers section:
    - Top Users by Generations (table with: rank, email, generations, % of total)
    - Top Workspaces by Generations (table with: rank, name, generations, % of total)
  - Usage Logs section:
    - Search input with debounce
    - Filter dropdowns: Workspace, Model, Date Range
    - Sortable table: User, Workspace, Model, Generations, Date
    - Pagination controls

- [ ] Create `src/components/AiUsageChart.tsx`:
  - Accepts: data (array of { date: string, count: number }), title, type ('daily' | 'weekly' | 'monthly')
  - Renders responsive chart
  - Shows loading state
  - Shows empty state
  - Uses existing chart styling from analytics page

- [ ] Create `src/components/TopAiConsumersCard.tsx`:
  - Accepts: title, data (array of { rank: number, label: string, value: number, percentage: number })
  - Renders table with rank, label, value, percentage
  - Shows loading state
  - Shows empty state

- [ ] Create `src/components/AiUsageLogTable.tsx`:
  - Accepts: logs, loading, error, onRetry
  - Renders sortable table with search/filter
  - Columns: User, Workspace, Model, Generations, Date
  - Shows skeleton rows when loading
  - Shows empty state when no results
  - Shows error state with retry button

- [ ] All states:
  - Loading: skeleton stats cards + skeleton charts + skeleton tables
  - Empty: "No AI usage data yet" with helpful message
  - Error: error message + retry button

---

## Phase C: Feature Flags Database + Service (Day 2-3)

- [ ] Create migration `0027_feature_flags_table.sql`:
  - Create `feature_flags` table:
    - `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
    - `key TEXT NOT NULL UNIQUE`
    - `value BOOLEAN NOT NULL DEFAULT false`
    - `description TEXT`
    - `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`
    - `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`
  - Add index on `key` (unique)
  - Enable RLS with platform admin full access
  - Seed initial flags from existing local state:
    - Insert: ('ai_content', true, 'Enable AI-powered content generation')
    - Insert: ('team_collab', true, 'Allow workspace member invites and role management')
    - Insert: ('analytics', true, 'Show detailed analytics dashboards')
    - Insert: ('publishing', true, 'Enable direct publishing to social platforms')
    - Insert: ('monetization', true, 'Allow subscription-based monetization features')
    - Insert: ('media_library', true, 'Enable Cloudinary media upload and management')
    - Insert: ('referrals', false, 'Enable user referral and acquisition features')
    - Insert: ('dark_mode', true, 'Allow theme switching to dark mode')

- [ ] Create `src/types/feature-flags.ts`:
  - `FeatureFlag` interface matching table schema
  - `FeatureFlagCreateData` interface for creating flags
  - `FeatureFlagUpdateData` interface for updating flags

- [ ] Create `src/lib/services/FeatureFlagService.ts`:
  - `getAllFeatureFlags()` — returns all flags as { key: string, value: boolean, description: string }[]
  - `getFeatureFlag(key: string)` — returns single flag value
  - `updateFeatureFlag(key: string, value: boolean)` — updates flag value and updated_at
  - `createFeatureFlag(key: string, value: boolean, description: string)` — creates new flag
  - `deleteFeatureFlag(key: string)` — removes a flag (soft delete or hard delete)
  - All functions use `requirePlatformAdmin()` except `getFeatureFlag` (can be public)
  - All mutations call `AuditService.log()`
  - All mutations revalidate `/owner/feature-flags`

- [ ] Update `src/lib/services/FeatureService.ts` (existing):
  - Modify to read from feature_flags table instead of hardcoded values
  - Add caching layer for performance (flags rarely change)
  - Fallback to database if cache miss
  - Invalidate cache on flag update

---

## Phase D: Feature Flags UI Update (Day 3)

- [ ] Update `src/app/owner/feature-flags/page.tsx` (replace local state):
  - Remove local state `initialFlags`
  - Fetch flags from `getAllFeatureFlags()` server action
  - Show loading state while fetching
  - Show error state if fetch fails
  - Replace toggle handlers to call `updateFeatureFlag(key, !currentValue)`
  - Add description display for each flag
  - Add "Add New Flag" button and drawer
  - Add "Edit" button for each flag to update description
  - Add delete confirmation for flags

- [ ] Create `src/components/AddFeatureFlagDrawer.tsx`:
  - Opens when clicking "Add New Flag"
  - Form fields: Key (required, unique), Description, Value (toggle, default false)
  - Validate key is unique
  - Save button creates new flag
  - Cancel button closes drawer
  - Loading state on save
  - Error display
  - Success toast on save

- [ ] Create `src/components/EditFeatureFlagDrawer.tsx`:
  - Opens when clicking "Edit" on a flag
  - Form fields: Key (read-only), Description (editable), Value (toggle)
  - Save button updates flag
  - Cancel button closes drawer
  - Loading state on save
  - Error display
  - Success toast on save

- [ ] Create `src/components/DeleteFeatureFlagDialog.tsx`:
  - Opens when clicking delete on a flag
  - Shows: "Delete feature flag '[key]'?"
  - Shows: "This will remove the flag from the database. Some features may stop working if they depend on this flag."
  - Requires: "I understand" checkbox
  - Confirm button deletes flag
  - Cancel button closes dialog
  - Loading state

- [ ] All states:
  - Loading: skeleton flag cards
  - Empty: "No feature flags found" with "Add your first flag" CTA
  - Error: error message + retry button

---

## Phase E: Integration + Polish (Day 3)

- [ ] Verify AI usage tracking works end-to-end:
  - Test: generate caption → verify log created in ai_usage_logs
  - Test: generate hashtag → verify log created
  - Test: AI usage page shows correct stats
  - Test: Charts render with real data
  - Test: Top users/workspaces lists show correct data
  - Test: Search/filter/sort work

- [ ] Verify feature flags persistence works end-to-end:
  - Test: toggle flag → verify database updated
  - Test: refresh page → verify flag state persists
  - Test: add new flag → verify appears in list
  - Test: edit flag description → verify updated
  - Test: delete flag → verify removed
  - Test: FeatureService reads from database

- [ ] Verify all states on both pages:
  - Loading states render correctly
  - Empty states show helpful messages
  - Error states show retry option

- [ ] Verify mobile responsive (375px):
  - Charts resize correctly
  - Tables scroll horizontally
  - Drawers are full-width

- [ ] Verify keyboard navigation:
  - Tab order is logical
  - Enter submits forms
  - Escape closes drawers

- [ ] Verify audit logging:
  - All AI usage actions create audit logs (if applicable)
  - All feature flag mutations create audit logs

- [ ] Run `tsc --noEmit` and fix any errors
- [ ] Manual QA pass (see qa.md)
- [ ] Write Phase 3 retrospective
