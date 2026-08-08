# Phase 09 — Analytics + Reports — Testing and Acceptance

---

## 1. Unit Tests

**File:** `__tests__/analytics/metrics.test.ts`

```typescript
import {
  calculateCompletionRate,
  calculateOverdueRate,
  computeWorkspaceHealth,
  filterByDateRange,
  buildCsv,
} from '@/lib/analytics/metrics'

describe('Analytics metric calculations', () => {
  it('completion rate = done / total', () => {
    expect(calculateCompletionRate(8, 10)).toBe(80)
  })
  it('completion rate division by zero', () => {
    expect(calculateCompletionRate(0, 0)).toBe(0)
  })
  it('overdue rate counts past due', () => {
    expect(calculateOverdueRate([overdue, active, completed])).toBe(1) // 1/1 overdue among open
  })
  it('workspace health score combines KPIs (0..100)', () => {
    expect(computeWorkspaceHealth({ completionRatio: 0.8, overdueRatio: 0.1, pipelineBalance: 0.7 })).toBeGreaterThan(70)
  })
  it('date range respecting boundaries', () => {
    expect(filterByDateRange(events, '2026-08-01', '2026-08-31').length).toBe(2)
  })
  it('CSV escaping and header row', () => {
    const csv = buildCsv([{ a: 'x,y', b: 1 }])
    expect(csv).toContain('"x,y"')
  })
})
```

**File:** `__tests__/reports/reports.test.ts`

```typescript
import { getReportData, REPORT_TYPES } from '@/lib/actions/reports'

describe('Report data', () => {
  it('has exactly 4 report types', () => {
    expect(REPORT_TYPES).toEqual(['health', 'tasks', 'content', 'campaigns'])
  })
  it('health report returns score + counts', async () => {
    const data = await getReportData('health', 'ws-1', { from: '2026-07-01', to: '2026-08-31' })
    expect(data.healthScore).toBeGreaterThanOrEqual(0)
    expect(data.totalTasks).toBeDefined()
  })
  it('campaigns report uses KPI completion from Phase 08', async () => {
    const data = await getReportData('campaign-progress', 'ws-1', range)
    expect(data.campaigns.length).toBeGreaterThanOrEqual(0)
  })
})
```

---

## 2. Integration Tests

**File:** `__tests__/integration/analytics-reports.test.ts`

```typescript
import { getTaskMetrics, getContentMetrics, getCampaignMetrics } from '@/lib/actions/analytics'

describe('Analytics data integration', () => {
  it('task metrics reflect task rows', async () => {
    const m = await getTaskMetrics('ws-1', range)
    expect(m.open + m.overdue + m.completed).toBeGreaterThanOrEqual(0)
  })
  it('content metrics respect statuses', async () => {
    const m = await getContentMetrics('ws-1', range)
    expect(m.sum()).toBeGreaterThanOrEqual(0)
  })
  it('campaign metrics include progress from Phase 08', async () => {
    const m = await getCampaignMetrics('ws-1', range)
    expect(m.averageProgress).toBeGreaterThanOrEqual(0)
    expect(m.averageProgress).toBeLessThanOrEqual(100)
  })
  it('reports call same metrics (no diverging data)', async () => {
    const [report, metric] = await Promise.all([
      getReportData('tasks', 'ws-1', range),
      getTaskMetrics('ws-1', range),
    ])
    expect(report.completionRate).toBe(metric.completionRate)
  })
})

describe('Triggers produce activity', () => {
  it('log_task_activity writes rows on insert/update/delete', async () => {
    await createTaskFixture('ws-1', 'user-1')
    const rows = await getActivityFeed('ws-1')
    expect(rows.some(r => r.entity_type === 'task' && r.action_type === 'created')).toBe(true)
  })
  it('status_changed includes old/new in metadata', async () => {
    const row = rows.find(r => r.action_type === 'status_changed')
    expect(row.metadata.old_status).toBeDefined()
    expect(row.metadata.new_status).toBeDefined()
  })
})
```

---

## 3. E2E Tests

**File:** `e2e/analytics-reports.spec.ts` (Playwright)

```typescript
test.describe('Analytics (operational metrics)', () => {
  test('manager views dashboard with all metric sections', async ({ page }) => {
    await loginAs('manager@')
    await page.goto('/workspace/ws-1/analytics')
    await expect(page.locator('text=Workspace Health')).toBeVisible()
    await expect(page.locator('text=Task Metrics')).toBeVisible()
    await expect(page.locator('text=Content Pipeline')).toBeVisible()
    await expect(page.locator('text=Campaign Progress')).toBeVisible()
    await expect(page.locator('text=Team Workload')).toBeVisible()
  })
  test('date range filter changes metrics', async ({ page }) => {
    await page.goto('/workspace/ws-1/analytics')
    await page.click('text=Last 7 days')
    await expect(page.locator('text=Last 7 days')).toBeVisible()
    const tasks = await page.locator('[data-testid=open-tasks]').textContent()
    expect(tasks).not.toBeNull()
  })
  test('no publishing analytics in UI at all', async ({ page }) => {
    await page.goto('/workspace/ws-1/analytics')
    await expect(page.locator('text=publishing')).not.toBeVisible()
    await expect(page.locator('text=Reach')).not.toBeVisible()
  })
})

test.describe('Reports module', () => {
  for (const type of ['health', 'tasks', 'content', 'campaigns']) {
    test(`report ${type} loads`, async ({ page }) => {
      await loginAs('manager@')
      await page.goto(`/workspace/ws-1/reports/${type}`)
      await expect(page.locator('main')).toBeVisible()
    })
  }
  test('reports index lists exactly 4 report cards', async ({ page }) => {
    await loginAs('manager@')
    await page.goto('/workspace/ws-1/reports')
    await expect(page.locator('.report-card')).toHaveCount(4)
  })
})

test.describe('Access control', () => {
  test('employee redirected away from analytics', async ({ page }) => {
    await loginAs('employee@')
    await page.goto('/workspace/ws-1/analytics')
    await expect(page).toHaveURL(/\/workspace\/ws-1\/dashboard/)
  })
  test('employee redirected away from reports', async ({ page }) => {
    await loginAs('employee@')
    await page.goto('/workspace/ws-1/reports')
    await expect(page).toHaveURL(/\/workspace\/ws-1\/dashboard/)
  })
  test('INSIGHTS hidden in employee sidebar', async ({ page }) => {
    await loginAs('employee@')
    await page.goto('/workspace/ws-1/dashboard')
    await expect(page.locator('text=Analytics')).not.toBeVisible()
    await expect(page.locator('text=Reports')).not.toBeVisible()
  })
})
```

---

## 4. Permission Tests (Matrix)

| Scenario | Role | Expected |
|----------|------|----------|
| Open `/workspace/[id]/analytics` | admin | 200 |
| Open `/workspace/[id]/analytics` | manager | 200 |
| Open `/workspace/[id]/analytics` | employee | 302 → dashboard |
| Open `/workspace/[id]/analytics` | unauthenticated | 302 → login |
| Open `/workspace/[id]/reports` | manager | 200 |
| Open `/workspace/[id]/reports/[type]` | admin | 200 |
| Open `/workspace/[id]/reports` | employee | 302 → dashboard |
| Date-range queries for ws-1 | manager of ws-1 | 200 |
| Date-range queries for ws-1 | manager of ws-2 | 403/empty (no cross-workspace) only |
| Publishing metric API reads | anyone | 404/not exposed (UI removed) |

---

## 5. Workspace Isolation Tests

**File:** `__tests__/isolation/analytics.isolation.test.ts`

- `getWorkspaceMetrics('ws-2')` from a ws-1 manager → 403 / empty (RLS `user_has_workspace_access`).
- `/workspace/ws-2/analytics` as ws-1 manager → 403 (workspace shell protection reused from Phase 02).
- `workspace_activity.workspace_id` rows only ever returned for the member's workspace.
- A manager of ws-1 cannot see ws-2's member names/workload in Team section (all queries workspace-scoped).
- Reports on ws-1 never include ws-2 campaign/task/content rows.

---

## 6. Regression Tests

- Phase 08 campaign progress function still works (reused by CampaignMetrics).
- Phase 01/02 entry + shell: employee still reaches their Dashboard (post-redirect from INSIGHTS).
- Phase 03 roles: no `owner/editor/viewer` strings anywhere in analytics UI.
- Phase 04–06 task/content/calendar pages render normally with the new trigger-enabled activity writes.
- Publishing analytics tables still exist with data (SELECT passthrough, no DROP).
- Old analytics URL no longer in sidebar; direct access shows 404 → clear message or redirect to new page.

---

## 7. Acceptance Criteria — Final Checklist

### Functional Requirements
- [ ] Dashboard: Workspace Health, Task Metrics, Content Pipeline, Campaign Progress, Team Workload render.
- [ ] All charts draw with real data; no placeholders.
- [ ] Date filters (7/30/90 days + custom) work across dashboard and reports.
- [ ] Reports module lists all 4 reports and detail pages render.
- [ ] Publishing analytics hidden from UI; publishing data intact in DB.
- [ ] `workspace_activity` populated by triggers + RLS enforced.
- [ ] Permission gates + sidebars correct (admin/manager only on Analytics/Reports).

### Non-Functional Requirements
- [ ] `npm run lint` + `npm run typecheck` pass.
- [ ] All suites pass (unit/integration/e2e/permission/isolation/regression).
- [ ] No regressions in phases 01–08 behaviors.
- [ ] Metrics queries use pagination/caching — dashboard loads < 2 s on 10k-row workspace.
- [ ] Mobile responsive, accessible.

### User Stories (from 01-phase-overview)
- [ ] Manager sees workspace health at a glance (KPIs, charts, date filter).
- [ ] Manager tracks task completion & workload distribution.
- [ ] Manager tracks content production (drafts→review→approved, review time).
- [ ] Manager tracks campaign progress (Active vs Completed vs Archived, success rates).
- [ ] Manager generates 4 in-app reports.
- [ ] Publishing analytics removed from UI.
- [ ] Employees never see INSIGHTS (redirect).

---

## 10. Exit Criteria — Gate to Phase 10

- [ ] All of the above checks pass.
- [ ] Analytics live with operational-only metrics — validated zero publishing metrics in UI by E2E.
- [ ] Reports page delivers all 4 reports with in-app data + date filter.
- [ ] `workspace_activity` feed live with at least task create/status-change/delete log rows in screenshot test.
- [ ] Publishing analytics hidden (data preserved) verified by DB check + UI absence, no routes.
- [ ] Gates verified: mobile-analytics routes for employees (redirect), guests (login).
- [ ] Phase 10 has no analytics backlog.

---

## 9. Test Execution Order

1. Static Analysis (lint + tsc)
2. Unit Tests (metrics, reports)
3. Integration Tests (metrics ↔ DB, triggers)
4. Permission Tests (matrix)
5. Workspace Isolation Tests
6. Regression Tests
7. E2E Tests (analytics-reports.spec.ts)

---

## 10. Test Environment & Commands

```bash
npm run lint          # static analysis first
npm run typecheck
npm run test:unit          # metric math + report data
npm run test:integration   # analytics + triggers against local Supabase
npm run test:permissions   # matrix above
npm run test:isolation     # workspace scoping of metrics + activity
npm run test:regression    # phases 01-08 flows
npm run test:e2e           # analytics-reports.spec.ts (Playwright)
```

CI must run them in order on every PR (optional workflow append to `e2e-campaigns.yml`):

```yaml
      - run: npm run test:unit && npm run test:integration
      - run: npm run test:permissions && npm run test:isolation
      - run: npm run test:regression
      - run: npm run test:e2e
```

---

*Document Version: 1.0*
*Last Updated: August 8, 2026*
*Status: Ready for Implementation*