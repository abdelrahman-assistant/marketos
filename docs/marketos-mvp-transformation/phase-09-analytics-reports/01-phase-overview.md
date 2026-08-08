# Phase 09 — Analytics + Reports

---

## Objective

**Rebuild Analytics** to focus on **operational metrics** (not publishing) and add **basic Reports** for workspace insights.

---

## Why This Phase Exists

### Current Problem
The current Analytics module is likely:
1. **Publishing-centric** - Focused on social media performance
2. **External data dependent** - Requires Meta/TikTok/X APIs
3. **Not valuable without publishing** - Limited use in new MVP direction

### Solution
Transform Analytics into **operational insights**:
1. **Workspace Metrics** - Track internal marketing operations
2. **Task Analytics** - Completion rates, workload, deadlines
3. **Content Analytics** - Production rates, review times, approval rates
4. **Campaign Analytics** - Progress, completion, success rates
5. **Team Analytics** - Workload distribution, activity
6. **Basic Reports** - Pre-built operational reports

---

## Current State

### What Exists Today

| Component | Status | Location | Notes |
|-----------|--------|----------|-------|
| Analytics Page | ✅ Implemented | `src/app/(dashboard)/analytics/page.tsx` | Dashboard |
| Analytics Client | ✅ Implemented | `src/components/analytics/AnalyticsClient.tsx` | UI component |
| Analytics Actions | ✅ Implemented | `src/lib/actions/analytics.ts` | Data fetching |
| Analytics DB | ⚠️ Implied | Referenced in code | Likely exists |

### Current Focus
- Likely tied to publishing metrics
- Likely uses external platform APIs
- Likely not valuable without publishing

---

## Target State

### What Should Exist After This Phase

1. **Analytics Dashboard**
   - Workspace health overview
   - Key metrics at a glance
   - Visual charts and graphs
   - Date range filters

2. **Metric Types**
   - **Task Metrics**: Open, overdue, completed, completion rate, average completion time
   - **Content Metrics**: Drafts, in review, approved, production rate, average review time
   - **Campaign Metrics**: Active, completed, progress, success rate
   - **Strategy Metrics**: Strategies created, completion rate
   - **Planning Metrics**: Planning items created, completion rate
   - **Team Metrics**: Member count, workload distribution, activity

3. **Charts and Visualizations**
   - Task completion over time
   - Content production over time
   - Campaign progress
   - Team workload distribution
   - Workspace activity timeline

4. **Reports Module**
   - Workspace Health Report
   - Task Completion Report
   - Content Production Report
   - Campaign Progress Report
   - In-app display (no PDF for MVP)
   - Date range filters
   - Export to CSV (optional)

5. **Hidden Publishing Analytics**
   - Publishing metrics removed from UI
   - Publishing data preserved in database

---

## Scope

### Included in Phase 09

| Item | Description | Type |
|------|-------------|------|
| Analytics Rebuild | Operational metrics | REBUILD |
| Metric Definitions | Task, content, campaign, etc. | NEW |
| Chart Components | Visualizations | NEW |
| Dashboard Layout | Metrics and charts | NEW |
| Date Filters | Date range selection | NEW |
| Reports Module | Basic reports | NEW |
| Report Types | Workspace, tasks, content, campaigns | NEW |
| Publishing UI Removal | Hide publishing metrics | MODIFY |

### Out of Scope

| Item | Description | Why |
|------|-------------|-----|
| PDF Reports | PDF generation | DEFER (POST-MVP) |
| Scheduled Reports | Automated report delivery | DEFER (POST-MVP) |
| Email Reports | Email delivery | DEFER (POST-MVP) |
| Advanced Analytics | Social platform data | DEFER (PREMIUM) |
| Custom Reports | User-defined reports | DEFER (POST-MVP) |

---

## Dependencies

### Required Before This Phase
- Phase 01 (Workspace Entry) - Entry flow must be complete
- Phase 02 (Workspace Shell) - Workspace layout must exist
- Phase 04 (Tasks) - Task module must be implemented (for task metrics)
- Phase 05 (Content) - Content workflow must be implemented (for content metrics)
- Phase 06 (Calendar) - Marketing calendar must be implemented
- Phase 08 (Campaigns) - Campaigns must be first-class (for campaign metrics)

### Can Run in Parallel With
- Phase 07 (Strategy + Planning) - Can start if Phase 04-06 are complete
- Phase 10 (MVP Polish) - Can start after all other phases

### Blocks Next Phase
- None (this is one of the last phases)

---

## Risks

### Technical Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Complex data aggregation | High | Start with simple queries, optimize later |
| Performance with many metrics | Medium | Implement caching, lazy loading |
| Chart library complexity | Medium | Use simple, well-supported library |

### Product Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Analytics feels too simple | Medium | Focus on most valuable metrics |
| Reports feel incomplete | Medium | Focus on core reports, iterate later |

---

## Definition of Done

### Functional Requirements
- [ ] Analytics dashboard shows operational metrics
- [ ] All metric types work (Tasks, Content, Campaigns, Strategy, Planning, Team)
- [ ] All charts work (completion rates, production rates, progress)
- [ ] Date range filters work
- [ ] Reports module works
- [ ] All report types work (Workspace Health, Task Completion, Content Production, Campaign Progress)
- [ ] Publishing metrics are hidden from UI
- [ ] All existing analytics functionality still works (if any)
- [ ] All permission checks work
- [ ] All workspace isolation works

### Non-Functional Requirements
- [ ] All static analysis passes (ESLint, TypeScript)
- [ ] All existing tests still pass
- [ ] No regressions in existing functionality
- [ ] Performance is maintained or improved
- [ ] Mobile responsive
- [ ] Accessible

### Acceptance Criteria

#### User Stories
1. **As a Manager, I want to see workspace health at a glance so I can understand how we're doing**
   - [ ] I can see the analytics dashboard
   - [ ] I can see key metrics (open tasks, overdue tasks, content drafts, etc.)
   - [ ] I can see visual charts of progress
   - [ ] I can filter by date range

2. **As a Manager, I want to track task completion so I can manage workload**
   - [ ] I can see task completion metrics
   - [ ] I can see task completion rate over time
   - [ ] I can see overdue tasks
   - [ ] I can see workload distribution

3. **As a Manager, I want to track content production so I can manage the pipeline**
   - [ ] I can see content production metrics
   - [ ] I can see content in each status (draft, review, approved)
   - [ ] I can see average review time
   - [ ] I can see production rate over time

4. **As a Manager, I want to track campaign progress so I can manage initiatives**
   - [ ] I can see campaign progress metrics
   - [ ] I can see active vs completed campaigns
   - [ ] I can see campaign success rates

5. **As a Manager, I want to generate reports so I can share insights**
   - [ ] I can access the Reports page
   - [ ] I can view Workspace Health Report
   - [ ] I can view Task Completion Report
   - [ ] I can view Content Production Report
   - [ ] I can view Campaign Progress Report
   - [ ] I can filter reports by date range

---

## Expected Result

After this phase, users will have:

1. **Operational Analytics**
   - Insights into marketing operations
   - No dependency on publishing or external APIs
   - Valuable for any marketing team

2. **Basic Reports**
   - Pre-built operational reports
   - In-app display
   - Date range filtering

3. **Workspace Insights**
   - Clear view of workspace health
   - Progress tracking
   - Performance metrics

---

## Files Likely Affected

| File | Change | Reason |
|------|--------|--------|
| `src/app/(dashboard)/analytics/page.tsx` | MODIFY | Rebuild for operational metrics |
| `src/components/analytics/AnalyticsClient.tsx` | MODIFY | Update for new metrics |
| `src/lib/actions/analytics.ts` | MODIFY | Query operational data |

---

## Files to Create

| File | Description | Notes |
|------|-------------|-------|
| `src/app/(dashboard)/workspace/[id]/analytics/page.tsx` | Analytics page | Workspace-scoped |
| `src/app/(dashboard)/workspace/[id]/reports/page.tsx` | Reports page | Main reports page |
| `src/app/(dashboard)/workspace/[id]/reports/[type]/page.tsx` | Report detail | Individual report |
| `src/lib/actions/analytics.ts` | Analytics actions | Metric calculations |
| `src/lib/actions/reports.ts` | Report actions | Report data fetching |
| `src/lib/analytics/metrics.ts` | Metric utilities | Metric calculations |
| `src/lib/analytics/types.ts` | Analytics types | Type definitions |
| `src/components/analytics/MetricCard.tsx` | Metric card | Single metric display |
| `src/components/analytics/MetricsGrid.tsx` | Metrics grid | Multiple metrics |
| `src/components/analytics/ChartContainer.tsx` | Chart wrapper | Chart display |
| `src/components/analytics/TaskMetrics.tsx` | Task metrics | Task-specific metrics |
| `src/components/analytics/ContentMetrics.tsx` | Content metrics | Content-specific metrics |
| `src/components/analytics/CampaignMetrics.tsx` | Campaign metrics | Campaign-specific metrics |
| `src/components/analytics/TeamMetrics.tsx` | Team metrics | Team-specific metrics |
| `src/components/analytics/DateRangeFilter.tsx` | Date filter | Date range selection |
| `src/components/reports/ReportCard.tsx` | Report card | Report preview |
| `src/components/reports/ReportList.tsx` | Report list | All reports |
| `src/components/reports/WorkspaceHealthReport.tsx` | Health report | Workspace health |
| `src/components/reports/TaskCompletionReport.tsx` | Task report | Task completion |
| `src/components/reports/ContentProductionReport.tsx` | Content report | Content production |
| `src/components/reports/CampaignProgressReport.tsx` | Campaign report | Campaign progress |
| `src/components/reports/index.ts` | Barrel export | Export all report components |

---

## Database Changes

### New Tables

```sql
-- Workspace activity table (for activity feed and analytics)
CREATE TABLE IF NOT EXISTS public.workspace_activity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action_type TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS workspace_activity_workspace_idx ON public.workspace_activity (workspace_id);
CREATE INDEX IF NOT EXISTS workspace_activity_user_idx ON public.workspace_activity (workspace_id, user_id);
CREATE INDEX IF NOT EXISTS workspace_activity_entity_idx ON public.workspace_activity (workspace_id, entity_type, entity_id);
CREATE INDEX IF NOT EXISTS workspace_activity_created_idx ON public.workspace_activity (workspace_id, created_at DESC);

-- RLS Policies
ALTER TABLE public.workspace_activity ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Members can view workspace activity" ON public.workspace_activity;
CREATE POLICY "Members can view workspace activity" ON public.workspace_activity
  FOR SELECT
  USING (public.user_has_workspace_access(workspace_id, 'viewer'));

DROP POLICY IF EXISTS "System can insert workspace activity" ON public.workspace_activity;
CREATE POLICY "System can insert workspace activity" ON public.workspace_activity
  FOR INSERT
  WITH CHECK (true); -- Allow service role to insert
```

### Triggers for Activity Tracking

```sql
-- Trigger for tasks
CREATE OR REPLACE FUNCTION public.log_task_activity()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.workspace_activity (workspace_id, user_id, action_type, entity_type, entity_id, metadata)
    VALUES (NEW.workspace_id, NEW.created_by, 'created', 'task', NEW.id, jsonb_build_object('title', NEW.title, 'status', NEW.status));
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.status IS DISTINCT FROM OLD.status THEN
      INSERT INTO public.workspace_activity (workspace_id, user_id, action_type, entity_type, entity_id, metadata)
      VALUES (NEW.workspace_id, NULL, 'status_changed', 'task', NEW.id, jsonb_build_object('old_status', OLD.status, 'new_status', NEW.status));
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO public.workspace_activity (workspace_id, user_id, action_type, entity_type, entity_id, metadata)
    VALUES (OLD.workspace_id, NULL, 'deleted', 'task', OLD.id, jsonb_build_object('title', OLD.title));
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Similar triggers for content, campaigns, strategy, planning_items, etc.
```

---

## Migration / Compatibility Considerations

### Backward Compatibility
1. **Existing Analytics** - All existing analytics data remains
2. **Existing Functionality** - All existing features continue to work
3. **Publishing Data** - Preserved in database, hidden from UI

### Rollback Plan
If issues arise:
1. Revert analytics changes
2. Revert report changes
3. All changes are isolated to specific files

### Feature Flag
Consider adding feature flags for new features:
```typescript
// In .env
NEXT_PUBLIC_NEW_ANALYTICS=true
NEXT_PUBLIC_REPORTS_ENABLED=true
```

---

## Testing Strategy

### Unit Tests
- Test metric calculations
- Test chart data preparation
- Test report data fetching
- Test date filtering

### Integration Tests
- Test analytics + tasks integration
- Test analytics + content integration
- Test analytics + campaigns integration
- Test analytics + strategy integration
- Test analytics + planning integration

### E2E Tests
- Test analytics dashboard
- Test all metric types
- Test all charts
- Test date filters
- Test reports module
- Test all report types

### Permission Tests
- Test analytics access control
- Test report access control

### Workspace Isolation Tests
- Test that analytics are workspace-scoped
- Test that reports are workspace-scoped

### Regression Tests
- Test all existing analytics functionality still works

---

*Document Version: 1.0*
*Last Updated: August 8, 2026*
*Status: Ready for Implementation*
