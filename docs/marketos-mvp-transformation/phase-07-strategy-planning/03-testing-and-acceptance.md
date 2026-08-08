# Phase 07 — Strategy + Planning — Testing and Acceptance

---

## 1. Unit Tests

**File:** `__tests__/strategy/planning-execution.test.ts`

```typescript
import { createTaskFromPlanningItem, createContentFromPlanningItem } from '@/lib/actions/planning-execution'

describe('Planning → Execution Utilities', () => {
  it('creates a task linked back to planning item', async () => {
    const task = await createTaskFromPlanningItem('item-1', 'ws-1')
    expect(task.planning_item_id).toBe('item-1')
    expect(task.status).toBe('todo')
  })

  it('creates a content brief linked back to planning item', async () => {
    const content = await createContentFromPlanningItem('item-1', 'ws-1')
    expect(content.planning_item_id).toBe('item-1')
    expect(content.status).toBe('draft')
  })

  it('rejects non-existent planning item (workspace-scoped lookup)', async () => {
    await expect(createTaskFromPlanningItem('nope', 'ws-1')).rejects.toThrow()
  })
})
```

---

## 2. Integration Tests

**File:** `__tests__/integration/strategy-workflow.test.ts`

```typescript
import { generateStrategyFromSWOT } from '@/lib/actions/swot'
import { createPlanningDocument } from '@/lib/actions/planning'
import { createTaskFromPlanningItem, createContentFromPlanningItem } from '@/lib/actions/planning-execution'

describe('SWOT → Strategy → Planning → Execution', () => {
  it('generates strategy from SWOT (AI) robustly', async () => {
    const strategy = await generateStrategyFromSWOT('ws-1', 'swot-1')
    expect(strategy).toBeDefined()
  })

  it('planning doc links strategy_id + strategy_context', async () => {
    const doc = await createPlanningDocument('ws-1', {
      title: 'Q4 marketing plan',
      strategyId: 'strategy-1',
      strategyContext: { goals: ['grow reach 20%'] },
    })
    expect(doc.strategy_id).toBe('strategy-1')
    expect(doc.strategy_context).toEqual({ goals: ['grow reach 20%'] })
  })

  it('planning item → task + content and back-link', async () => {
    const task = await createTaskFromPlanningItem('item-1', 'ws-1')
    const content = await createContentFromPlanningItem('item-1', 'ws-1')
    const item = await getPlanningItem('item-1')
    expect(item.task_id).toBe(task.id)
    expect(item.content_id).toBe(content.id)
  })
})
```

---

## 3. E2E Tests

**File:** `e2e/strategy-workflow.spec.ts` (Playwright)

```typescript
test.describe('Strategic Workflow', () => {
  test('manager generates strategy from SWOT', async ({ page }) => {
    await login(page, 'manager@example.com')
    await page.goto('/workspace/ws-1/swot')
    await page.click('text=Generate Strategy')
    await expect(page).toHaveURL(/\/workspace\/ws-1\/strategy/)
  })

  test('manager creates planning doc from strategy', async ({ page }) => {
    await login(page, 'manager@example.com')
    await page.goto('/workspace/ws-1/strategy')
    await page.click('text=Create Planning Document')
    await expect(page.locator('text=Strategy context')).toBeVisible()
  })

  test('manager creates task and content from planning item', async ({ page }) => {
    await login(page, 'manager@example.com')
    await page.goto('/workspace/ws-1/planning')
    await page.click('button:has-text("Create Task")')
    await expect(page.locator('text=Task created')).toBeVisible()
    await page.click('button:has-text("Create Content")')
    await expect(page.locator('text=Content created')).toBeVisible()
  })

  test('employee cannot access execution buttons', async ({ page }) => {
    await login(page, 'employee@example.com')
    await page.goto('/workspace/ws-1/planning')
    await expect(page.locator('button:has-text("Create Task")')).not.toBeVisible()
  })
})
```

---

## 4. Permission Tests (Matrix)

| Scenario | Role | Expected |
|----------|------|----------|
| View strategy / planning pages | admin / manager / employee | ✅ |
| Create planning document | manager / admin | ✅ |
| Create planning document | employee | ❌ |
| Create Task from planning item | manager / admin | ✅ |
| Create Task from planning item | employee | ❌ |
| Create Content from planning item | manager / admin | ✅ |
| Create Content from planning item | employee | ❌ |
| Generate strategy from SWOT (AI) | manager / admin | ✅ |
| Generate strategy from SWOT (AI) | employee | ❌ |
| Edit own assigned content (post-phase-05) | employee | ✅ (assigned only) |

---

## 5. Workspace Isolation Tests

**File:** `__tests__/isolation/strategy.isolation.test.ts`

- `planning_documents` for ws-1 never returned for ws-2 queries (RLS).
- `createTaskFromPlanningItem('item-ws2', 'ws-1')` fails — item not found in ws-1 scope.
- Strategy documents of ws-2 are invisible to ws-1 members.
- Employee of ws-1 cannot see ws-2 planning items in list or calendar (Phase 06 integration).

---

## 6. Regression Tests

- SWOT exists, 2x2 board renders, AI generation still passes tests (no rebuild).
- Existing planning pages render with new columns (backward compatible).
- Existing calendar integration (Phase 06) still shows planning milestones.
- Existing `content` workflow (Phase 05) unaffected.

---

## 7. Acceptance Criteria — Final Checklist

### Functional Requirements
- [ ] `planning_documents.strategy_id` + `strategy_context` exist and populate.
- [ ] `planning_items.task_id` + `content_id` exist and are set by execution actions.
- [ ] "Create Task from Planning Item" → task created + backlinked.
- [ ] "Create Content from Planning Item" → content created + backlinked.
- [ ] Strategy → Planning document creation prefills context.
- [ ] SWOT untouched (no new features/rebuild).
- [ ] Planning is marketing-oriented (no content-only framing).
- [ ] Permission matrix enforced; employee can only act on assigned work.

### Non-Functional Requirements
- [ ] Static analysis passes.
- [ ] All tests pass; no regressions in Phase 05 (Content), Phase 06 (Calendar).

### User Stories
- [ ] User generates strategy from SWOT ✓
- [ ] User creates planning doc from strategy (with context) ✓
- [ ] User creates task from planning item ✓
- [ ] User creates content from planning item ✓
- [ ] User traces work back to strategy ✓

---

## 8. Exit Criteria — Gate to Next Phase

**Gate to Phase 08 & 09:**
- [ ] All acceptance checks pass.
- [ ] Phase 07 workflow verified on a seeded copy of production data (no migration failures, additive columns only).
- [ ] SWOT tests unchanged & green (no regression).
- [ ] Workspace isolation verified across strategy/planning/execution.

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
npm run lint
npm run test:unit
npm run test:integration
npm run test:permissions
npm run test:isolation
npm run test:regression
npm run test:e2e
```

CI must run them in this order on every PR.

---

## 11. Success Criteria

Phase 07 complete when:
1. ✅ Static analysis passes
2. ✅ All test suites pass
3. ✅ All acceptance criteria met
4. ✅ No critical bugs
5. ✅ SWOT verified unchanged (regression suite)
6. ✅ Planning reoriented + execution backlinks confirmed end-to-end

---

*Document Version: 1.0*
*Last Updated: August 8, 2026*
*Status: Ready for Implementation*