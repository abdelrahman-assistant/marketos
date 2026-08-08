# Phase 02 — Workspace Shell + Dashboard

---

## Objective

Create the **Workspace Shell** (layout with sidebar) and the **Workspace Dashboard** (command center) to provide a proper workspace-scoped working environment.

---

## Why This Phase Exists

### Current Problem
After Phase 01, users can select a workspace, but:
1. **No workspace shell** - The existing dashboard layout is global, not workspace-scoped
2. **No dashboard** - There's no command center to show workspace status
3. **Sidebar always visible** - Sidebar appears even without workspace context
4. **No workspace navigation** - Navigation is flat and global, not workspace-scoped

### Solution
Implement:
1. **Workspace Shell** - A layout that wraps workspace pages with a workspace-aware sidebar
2. **Workspace Dashboard** - A command center showing workspace status at a glance
3. **Workspace-Scoped Navigation** - Sidebar that only appears inside a workspace and shows workspace-level navigation

---

## Current State

### What Exists Today

| Component | Status | Location | Notes |
|-----------|--------|----------|-------|
| Dashboard Layout | ✅ Implemented | `src/app/(dashboard)/layout.tsx` | Global layout with sidebar |
| Dashboard Shell | ✅ Implemented | `src/components/DashboardShell.tsx` | Wrapper component |
| Sidebar | ✅ Implemented | `src/components/Sidebar.tsx` | Global navigation |
| Workspace Activation | ✅ Modified (Phase 01) | `src/lib/actions/workspace.ts` | Redirects to `/content` (fallback) |

### Problems with Current State

1. **Global Layout**
   - Dashboard layout is not workspace-aware
   - Sidebar shows global navigation, not workspace-scoped

2. **No Dashboard**
   - No command center for workspaces
   - Users land in Content module without context

3. **Navigation Issues**
   - Flat navigation structure
   - No grouping of related modules
   - Publishing still visible in navigation

---

## Target State

### What Should Exist After This Phase

1. **Workspace Shell**
   - New layout at `/workspace/[id]/layout.tsx`
   - Includes workspace-aware sidebar
   - Includes workspace header with name and context
   - Wraps all workspace pages

2. **Workspace Dashboard**
   - New page at `/workspace/[id]/dashboard`
   - Shows workspace summary metrics:
     - Open tasks
     - Overdue tasks
     - Tasks completed
     - Team members
     - Content drafts
     - Content in review
     - Active campaigns
     - Upcoming deadlines
   - Shows work progress across modules
   - Shows upcoming work (deadlines, milestones)
   - Shows recent activity feed

3. **Workspace-Scoped Navigation**
   - Sidebar only visible inside workspace
   - Grouped navigation:
     - WORK (Dashboard, Tasks, Content, Media)
     - STRATEGY (SWOT, Strategy, Planning)
     - CALENDAR (Marketing Calendar)
     - INSIGHTS (Analytics, Reports)
     - TEAM (Members)
     - SETTINGS (Workspace Settings, Billing)
   - Publishing removed from navigation
   - Workspace name displayed in header

4. **Updated Workspace Activation**
   - `activateWorkspace()` redirects to `/workspace/[id]/dashboard`
   - Active workspace context maintained

---

## Scope

### Included in Phase 02

| Item | Description | Type |
|------|-------------|------|
| Workspace Shell | Layout with sidebar for workspace pages | NEW |
| Workspace Dashboard | Command center page | NEW |
| Workspace Sidebar | Workspace-scoped navigation | MODIFY |
| Navigation Grouping | Grouped sidebar items | MODIFY |
| Workspace Header | Header with workspace name | NEW |
| Dashboard Metrics | Summary metrics components | NEW |
| Dashboard Activity Feed | Recent activity component | NEW |
| Workspace Activation Redirect | Update redirect to dashboard | MODIFY |

### Out of Scope

| Item | Description | Why |
|------|-------------|-----|
| Task Module | Core work module | Phase 04 |
| Content Module Changes | Workflow updates | Phase 05 |
| Role Model Update | Admin/Manager/Employee | Phase 03 |
| Team Management | Member roles | Phase 03 |
| Calendar Expansion | All event types | Phase 06 |
| Analytics Rebuild | Operational metrics | Phase 09 |

---

## Dependencies

### Required Before This Phase
- Phase 01 (Workspace Entry) - Entry flow must be complete

### Required for This Phase
- Existing workspace CRUD
- Existing workspace activation
- Existing component library (Button, Card, etc.)

### Blocks Next Phase
- Phase 03 (Team Roles) depends on workspace shell
- Phase 04 (Tasks) depends on workspace shell
- Phase 05 (Content) depends on workspace shell
- Phase 06 (Calendar) depends on workspace shell

---

## Risks

### Technical Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Breaking existing layout | High | Test thoroughly, maintain backward compatibility |
| Sidebar conflicts | Medium | Use workspace-specific layout, don't modify global sidebar yet |
| Dashboard performance | Medium | Optimize queries, use caching |
| Navigation conflicts | Medium | Test all navigation paths |

### Product Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Dashboard feels empty | Medium | Good placeholder states, clear messaging |
| Navigation confusion | Medium | Clear grouping, intuitive labels |
| Workspace switching issues | Medium | Test workspace switching thoroughly |

---

## Definition of Done

### Functional Requirements
- [ ] Workspace shell layout exists at `/workspace/[id]/layout.tsx`
- [ ] Workspace shell includes workspace-aware sidebar
- [ ] Workspace shell includes workspace header
- [ ] Workspace dashboard page exists at `/workspace/[id]/dashboard`
- [ ] Dashboard shows workspace name in header
- [ ] Dashboard shows summary metrics (with placeholders for unimplemented modules)
- [ ] Dashboard shows work progress section
- [ ] Dashboard shows upcoming work section
- [ ] Dashboard shows recent activity feed
- [ ] Sidebar shows grouped navigation (WORK, STRATEGY, CALENDAR, INSIGHTS, TEAM, SETTINGS)
- [ ] Sidebar only visible inside workspace
- [ ] Publishing removed from sidebar
- [ ] Calendar renamed to "Marketing Calendar" in sidebar
- [ ] `activateWorkspace()` redirects to `/workspace/[id]/dashboard`
- [ ] All workspace pages use workspace shell
- [ ] All existing functionality still works

### Non-Functional Requirements
- [ ] All static analysis passes (ESLint, TypeScript)
- [ ] All existing tests still pass
- [ ] No regressions in existing functionality
- [ ] Performance is maintained or improved
- [ ] Mobile responsive
- [ ] Accessible

### Acceptance Criteria

#### User Stories
1. **As a user, I want to see a workspace dashboard when I open a workspace so I can understand its status**
   - [ ] When I open a workspace, I see the dashboard
   - [ ] The dashboard shows the workspace name
   - [ ] The dashboard shows summary metrics
   - [ ] The dashboard shows recent activity

2. **As a user, I want to navigate workspace modules easily so I can find what I need**
   - [ ] I see a sidebar with grouped navigation
   - [ ] I can switch between modules easily
   - [ ] The active module is highlighted
   - [ ] I always know which workspace I'm in

3. **As a user, I want the sidebar to only appear in workspace context so it doesn't clutter the entry flow**
   - [ ] Workspace Selector has no sidebar
   - [ ] Workspace pages have sidebar
   - [ ] Sidebar shows workspace-scoped navigation

---

## Expected Result

After this phase, users will experience:

1. **Workspace Context**
   - Clear indication of which workspace they're in
   - Workspace name in header
   - Workspace-scoped navigation

2. **Command Center**
   - Dashboard shows workspace status at a glance
   - Summary metrics provide quick insights
   - Recent activity shows what's happening

3. **Intuitive Navigation**
   - Grouped navigation makes sense
   - Related modules are together
   - Publishing is hidden (not relevant for MVP)

4. **Foundation for Future Phases**
   - Workspace shell ready for all modules
   - Dashboard ready for real metrics (from future phases)
   - Navigation structure in place

---

## Files Likely Affected

| File | Change | Reason |
|------|--------|--------|
| `src/app/(dashboard)/layout.tsx` | MODIFY | Update to handle workspace context |
| `src/components/Sidebar.tsx` | MODIFY | Add workspace-scoped navigation |
| `src/components/DashboardShell.tsx` | MODIFY | Update for workspace context |
| `src/lib/actions/workspace.ts` | MODIFY | Update `activateWorkspace()` redirect |

---

## Files to Create

| File | Description | Notes |
|------|-------------|-------|
| `src/app/(dashboard)/workspace/[id]/layout.tsx` | Workspace shell layout | Wraps all workspace pages |
| `src/app/(dashboard)/workspace/[id]/page.tsx` | Workspace dashboard | Command center |
| `src/components/workspace/WorkspaceShell.tsx` | Workspace shell component | Reusable component |
| `src/components/workspace/WorkspaceHeader.tsx` | Workspace header | Shows workspace name |
| `src/components/dashboard/DashboardMetrics.tsx` | Metrics component | Summary metrics |
| `src/components/dashboard/DashboardProgress.tsx` | Progress component | Work progress |
| `src/components/dashboard/DashboardUpcoming.tsx` | Upcoming component | Upcoming work |
| `src/components/dashboard/DashboardActivity.tsx` | Activity component | Recent activity |
| `src/components/dashboard/index.ts` | Barrel export | Export all dashboard components |

---

## Migration / Compatibility Considerations

### Backward Compatibility
1. **Existing Dashboard Layout** - Keep for non-workspace pages
2. **Existing Sidebar** - Keep for non-workspace pages, modify for workspace pages
3. **Existing Pages** - Gradually migrate to workspace shell

### Fallback Strategy
For Phase 02, since some modules aren't implemented yet:
- Dashboard metrics will show placeholders for unimplemented modules
- Navigation items for unimplemented modules will be visible but may show empty states

### Rollback Plan
If issues arise:
1. Revert workspace shell changes
2. Revert dashboard changes
3. Revert sidebar changes
4. All changes are isolated to new files and specific modifications

### Feature Flag
Consider adding a feature flag to toggle the new workspace shell:
```typescript
// In .env
NEXT_PUBLIC_NEW_WORKSPACE_SHELL=true

// In code
const useNewWorkspaceShell = process.env.NEXT_PUBLIC_NEW_WORKSPACE_SHELL === 'true'
```

---

## Testing Strategy

### Unit Tests
- Test workspace shell rendering
- Test dashboard component rendering
- Test metric calculation (with placeholders)
- Test activity feed data fetching

### Integration Tests
- Test workspace shell + sidebar integration
- Test workspace shell + header integration
- Test dashboard + metrics integration
- Test navigation between workspace modules

### E2E Tests
- Test Workspace Selector → Dashboard flow
- Test Dashboard navigation
- Test Sidebar visibility
- Test Workspace switching

### Permission Tests
- Test dashboard access control
- Test workspace shell access control

### Workspace Isolation Tests
- Test dashboard data scoping
- Test that dashboard only shows current workspace data

### Regression Tests
- Test existing workspace functionality
- Test existing navigation functionality
- Test existing layout functionality

---

*Document Version: 1.0*
*Last Updated: August 8, 2026*
*Status: Ready for Implementation*
