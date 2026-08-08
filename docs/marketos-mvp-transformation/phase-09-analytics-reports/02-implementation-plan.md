# Phase 09 — Analytics + Reports — Implementation Plan

---

## Overview

This phase **rebuilds the Analytics module around operational metrics** (workspace health, task metrics, content pipeline metrics, campaign progress metrics, team workload) and adds a **basic Reports module** (in-app only). Publishing-centric analytics are **removed from the UI** (data preserved in the database) — they are explicitly DEFERRED, never part of the MVP.

**Guiding rules for this phase:**
- Routes: `/workspace/[id]/analytics` and `/workspace/[id]/reports` — workspace-first, like every module.
- Metrics are computed from **internal workspace data only** (tasks, content, campaigns, strategy, planning, members) — no external/publishing platform APIs.
- Reports module ships 4 pre-built reports: **Workspace Health, Task Completion, Content Production, Campaign Progress** — in-app display only. **PDF/CSV export DEFERRED**.
- New `workspace_activity` table with RLS + triggers (e.g., `log_task_activity`) powers the activity feed and team workload metrics.
- **Publishing analytics hidden from UI; publishing data preserved in DB.**
- Analytics/Reports access: **Admin + Manager only** (INSIGHTS group). Employees do not navigate to these pages.
- Roles remain `admin`, `manager`, `employee` only; permission checks go through `src/lib/permissions.ts`.

---

## Frontend Changes

### Routes
| Route | Component | File | Notes |
|-------|-----------|------|-------|
| `/workspace/[id]/analytics` | Analytics Page | `src/app/(dashboard)/workspace/[id]/analytics/page.tsx` | REBUILD — operational metrics dashboard |
| `/workspace/[id]/reports` | Reports Page | `src/app/(dashboard)/workspace/[id]/reports/page.tsx` | NEW — report list |
| `/workspace/[id]/reports/[type]` | Report Detail Page | `src/app/(dashboard)/workspace/[id]/reports/[type]/page.tsx` | NEW — individual report |

### Navigation (`src/components/Sidebar.tsx` — MODIFY)
Move Analytics into the workspace shell under **INSIGHTS**:

```
INSIGHTS
├── Analytics                 ← REBUILT (operational metrics)
└── Reports                   ← NEW
```

- Legacy non-workspace analytics route removed from navigation; data preserved in DB.
- "Publishing performance" entries removed from the sidebar/UI completely.

### Pages
| Page | Change | File | Notes |
|------|--------|------|-------|
| Analytics dashboard | REBUILD | `src/app/(dashboard)/workspace/[id]/analytics/page.tsx` | New operational metric layout |
| Old analytics page | REMOVE from nav | legacy `analytics/page.tsx` (path removed) | Data untouched |

### Metric Sections (dashboard)

| Section | Metrics |
|---------|---------|
| Workspace Health | Members count, active campaigns, open tasks, overdue tasks, content in review, 30-day activity count, score 0–100 |
| Task Metrics | Open, overdue, completed, completion rate %, average completion time (days), task trend over time |
| Content Pipeline | Drafts, in review, approved, production rate, average review time, throughput per week |
| Campaign Progress | Active vs total, average progress %, completed rate, success rate (KPIs met) |
| Team Workload | Tasks per member, open vs completed per member, recent activity per member |

### Components (`src/components/analytics/`)

| Component | Change | File | Notes |
|-----------|--------|------|-------|
| MetricCard | NEW | `MetricCard.tsx` | Single metric with delta |
| MetricsGrid | NEW | `MetricsGrid.tsx` | Responsive grid of cards |
| ChartContainer | NEW | `ChartContainer.tsx` | Wrars line/bar/donut (recharts — already in deps) |
| TaskMetrics | NEW | `TaskMetrics.tsx` | Task KPIs + trends |
| ContentMetrics | NEW | `ContentMetrics.tsx` | Pipeline KPIs |
| CampaignMetrics | NEW | `CampaignMetrics.tsx` | Progress/success from Phase 08 KPIs |
| TeamMetrics | NEW | `TeamMetrics.tsx` | Workload bars |
| ActivityFeed | NEW | `ActivityFeed.tsx` | Recent `workspace_activity` rows |
| DateRangeFilter | NEW | `DateRangeFilter.tsx` | 7/30/90 days + custom |

### Reports Components (`/components/reports/`)

| Component | Change | File | Notes |
|-----------|--------|------|-------|
| ReportCard | NEW | `ReportCard.tsx` | Preview tile |
| ReportList | NEW | `ReportList.tsx` | All 4 reports |
| WorkspaceHealthReport | NEW | `WorkspaceHealthReport.tsx` | Score, top issues, activity |
| TaskCompletionReport | NEW | `TaskCompletionReport.tsx` | Done/overdue by assignee + trend |
| ContentProductionReport | NEW | `ContentProductionReport.tsx` | Status distribution, throughput |
| CampaignProgressReport | NEW | `CampaignProgressReport.tsx` | Progress vs planned dates, KPI achievement |
| ReportDateRange | NEW | `ReportDateRange.tsx` | Shared date range picker |
| CSVExportButton | NEW | `CSVExportButton.tsx` | Optional CSV export (client-side) for the 4 reports |

---

## Backend Changes

### Server Actions (`src/lib/actions/analytics.ts` — REBUILD)

| Action | Change | Permissions | Notes |
|--------|--------|-------------|-------|
| `getWorkspaceMetrics()` | REBUILD | admin, manager | Workspace ID + date range params |
| `getTaskMetrics()` | REBUILD | admin, manager | Completion rate, avg time, overdue |
| `getContentMetrics()` | REBUILD | admin, manager | Pipeline statuses + throughput |
| `getCampaignMetrics()` | REBUILD | admin, manager | Uses `campaigns.kpis` + status from Phase 08 |
| `getTeamMetrics()` | REBUILD | admin, manager | Workload per member |
| `getActivityFeed()` | NEW | admin, manager | From `workspace_activity` |
| `getPublishingAnalytics()` | REMOVED from UI | n/a | Function kept in DB layer; not exposed |

### Server Actions (`src/lib/actions/reports.ts` — NEW)

| Action | Change | Permissions | Notes |
|--------|--------|-------------|-------|
| `getReportData(reportType)` | NEW | admin, manager | Dispatches to the four report queries |
| `exportReportCSV(report)` | NEW | admin, manager | Client-side CSV (optional) |

### Permission Utilities (`src/lib/permissions.ts` — MODIFY)

```typescript
// New capabilities consumed by this phase
'analytics:view': 'manager',   // admin + manager ONLY
'reports:view': 'manager',    // admin + manager ONLY
'activity:view': 'manager',
```

**Security rule:** Analytics and Reports pages do a `requireWorkspaceAccess(workspaceId, 'manager')` at the route level. If an employee hits `/workspace/[id]/analytics`, they are redirected to the workspace Dashboard (they are never shown a "no access" wrapper that leaks data).

---

## Database Changes

### New Table: `workspace_activity`

```sql
-- Workspace activity feed (system-of-record for activity + team workload)
CREATE TABLE IF NOT EXISTS public.workspace_activity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action_type TEXT NOT NULL,            -- created | updated | status_changed | deleted | comment
  entity_type TEXT NOT NULL,            -- task | content | campaign | strategy | planning_item | media
  entity_id UUID NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for the metrics queries
CREATE INDEX IF NOT EXISTS workspace_activity_workspace_idx
  ON public.workspace_activity (workspace_id);
CREATE INDEX IF NOT EXISTS workspace_activity_user_idx
  ON public.workspace_activity (workspace_id, user_id);
CREATE INDEX IF NOT EXISTS workspace_activity_entity_idx
  ON public.workspace_activity (workspace_id, entity_type, entity_id);
CREATE INDEX IF NOT EXISTS workspace_activity_created_idx
  ON public.workspace_activity (workspace_id, created_at DESC);

-- RLS: read for workspace members, insert allowed system-wide
ALTER TABLE public.workspace_activity ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Members can view workspace activity" ON public.workspace_activity;
CREATE POLICY "Members can view workspace activity" ON public.workspace_activity
  FOR SELECT
  USING (public.user_has_workspace_access(workspace_id, 'viewer'));

DROP POLICY IF EXISTS "System can insert workspace activity" ON public.workspace_activity;
CREATE POLICY "System can insert workspace activity" ON public.workspace_activity
  FOR INSERT
  WITH CHECK (true);
```

### Triggers for Activity Tracking

```sql
CREATE OR REPLACE FUNCTION public.log_task_activity()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.workspace_activity
      (workspace_id, user_id, action_type, entity_type, entity_id, metadata)
    VALUES (NEW.workspace_id, NEW.created_by, 'created', 'task', NEW.id,
            jsonb_build_object('title', NEW.title, 'status', NEW.status, 'assignee_id', NEW.assignee_id));
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.status IS DISTINCT FROM OLD.status THEN
      INSERT INTO public.workspace_activity
        (workspace_id, user_id, action_type, entity_type, entity_id, metadata)
      VALUES (NEW.workspace_id, NEW.updated_by, 'status_changed', 'task', NEW.id,
              jsonb_build_object('old_status', OLD.status, 'new_status', NEW.status));
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO public.workspace_activity
      (workspace_id, user_id, action_type, entity_type, entity_id, metadata)
    VALUES (OLD.workspace_id, NULL, 'deleted', 'task', OLD.id,
            jsonb_build_object('title', OLD.title));
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Same pattern for: content, campaigns, planning_items, strategy, media, members.
-- (log_content_activity, log_campaign_activity, log_planning_activity,
--  log_strategy_activity, log_media_activity, log_member_activity)
```

**Consumption in Phase 09:** the feed + group of triggers feed the activity timeline and the "activity per member" workload metric. All writes bubble up the `resp_` prefix pattern where needed (e.g., `kpis` updates emit `updated` with `metadata.kpis_changed`).

### Publishing Analytics

- Tables/columns holding publishing metrics: **preserved, unmodified** (no DROP).
- UI reads removed: `getPublishingMetrics()` no longer imported by any page/component.
- Data remains for future "post-MVP" feature work (documented in `05-deferred-features.md`).

---

## Permission Matrix (Target)

| Action | Admin | Manager | Employee | Unauthenticated |
|--------|-------|---------|----------|-----------------|
| View Analytics Dashboard (`/analytics`) | ✅ | ✅ | ❌ (redirect to Dashboard) | ❌ (Login) |
| View Reports (`/reports`) | ✅ | ✅ | ❌ | ❌ |
| View report detail (`/reports/[type]`) | ✅ | ✅ | ❌ | ❌ |
| Date range filters (7/30/90/custom) | ✅ | ✅ | ❌ | ❌ |
| Export report CSV (optional) | ✅ | ✅ | ❌ | ❌ |
| View activity feed | ✅ | ✅ | ❌ | ❌ |
| View publishing analytics | ❌ (hidden for ALL) | ❌ | ❌ | ❌ |
| Metrics data reads (tasks/content/campaigns/members) | ✅ (aggregate) | ✅ (aggregate) | ❌ (page-level gate) | ❌ |
| Publish/Schedule content | ❌ | ❌ | ❌ | ❌ (DEFERRED) |

**Notes:**
- Employees never see the INSIGHTS group in the sidebar.
- Aggregate reads are server-side only; no per-member drill-down beyond workload bars (no sensitive data).

---

## Data Flow

```
DB tables (tasks, content, campaigns, media, members, workspace_activity)
      │ (RLS: user_has_workspace_access)
      ▼
src/lib/actions/analytics.ts  →  get*Metrics(workspaceId, dateRange)
      │
      ├── MetricsGrid / MetricCard (hero cards)
      ├── Charts (TaskCompletion, ContentPipeline, CampaignProgress, TeamWorkload)
      └── ActivityFeed (workspace_activity)
      │
src/lib/actions/reports.ts → getReportData(type, workspaceId, dateRange)
      │
      └── Report pages (/reports/health, /reports/tasks, /reports/content, /reports/campaigns)
            └── optional CSVExportButton
Route gate: requireRolePermission(workspaceId, 'manager') on /analytics + /reports
```

---

## Files Likely Affected

| File | Change | Reason |
|------|--------|--------|
| `src/components/Sidebar.tsx` | MODIFY | Add INSIGHTS: Analytics (rebuilt) + Reports |
| `src/lib/actions/analytics.ts` | REBUILD | Operational metrics only |
| `src/lib/permissions.ts` | MODIFY | `analytics:view`, `reports:view` capabilities |
| Legacy analytics routes/components | REMOVE from nav | Publishing analytics hidden; data preserved |
| `src/lib/analytics/` | NEW | `metrics.ts`, `types.ts` |

## Files To Create

| File | Description | Notes |
|------|-------------|-------|
| `src/app/(dashboard)/workspace/[id]/analytics/page.tsx` | Analytics page | Workspace-scoped |
| `src/app/(dashboard)/workspace/[id]/reports/page.tsx` | Reports index | |
| `src/app/(dashboard)/workspace/[id]/reports/[type]/page.tsx` | Report detail | 4 types |
| `src/lib/actions/reports.ts` | Report actions | |
| `src/lib/analytics/metrics.ts` | Metric computations (shared w/ Phase 08) | |
| `src/lib/analytics/types.ts` | Metric/report types | |
| `src/components/analytics/MetricCard.tsx`, `MetricsGrid.tsx`, `ChartContainer.tsx` | Dashboard primitives | |
| `src/components/analytics/TaskMetrics.tsx` | Task KPI panel | |
| `src/components/analytics/ContentMetrics.tsx` | Pipeline panel | |
| `src/components/analytics/CampaignMetrics.tsx` | Campaign panel | |
| `src/components/analytics/TeamMetrics.tsx` | Workload panel | |
| `src/components/analytics/ActivityFeed.tsx` | Feed from `workspace_activity` | |
| `src/components/analytics/DateRangeFilter.tsx` | Range picker | |
| `src/components/reports/ReportCard.tsx`, `ReportList.tsx` | Reports UI | |
| `src/components/reports/WorkspaceHealthReport.tsx` | Report 1 | |
| `src/components/reports/TaskCompletionReport.tsx` | Report 2 | |
| `src/components/reports/ContentProductionReport.tsx` | Report 3 | |
| `src/components/reports/CampaignProgressReport.tsx` | Report 4 | |
| `src/components/reports/CSVExportButton.tsx` | Optional CSV | |
| `src/components/reports/index.ts` | Barrel export | |

## Files To Remove

| File | Reason |
|------|--------|
| Legacy publishing analytics components/pages from navigation (`analytics` glow-work) | Publishing metrics hidden from UI — data preserved in DB only |

---

## Exit Criteria — Gate/Exit (Gate to Phase 10)

**Phase 10 (MVP Polish) must NOT start until:**
- [ ] Analytics rebuilt to **operational metrics only** — workspace health, task, content pipeline, campaign progress, team workload. No publishing metric appears anywhere in the UI.
- [ ] Reports module live at `/workspace/[id]/reports` delivering all 4 reports: **Workspace Health, Task Completion, Content Production, Campaign Progress** (in-app only; PDF/email exports absent by design).
- [ ] `workspace_activity` table + RLS + triggers live; activity feed renders and reflects real task content/campaign events.
- [ ] Publishing analytics hidden from UI; underlying publishing data confirmed preserved in the database.
- [ ] Routes gated to Admin+Manager — employees redirected; INSIGHTS hidden for them.
- [ ] All regression, permission, isolation, E2E tests pass.

---

## 10. Migration / Compatibility Considerations

### Backward Compatibility
1. Old publishing metrics tables remain in sync with data (no migration).
2. Legacy analytics route redirects (`/analytics` → `/workspace/[id]/analytics`) or drops; checks updated.
3. `src/lib/analytics/metrics.ts` is shared with Phase 08 campaign progress → single source of truth.

### Rollback Plan
1. Swap back old analytics page/actions (nav + page restored).
2. Revert Reports files (no data changes — read-only module).
3. Drop `workspace_activity` + triggers (idempotent DROP IF EXISTS on next migration run).
4. Publishing data untouched through any rollback.

### Feature Flag
```
NEXT_PUBLIC_NEW_ANALYTICS=true
NEXT_PUBLIC_REPORTS_ENABLED=true
NEXT_PUBLIC_PUBLISHING_ANALYTICS_HIDDEN=true
```

---

## 12. Testing Plan (summary — full details in `03-testing-and-acceptance.md`)

- Unit: metric computations (rates, averages), date-range filtering, CSV build.
- Integration: analytics↔tasks/content/campaigns/activity; reports↔data; triggers (`log_task_activity`).
- E2E: dashboard render all metric sections; filters; each of the 4 reports; publication analytics absence.
- Permission: matrix (admin/manager/employee/unauthenticated) + route gates.
- Workspace Isolation: metrics & activity on workspace A never appear in workspace B.

---

## 12. Acceptance Criteria (checklist — full in `03-testing-and-acceptance.md`)

### Functional Requirements
- [ ] Analytics dashboard shows operational metrics (health/tasks/content/campaigns/team).
- [ ] All charts render with data for seeded workspace.
- [ ] Date range filters affect dashboard + reports.
- [ ] 4 reports render list + detail.
- [ ] Publishing metrics hidden; publishing data intact.
- [ ] Activity feed live via triggers.
- [ ] Permission gates admin+manager; employees redirected.

### Non-Functional Requirements
- [ ] `npm run lint`, `npm run typecheck` pass.
- [ ] All test suites pass.
- [ ] No regression from Phases 01–08.
- [ ] Mobile responsive, accessible, pages load in <2s (cached aggregates).

### User Stories
1. Manager sees workspace health at a glance.
2. Manager tracks task completion + workload.
3. Manager tracks content production pipeline.
4. Manager tracks campaign progress (Phase 08 KPIs).
5. Manager generates the 4 pre-built reports (in-app, date-filtered).

---

*Document Version: 1.0*
*Last Updated: August 8, 2026*
*Status: Ready for Implementation*