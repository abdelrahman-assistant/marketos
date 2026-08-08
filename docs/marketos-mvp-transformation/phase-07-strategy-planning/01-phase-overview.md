# Phase 07 — Strategy + Planning

---

## Objective

Enhance the connections between **SWOT, Strategy, and Planning** modules to create a seamless strategic workflow that feeds into execution (Tasks, Content, Campaigns).

---

## Why This Phase Exists

### Current Problem
The current SWOT, Strategy, and Planning modules are **already well-implemented**, but:
1. **Weak connections** - SWOT → Strategy works, but Strategy → Planning is weak
2. **Missing workflow** - No clear path from Strategy to Planning to Execution
3. **Isolated modules** - Modules don't feel like part of a cohesive workflow
4. **Publishing dependency** - Planning is still tied to content planning/publishing

### Solution
Enhance the strategic workflow:
1. **SWOT → Strategy** - Already works, ensure it's robust
2. **Strategy → Planning** - Better connection, strategy context in planning
3. **Planning → Execution** - Planning items can create Tasks and Content
4. **Unified Experience** - Modules feel like part of a cohesive workflow
5. **Remove Publishing Dependency** - Planning is for marketing planning, not just content

---

## Current State

### What Exists Today

| Module | Status | Location | Notes |
|--------|--------|----------|-------|
| SWOT | ✅ Fully Implemented | `src/app/(dashboard)/swot/` | 2x2 board, AI generation |
| Strategy | ✅ Fully Implemented | `src/app/(dashboard)/strategy/` | Rich documents, templates |
| Planning | ✅ Fully Implemented | `src/app/(dashboard)/planning/` | Documents, items, calendar |
| SWOT → Strategy | ✅ Implemented | `generateStrategyFromSwot()` | AI-assisted |
| Strategy → Planning | ⚠️ Partial | Manual connection | Needs enhancement |
| Planning → Content | ✅ Implemented | `content_id` link | Existing |
| Planning → Calendar | ✅ Implemented | Date-based queries | Existing |

---

## Target State

### What Should Exist After This Phase

1. **Enhanced SWOT → Strategy**
   - Robust strategy generation from SWOT
   - Clear connection between SWOT cards and strategy sections
   - AI insights integrated into strategy

2. **Enhanced Strategy → Planning**
   - Strategy context available in Planning
   - Planning documents can be created from Strategy
   - Strategy goals feed into Planning items

3. **Enhanced Planning → Execution**
   - Planning items can create Tasks
   - Planning items can create Content briefs
   - Planning items can link to Campaigns
   - Clear path from Planning to work

4. **Unified Strategic Workflow**
   - SWOT → Strategy → Planning → Execution (Tasks/Content/Campaigns)
   - Modules feel connected
   - Data flows between modules

5. **Planning Reorientation**
   - Planning is for **marketing planning**, not just content
   - Planning items represent marketing work, not just posts
   - Planning feeds into execution workflow

---

## Scope

### Included in Phase 07

| Item | Description | Type |
|------|-------------|------|
| SWOT → Strategy Enhancement | Improve connection | MODIFY |
| Strategy → Planning Connection | Better integration | NEW |
| Planning → Tasks | Create tasks from planning | NEW |
| Planning → Content | Create content from planning | NEW |
| Planning → Campaigns | Link to campaigns | NEW |
| Planning UI Updates | Update for new workflow | MODIFY |
| Strategy UI Updates | Update for new workflow | MODIFY |
| Navigation Updates | Reflect strategic workflow | MODIFY |

### Out of Scope

| Item | Description | Why |
|------|-------------|-----|
| New Strategic Features | SWOT insights, etc. | DEFER (nice-to-have) |
| Advanced Planning | Gantt charts, dependencies | DEFER (nice-to-have) |
| Strategy Templates | More templates | DEFER (nice-to-have) |

---

## Dependencies

### Required Before This Phase
- Phase 01 (Workspace Entry) - Entry flow must be complete
- Phase 02 (Workspace Shell) - Workspace layout must exist
- Phase 03 (Team Roles) - Role model must be implemented

### Can Run in Parallel With
- Phase 04 (Tasks) - Can start if Phase 03 is complete
- Phase 05 (Content) - Can start if Phase 03 is complete
- Phase 06 (Calendar) - Can start if Phase 04 and 05 are complete
- Phase 08 (Campaigns) - Can start if Phase 04 and 05 are complete

### Blocks Next Phase
- Phase 09 (Analytics) can use strategic data

---

## Risks

### Technical Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Breaking existing modules | Medium | Test thoroughly, maintain backward compatibility |
| Complex workflow connections | Medium | Keep connections simple and optional |
| Data consistency issues | Medium | Use transactions for related operations |

### Product Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Workflow feels forced | Medium | Keep connections optional, don't require |
| Users confused by new connections | Medium | Clear UI, onboarding hints |

---

## Definition of Done

### Functional Requirements
- [ ] SWOT → Strategy generation works robustly
- [ ] Strategy → Planning connection works (strategy context in planning)
- [ ] Planning → Tasks works (create tasks from planning items)
- [ ] Planning → Content works (create content from planning items)
- [ ] Planning → Campaigns works (link planning items to campaigns)
- [ ] Strategic workflow feels cohesive (SWOT → Strategy → Planning → Execution)
- [ ] Planning is reoriented toward marketing planning (not just content)
- [ ] All existing SWOT/Strategy/Planning functionality still works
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
1. **As a User, I want to generate a strategy from my SWOT so I can turn insights into direction**
   - [ ] I can generate a strategy from SWOT
   - [ ] The strategy includes SWOT insights
   - [ ] The strategy is ready for further development

2. **As a User, I want to create a planning document from my strategy so I can turn direction into action**
   - [ ] I can create a planning document from a strategy
   - [ ] The planning document includes strategy context
   - [ ] Strategy goals are available in planning

3. **As a User, I want to create tasks from planning items so I can execute the plan**
   - [ ] I can create a task from a planning item
   - [ ] The task is linked to the planning item
   - [ ] The task includes planning context

4. **As a User, I want to create content from planning items so I can execute the content plan**
   - [ ] I can create content from a planning item
   - [ ] The content is linked to the planning item
   - [ ] The content includes planning context

5. **As a User, I want the strategic workflow to feel connected so I don't lose context**
   - [ ] SWOT → Strategy → Planning → Execution feels like one workflow
   - [ ] Data flows between modules
   - [ ] I can trace work back to strategy

---

## Expected Result

After this phase, users will have:

1. **Connected Strategic Workflow**
   - SWOT insights feed into Strategy
   - Strategy direction feeds into Planning
   - Planning actions feed into Execution (Tasks, Content, Campaigns)

2. **Cohesive Experience**
   - Modules feel connected
   - Data flows between modules
   - Clear path from insight to execution

3. **Reoriented Planning**
   - Planning is for marketing work, not just content
   - Planning feeds into execution
   - Planning is part of the strategic workflow

---

## Files Likely Affected

| File | Change | Reason |
|------|--------|--------|
| `src/lib/actions/swot.ts` | MODIFY | Ensure generateStrategyFromSwot is robust |
| `src/lib/actions/strategy.ts` | MODIFY | Add planning connection |
| `src/lib/actions/planning.ts` | MODIFY | Add task/content creation, strategy connection |
| `src/app/(dashboard)/swot/page.tsx` | MODIFY | Update navigation to strategy |
| `src/app/(dashboard)/strategy/page.tsx` | MODIFY | Update navigation to planning |
| `src/app/(dashboard)/planning/page.tsx` | MODIFY | Update for new workflow |

---

## Files to Create

| File | Description | Notes |
|------|-------------|-------|
| `src/lib/actions/planning-execution.ts` | Execution utilities | Create tasks/content from planning |
| `src/components/planning/PlanningToTaskButton.tsx` | Action button | Create task from planning |
| `src/components/planning/PlanningToContentButton.tsx` | Action button | Create content from planning |
| `src/components/strategy/StrategyToPlanningButton.tsx` | Action button | Create planning from strategy |

---

## Database Changes

### Modified Tables

```sql
-- Add strategy context to planning_documents
ALTER TABLE public.planning_documents 
  ADD COLUMN IF NOT EXISTS strategy_id UUID REFERENCES public.strategy(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS strategy_context JSONB;

-- Add task/content links to planning_items
ALTER TABLE public.planning_items 
  ADD COLUMN IF NOT EXISTS task_id UUID REFERENCES public.tasks(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS content_id UUID REFERENCES public.content(id) ON DELETE SET NULL;

-- Add indexes
CREATE INDEX IF NOT EXISTS planning_documents_strategy_idx ON public.planning_documents (strategy_id);
CREATE INDEX IF NOT EXISTS planning_items_task_idx ON public.planning_items (task_id);
CREATE INDEX IF NOT EXISTS planning_items_content_idx ON public.planning_items (content_id);
```

---

## Migration / Compatibility Considerations

### Backward Compatibility
1. **Existing Data** - All existing SWOT/Strategy/Planning data remains unchanged
2. **Existing Functionality** - All existing features continue to work
3. **Optional Connections** - New connections are optional, don't break existing workflows

### Rollback Plan
If issues arise:
1. Revert planning document changes
2. Revert planning item changes
3. Revert UI changes
4. All changes are isolated to specific files

### Feature Flag
Consider adding feature flags for new connections:
```typescript
// In .env
NEXT_PUBLIC_STRATEGY_PLANNING_CONNECTED=true
NEXT_PUBLIC_PLANNING_EXECUTION_CONNECTED=true
```

---

## Testing Strategy

### Unit Tests
- Test SWOT → Strategy generation
- Test Strategy → Planning connection
- Test Planning → Tasks creation
- Test Planning → Content creation
- Test workflow utilities

### Integration Tests
- Test SWOT + Strategy + Planning integration
- Test Planning + Tasks integration
- Test Planning + Content integration
- Test Planning + Campaigns integration

### E2E Tests
- Test full strategic workflow (SWOT → Strategy → Planning → Tasks/Content)
- Test strategy generation from SWOT
- Test planning creation from strategy
- Test task creation from planning
- Test content creation from planning

### Permission Tests
- Test strategic workflow access control
- Test planning execution permissions

### Workspace Isolation Tests
- Test that strategic workflow is workspace-scoped
- Test that connections are workspace-scoped

### Regression Tests
- Test all existing SWOT/Strategy/Planning functionality still works

---

*Document Version: 1.0*
*Last Updated: August 8, 2026*
*Status: Ready for Implementation*
