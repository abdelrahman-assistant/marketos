# Phase 08 — Campaigns + Media — Testing and Acceptance

---

## 1. Unit Tests

**File:** `__tests__/campaigns/status-workflow.test.ts`

```typescript
import { canTransition, CAMPAIGN_STATUS_FLOW } from '@/lib/actions/campaign'
import { calculateCampaignProgress, kpiCompletion } from '@/lib/analytics/metrics'
import { hasPermission } from '@/lib/permissions'

describe('Campaign Status Workflow', () => {
  it('planning can go active', () => {
    expect(canTransition('planning', 'active')).toBe(true)
  })
  it('active can go completed', () => {
    expect(canTransition('active', 'completed')).toBe(true)
  })
  it('completed can go archived', () => {
    expect(canTransition('completed', 'archived')).toBe(true)
  })
  it('archived is terminal (no re-entry)', () => {
    expect(canTransition('archived', 'planning')).toBe(false)
    expect(canTransition('archived', 'active')).toBe(false)
  })
  it('planning can skip to completed (allowed)', () => {
    expect(canTransition('planning', 'completed')).toBe(true)
  })
  it('invalid target rejected', () => {
    expect(canTransition('active', 'planning')).toBe(false)
  })
})

describe('Campaign Progress (derived from tasks)', () => {
  it('progress = done / total tasks', () => {
    expect(calculateCampaignProgress(8, 10)).toBe(80)
  })
  it('no tasks -> 0% progress', () => {
    expect(calculateCampaignProgress(0, 0)).toBe(0)
  })
})

describe('KPI completion', () => {
  it('computes percent of target', () => {
    expect(computeKpiCompletion({ current: 50, target: 200 })).toBe(25)
  })
})

describe('Campaign + Media Permissions', () => {
  it('manager can create campaign', () => {
    expect(hasPermission('manager', 'campaigns:create')).toBe(true)
  })
  it('employee cannot create campaign', () => {
    expect(hasPermission('employee', 'campaigns:create')).toBe(false)
  })
  it('manager cannot delete campaign (admin only)', () => {
    expect(hasPermission('manager', 'campaigns:delete')).toBe(false)
  })
  it('employee can view media + campaigns', () => {
    expect(hasPermission('employee', 'media:view')).toBe(true)
    expect(hasPermission('employee', 'campaigns:view')).toBe(true)
  })
  it('employee can upload media but not delete any', () => {
    expect(hasPermission('employee', 'media:upload')).toBe(true)
    expect(hasPermission('employee', 'media:delete:any')).toBe(false)
  })
})
```

**File:** `__tests__/media/search-filter.test.ts`

```typescript
import { filterMedia, searchMedia } from '@/lib/actions/media'

describe('Media Search & Filters', () => {
  it('finds by name fragment', () => {
    expect(searchMedia('launch', mediaFixture).length).toBeGreaterThan(0)
  })
  it('filters by type', () => {
    expect(filterByType('image', mediaFixture).every(m => m.type === 'image')).toBe(true)
  })
  it('filters by tag', () => {
    expect(filterByTag('hero', mediaFixture).every(m => m.tags.includes('hero'))).toBe(true)
  })
  it('filters by campaign', () => {
    expect(filterByCampaign('campaign-1', mediaFixture).every(m => m.campaign_id === 'campaign-1')).toBe(true)
  })
  it('empty tags never null/undefined', () => {
    expect(mediaFixture[0].tags ?? []).toEqual([])
  })
})
```

---

## 2. Integration Tests

**File:** `__tests__/integration/campaigns-media.test.ts`

```typescript
import { createCampaign, setCampaignStatus } from '@/lib/actions/campaign'
import { uploadMedia, linkMediaToCampaign } from '@/lib/actions/media'
import { getCalendarEvents } from '@/lib/actions/calendar'

describe('Campaign <-> Tasks/Content Integration', () => {
  it('tasks linked to campaign return in CampaignTasks', async () => {
    const tasks = await getCampaignTasks('campaign-1', 'ws-1', { role: 'manager' })
    expect(tasks.every(t => t.campaign_id === 'campaign-1')).toBe(true)
  })

  it('content linked to campaign returns in CampaignContent', async () => {
    const content = await getCampaignContent('campaign-1', 'ws-1', { role: 'manager' })
    expect(content.every(c => c.campaign_id === 'campaign-1')).toBe(true)
  })

  it('employee sees only assigned tasks inside campaign', async () => {
    const tasks = await getCampaignTasks('campaign-1', 'ws-1', { role: 'employee', userId: 'user-9' })
    expect(tasks.every(t => t.assignee_id === 'user-9')).toBe(true)
  })
})

describe('Calendar Milestones for Campaigns', () => {
  it('start & end dates appear as read-only milestone events', async () => {
    const events = await getCalendarEvents('ws-1', '2026-08-01', '2026-12-31')
    const milestone = events.find(e => e.entity === 'campaign' && e.id === 'campaign-1')
    expect(milestone?.label).toBe('Campaign: Launch Q4')
    expect(milestone?.dates.start).toBe('2026-10-01')
    expect(milestone?.dates.end).toBe('2026-12-15')
  })
})

describe('Media <-> Campaign Integration', () => {
  it('links media to a campaign', async () => {
    const res = await linkMediaToCampaign('media-1', 'campaign-1', 'ws-1')
    expect(res.success).toBe(true)
    expect(res.data?.campaign_id).toBe('campaign-1')
  })

  it('unlinking sets campaign_id to null (no hard delete)', async () => {
    const res = await linkMediaToCampaign('media-1', null, 'ws-1')
    expect(res.data?.campaign_id).toBeNull()
  })
})
```

---

## 3. E2E Tests

**File:** `e2e/campaigns-media.spec.ts` (Playwright)

```typescript
test.describe('Campaigns first-class module', () => {
  test('manager creates a campaign and reaches Planning -> Active', async ({ page }) => {
    await login(page, 'manager@example.com')
    await page.goto('/workspace/ws-1/campaigns')
    await page.click('text=New Campaign')
    await page.fill('input[name="name"]', 'Q4 Product Launch')
    await page.fill('input[name="goal"]', 'Launch product to market')
    await page.fill('input[name="start_date"]', '2026-10-01')
    await page.fill('input[name="end_date"]', '2026-12-15')
    await page.click('button:has-text("Create Campaign")')
    await expect(page.locator('text=Q4 Product Launch')).toBeVisible()
    // status flow
    await page.click('button:has-text("Mark Active")')
    await expect(page.locator('text=Active')).toBeVisible()
  })

  test('employee cannot create a campaign', async ({ page }) => {
    await loginAs('employee@')
    await page.goto('/workspace/ws-1/campaigns')
    await expect(page.locator('button:has-text("New Campaign")')).not.toBeVisible()
  })

  test('archived campaign cannot revert (UI blocked)', async ({ page }) => {
    await loginAs('manager@')
    await page.goto('/workspace/ws-1/campaigns/campaign-3') // archived
    await expect(page.locator('button:has-text("Mark Planning")')).not.toBeVisible()
  })
})

test.describe('Campaign calendar milestones', () => {
  test('campaign dates appear in the Marketing Calendar', async ({ page }) => {
    await loginAs('employee@')
    await page.goto('/workspace/ws-1/calendar')
    await expect(page.locator('text=Campaign: Q4 Product Launch')).toBeVisible()
  })
})

test.describe('Media search & filters', () => {
  test('search finds an asset by name', async ({ page }) => {
    await loginAs('employee@')
    await page.goto('/workspace/ws-1/media')
    await page.fill('input[placeholder="Search media"]', 'hero')
    await expect(page.locator('text=hero-banner.png')).toBeVisible()
  })
  test('filter by campaign shows only linked assets', async ({ page }) => {
    await loginAs('employee@')
    await page.goto('/workspace/ws-1/media')
    await page.selectOption('select[name="campaign"]', 'campaign-1')
    await expect(page.locator('.media-card').first()).toBeVisible()
  })
  test('employee can download own-uploaded media and see all assets', async ({ page }) => {
    await loginAs('employee@')
    await page.goto('/workspace/ws-1/media')
    await expect(page.locator('.media-card')).toHaveCount(3) // workspace-scoped only
  })
})
```

---

## 4. Permission Tests (Matrix)

| Scenario | Role | Expected |
|----------|------|----------|
| View Campaign list | admin / manager / employee | ✅ |
| View Campaign detail (KPIs) | admin / manager / employee | ✅ |
| Create Campaign | admin | ✅ |
| Create Campaign | manager | ✅ |
| Create Campaign | employee | ❌ (button hidden + server 403) |
| Edit Campaign / KPIs | manager | ✅ |
| Change status (Planning→Active…) | manager | ✅ |
| Change status | employee | ❌ |
| Delete Campaign | admin | ✅ |
| Delete Campaign | manager | ❌ |
| View Media library | admin / manager / employee | ✅ |
| Search / Filter media | admin / manager / employee | ✅ |
| Upload Media | admin / manager / employee | ✅ |
| Delete own media | employee | ✅ |
| Delete any media | employee | ❌ |
| Delete any media | manager | ✅ |
| Edit media tags / campaign link | employee | ❌ |
| View campaign tasks (any) | employee | ❌ (own only) |
| Publish / Schedule | anyone | ❌ (deferred) |

---

## 5. Workspace Isolation Tests

**File:** `__tests__/isolation/campaigns-media.isolation.test.ts`

- Campaign rows are always filtered by `workspace_id` end-to-end (action + DB + RLS).
- `getCampaigns('ws-2')` from a `ws-1` member → empty list / 403, never rows from ws-2.
- `getCampaignById('campaign-@ws-2')` from a ws-1 member → denied (RLS `user_has_workspace_access`).
- Update/delete of ws-2 campaign from ws-1 member → rejected (no side effects).
- Media `workspace_id` isolation preserved after adding `tags` and `campaign_id` (no leaking across workspaces).
- Media of ws-1 assigned `campaign_id` of a ws-2 campaign → blocked by FK + validation in the link action.

---

## 6. Regression Tests

- Phase 04 tasks unaffected by new `campaign_id` column (nullable, existing flows).
- Phase 05 content `getCampaignPostCounts()` still works alongside new filters.
- Phase 06 calendar still shows task/content events — campaign milestones are additive.
- Phase 07 planning page no longer hosts campaign CRUD but legacy planning item flows intact.
- Media grid still loads; all old paths to `MediaBrowser`, `MediaGrid`, `MediaUpload` resolve.
- Sidebar groups unchanged; all old sidebar routes still navigate.

---

## 7. Acceptance Criteria — Final Checklist

### Functional Requirements
- [ ] Campaigns module linked in WORK navigation.
- [ ] List page: filters (status, priority) and sorting functional.
- [ ] Detail page shows name, goal, dates, status, description, color, KPIs, tasks, content, progress.
- [ ] Workflow: Planning → Active → Completed → Archived; invalid transitions blocked (UI + server).
- [ ] Campaign milestones appear in Calendar (start + end dates, read-only).
- [ ] Media search (name) and filters (type, tags, campaign) functional.
- [ ] Media tags editable; media linked to campaigns; media upload still works.
- [ ] All permission + isolation checks enforced.

### Non-Functional Requirements
- [ ] `npm run lint` and `npm run typecheck` pass.
- [ ] Unit, integration, permission, isolation, regression, E2E pass.
- [ ] No regressions in Phases 01–07 behavior.
- [ ] Mobile responsive; accessible; no perf regression (paginated lists).

### User Stories (from 01-phase-overview)
- [ ] Manager sees all campaigns in one place, filters/sorts, status at a glance.
- [ ] Manager views campaign details (KPIs, tasks, content).
- [ ] Manager creates campaigns and transitions statuses.
- [ ] User/Employee sees campaign milestones in the calendar.
- [ ] User/Employee finds media with search + filtering.

---

## 10. Exit Criteria — Gate to Phase 09

- [ ] All of the above checks pass.
- [ ] Campaigns first-class (routes, navigation, CRUD, workflow) verified by E2E.
- [ ] Calendar milestones verified (start + end date visibility).
- [ ] Media search/filter/tags/campaign-link verified.
- [ ] Isolation verified (campaign/media never leak across workspaces).
- [ ] Publishing/scheduling not surfaced anywhere (explicitly deferred).
- [ ] Phase 09 dependencies (campaign metrics source) verified — campaign progress feedable to analytics.

---

## 9. Test Execution Order

1. Static Analysis (lint + tsc)
2. Unit Tests
3. Integration Tests
4. Permission Tests
5. Workspace Isolation Tests
6. Regression Tests
7. E2E Tests

---

## 10. Test Environment & Commands

```bash
npm run lint          # static analysis first
npm run typecheck
npm run test:unit         # status workflow, KPI math, media search/filters
npm run test:integration  # campaign->task/content/calendar, media->campaign
npm run test:permissions  # matrix above
npm run test:isolation    # campaign/media workspace scoping
npm run test:regression   # phases 01-07 flows
npm run test:e2e          # campaigns-media.spec.ts (Playwright against local build)
```

CI must run them in this order on every PR (optional `e2e.yml`:

```yaml
# .github/workflows/e2e-campaigns.yml
jobs:
  e2e:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20 }
      - run: npm ci
      - run: npm run lint && npm run typecheck
      - run: npm run test:unit && npm run test:integration
      - run: npm run test:permissions && npm run test:isolation
      - run: npm run test:regression
      - run: npm run build
      - run: npm run test:e2e
```

---

*Document Version: 1.0*
*Last Updated: August 8, 2026*
*Status: Ready for Implementation*