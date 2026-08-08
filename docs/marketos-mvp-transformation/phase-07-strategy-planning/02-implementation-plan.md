# Phase 07 — Strategy + Planning — Implementation Plan

---

## Overview

This phase strengthens the **Strategic Workflow** — **SWOT → Strategy → Planning → Execution (Tasks / Content / Campaigns)** — without rebuilding any module. SWOT (2x2 board, AI generation) is already fully implemented and is **not rebuilt** here.

**Guiding rules for this phase:**
- SWOT → Strategy generation already works (`generateStrategyFromSwot()`); this phase only hardens it.
- Planning is reoriented to **marketing planning** (not just content planning).
- Planning items create Tasks and Content via dedicated actions ("Create Task from Planning Item", "Create Content from Planning Item").
- `planning_documents` gain `strategy_id` + `strategy_context`; `planning_items` gain `task_id` / `content_id`.
- All modules remain workspace-scoped; routes live under `/workspace/[id]/...` per the workspace shell.
- Publishing/scheduling remains out of scope and DEFERRED — no publishing routes are ever added.

---

## 1. Frontend Changes

### Routes
| Route | Component | File | Notes |
|-------|-----------|------|-------|
| `/workspace/[id]/strategy` | Strategy Page | existing `strategy` page relocated into workspace shell | MODIFY — "Create planning doc" button |
| `/workspace/[id]/planning` | Planning Page | existing `planning` page relocated into workspace shell | MODIFY — execution buttons, strategy context panel |
| `/workspace/[id]/swot` | SWOT Page | existing `swot` page relocated into workspace shell | MODIFY — link-out to strategy (no rebuild) |

### Pages
| Page | Change | Notes |
|------|--------|-------|
| Strategy page | MODIFY | Strategy → Planning button; strategy_context preview on planning docs |
| Planning page | MODIFY | Item rows get "Create Task" / "Create Content" actions |
| Planning document detail | MODIFY | Header shows linked strategy + strategy_context |

### Components
| Component | File | Change |
|-----------|------|--------|
| `StrategyToPlanningButton` | `src/components/strategy/StrategyToPlanningButton.tsx` | NEW — creates planning document prefilled with strategy context |
| `PlanningToTaskButton` | `src/components/planning/PlanningToTaskButton.tsx` | NEW — creates task from planning item |
| `PlanningToContentButton` | `src/components/planning/PlanningToContentButton.tsx` | NEW — creates content brief from planning item |
| `PlanningItemCard` | `src/components/planning/PlanningItemCard.tsx` | MODIFY — shows linked task/content chips + action buttons |

### Navigation
```
STRATEGY & PLANNING
├── SWOT
├── Strategy
└── Planning
```
(unchanged names; pages served from workspace shell)

---

## 2. Backend Changes

### Server Actions (`src/lib/actions/planning.ts` — MODIFY)

| Action | Change | Permission |
|--------|--------|-----------|
| `createPlanningDocument()` | MODIFY — accept `strategyId` + `strategyContext` | manager, admin |
| `updatePlanningDocument()` | MODIFY — sync strategy_context | manager, admin |
| `createTaskFromPlanningItem()` | NEW — see below | manager, admin |
| `createContentFromPlanningItem()` | NEW — see below | manager, admin |

For task creation, reuse existing user role model — an Employee cannot create tasks (owned by Manager/Admin).

---

## 3. Database Changes

### Modified Tables

```sql
-- planning_documents: strategy context
ALTER TABLE public.planning_documents
  ADD COLUMN IF NOT EXISTS strategy_id UUID REFERENCES public.strategy(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS strategy_context JSONB;

-- planning_items: execution links
ALTER TABLE public.planning_items
  ADD COLUMN IF NOT EXISTS task_id UUID REFERENCES public.tasks(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS content_id UUID REFERENCES public.content(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS planning_documents_strategy_idx
  ON public.planning_documents (strategy_id);
CREATE INDEX IF NOT EXISTS planning_items_task_idx
  ON public.planning_items (task_id);
CREATE INDEX IF NOT EXISTS planning_items_content_idx
  ON public.planning_items (content_id);
```

**Workflow integrity:** links are optional (`ON DELETE SET NULL`). Deleting a strategy/task/content never hard-deletes planning records — the link is simply cleared.

---

## 4. Permission Matrix

| Action | Admin | Manager | Employee | Unauthenticated |
|--------|-------|---------|----------|-----------------|
| View SWOT / Strategy / Planning workspace | ✅ | ✅ | ✅ | ❌ |
| Create planning document | ✅ | ✅ | ❌ | ❌ |
| Create planning document from Strategy | ✅ | ✅ | ❌ | ❌ |
| Create Task from planning item | ✅ | ✅ | ❌ | ❌ |
| Create Content from planning item | ✅ | ✅ | ❌ | ❌ |
| Link planning item ↔ task/content | ✅ | ✅ | ❌ | ❌ |
| Edit/delete own content (assigned) | ✅ | ✅ | ✅ (assigned items only) | ❌ |
| View strategy documents | ✅ | ✅ | ✅ | ❌ |
| Generate strategy from SWOT (AI) | ✅ | ✅ | ❌ | ❌ |
| Access other workspace data | Admin across owned workspaces | ❌ own only | ❌ assigned only | ❌ |

**Employee:** sees only tasks/content they are assigned to; cannot trigger AI strategy-generation (requires manager).

---

## 5. Data Flow

```
SWOT (unchanged) → generateStrategyFromSwot() → Strategy document
   ↓
Strategy document → StrategyToPlanningButton → planning_documents
   (strategy_id + strategy_context attached)
   ↓
planning_items (marketing plan; reoriented, not content-only)
   ↓
PlanningToTaskButton      → tasks table        (tasks.planning_item_id → planning_items.id)
PlanningToContentButton  → content table       (content.planning_item_id → planning_items.id)
```

Example server action:

```typescript
// src/lib/actions/planning-execution.ts (NEW)
export async function createTaskFromPlanningItem(planningItemId: string, workspaceId: string) {
  const item = await db.planningItems.findUnique({
    where: { id: planningItemId, workspace_id: workspaceId },
  })
  const task = await db.tasks.create({
    data: {
      title: `[Plan] ${item.title}`,
      description: item.notes ?? '',
      workspace_id: workspaceId,
      planning_item_id: item.id,
      status: 'todo',
    },
  })
  return task
}

export async function createContentFromPlanningItem(planningItemId: string, workspaceId: string) {
  const item = await db.planningItems.findUnique({ where: { id: planningItemId } })
  const content = await db.content.create({
    data: {
      title: item.title,
      workspace_id: workspaceId,
      planning_item_id: item.id,
      status: 'draft',
    },
  })
  return content
}
```

---

## 6. Files Likely Affected

| File | Change | Reason |
|------|--------|--------|
| `src/lib/actions/swot.ts` | MODIFY (minor) | Ensure `generateStrategyFromSWOT` robust, no rebuild |
| `src/lib/actions/strategy.ts` | MODIFY | Create planning from strategy |
| `src/lib/actions/planning.ts` | MODIFY | Execution actions + strategy context |
| `src/app/(dashboard)/strategy/page.tsx` | MODIFY | Workspace-scoped route, planning button |
| `src/app/(dashboard)/planning/page.tsx` | MODIFY | Workspace-scoped route, actions |
| `src/app/(dashboard)/swot/page.tsx` | MODIFY | Only planning nav / workspace shell |

## 7. Files To Create

| File | Description |
|------|-------------|
| `src/lib/actions/planning-execution.ts` | Execution utilities (create task/content from planning) |
| `src/components/planning/PlanningToTaskButton.tsx` | Action button |
| `src/components/planning/PlanningToContentButton.tsx` | Action button |
| `src/components/strategy/StrategyToPlanningButton.tsx` | Action button |

## 8. Files To Remove

**None** — SWOT is reused unchanged; no files deleted.

---

## 9. Exit Gate — Gate to Next Phase

**Gate to Phase 08 & 09:** Phase 07 must be complete (planning → tasks/content creation works end-to-end) before Phase 08 (Campaigns) and Phase 09 (Analytics) may view planning-originated executions.

- [ ] `strategy_id` + `strategy_context` live on `planning_documents`.
- [ ] `task_id` / `content_id` live on `planning_items`.
- [ ] "Create Task from Planning Item" and "Create Content from Planning Item" actions work and link back.
- [ ] SWOT unchanged (no rebuild); AI generation still passes tests.
- [ ] Planning-oriented to marketing planning (no content-only labels).
- [ ] Permission matrix enforced; workspace isolation verified.
- [ ] All phases 01–06 regression tests pass.

---

## 10. Migration / Compatibility Considerations

- **No data migration needed** — all new columns are nullable additive.
- Existing planning documents continue to work without `strategy_id`.
- Rollback is a drop of the new columns (no data loss).

> No feature flag required since all changes are additive; both `strategy_id` and execution links are `SET NULL`-safe.

---

## 11. Testing Plan (summary — details in `03-testing-and-acceptance.md`)

- **Unit:** planning-execution utilities, strategy context serialization.
- **Integration:** SWOT → Strategy → Planning → execution end-to-end; coexistence with Phase 06 calendar events.
- **E2E:** create task / content from planning item flows.
- **Permission:** full matrix above.
- **Workspace isolation:** no cross-workspace strategy/planning leakage.
- **Regression:** SWOT unchanged; planning/strategy/SWOT existing features unaffected.

---

## 12. Acceptance Criteria (checklists in `03-testing-and-acceptance.md`)

- Planning docs carry strategy context; planning items link to executed task/content.
- Buttons create Task/Content from planning items; source stays linked.
- Strategic workflow traceable end-to-end (SWOT → Strategy → Planning → Task/Content).
- Permission matrix enforced; workspace isolation intact.
- No publishing routes appear.

---

*Document Version: 1.0*
*Last Updated: August 8, 2026*
*Status: Ready for Implementation*