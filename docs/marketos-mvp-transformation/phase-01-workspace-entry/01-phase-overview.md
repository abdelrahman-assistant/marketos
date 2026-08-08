# Phase 01 — Workspace Entry

---

## Objective

Establish a **workspace-first entry flow** that replaces the current direct-to-module navigation with a proper workspace selection experience.

---

## Why This Phase Exists

### Current Problem
The current MarketOS architecture has a **publishing-centric entry flow**:
```
Login → Dashboard Layout (with Sidebar) → Module Pages
```

This creates several issues:
1. **No workspace context** - Users don't know which workspace they're in
2. **Global navigation** - Sidebar appears before workspace selection
3. **Hardcoded redirect** - `activateWorkspace()` redirects to `/content`, not a dashboard
4. **Confusing experience** - Users land in Content module without understanding the workspace

### Solution
Implement a **workspace-first entry flow**:
```
Login → Workspace Selector → Workspace Dashboard
```

This ensures:
1. **Clear workspace context** - Users always know which workspace they're in
2. **Focused entry** - Workspace Selector is a clean, focused page
3. **Command center** - Users land in Dashboard, the workspace command center
4. **Better UX** - Intuitive navigation from login to work

---

## Current State

### What Exists Today

| Component | Status | Location | Notes |
|-----------|--------|----------|-------|
| Workspace List | ✅ Implemented | `src/app/(dashboard)/workspace/page.tsx` | WorkspaceManager component |
| Workspace CRUD | ✅ Implemented | `src/lib/actions/workspace.ts` | createWorkspace, getWorkspaces, etc. |
| Workspace Activation | ✅ Implemented | `activateWorkspace()` | Sets cookie, redirects to `/content` |
| Workspace Selector | ✅ Implemented | WorkspaceManager | Basic list with search |
| Dashboard Layout | ✅ Implemented | `src/app/(dashboard)/layout.tsx` | DashboardShell wrapper |
| Sidebar | ✅ Implemented | `src/components/Sidebar.tsx` | Always visible |

### Problems with Current State

1. **Entry Flow**
   - After login, users go to `/content` (hardcoded in `activateWorkspace`)
   - No workspace selection before entering modules
   - Sidebar is always visible, even without workspace context

2. **Workspace Selector**
   - Currently at `/workspace` but not the entry point
   - Shows basic workspace list
   - Missing summary metrics on cards
   - Redirects to `/content` after activation

3. **Workspace Context**
   - No clear indicator of current workspace
   - Sidebar shows "MarketOS" instead of workspace name
   - No workspace-scoped navigation

---

## Target State

### What Should Exist After This Phase

1. **New Entry Flow**
   ```
   Login → /workspace (Workspace Selector) → /workspace/[id]/dashboard (Workspace Dashboard)
   ```

2. **Workspace Selector**
   - Clean, focused page with no sidebar
   - Workspace cards with summary metrics:
     - Member count
     - Open tasks count
     - Content drafts count
     - Last activity timestamp
   - Search and filter capabilities
   - Create new workspace button
   - Open workspace button on each card

3. **Workspace Activation**
   - `activateWorkspace()` redirects to `/workspace/[id]/dashboard`
   - Active workspace stored in cookie
   - Workspace context maintained

4. **Navigation**
   - Workspace Selector has NO sidebar
   - All other pages will have workspace-aware sidebar (Phase 02)

---

## Scope

### Included in Phase 01

| Item | Description | Type |
|------|-------------|------|
| Entry Flow Change | Login → Workspace Selector → Dashboard | MODIFY |
| Workspace Selector Enhancement | Add metrics to workspace cards | MODIFY |
| Workspace Activation Redirect | Change redirect to dashboard | MODIFY |
| Workspace Context | Maintain workspace context | MODIFY |

### Out of Scope

| Item | Description | Why |
|------|-------------|-----|
| Workspace Dashboard | Command center page | Phase 02 |
| Workspace Shell | Layout with sidebar | Phase 02 |
| Sidebar Restructuring | New navigation | Phase 02 |
| Task Module | Core work module | Phase 04 |
| Content Module Changes | Workflow updates | Phase 05 |
| Role Model Update | Admin/Manager/Employee | Phase 03 |

---

## Dependencies

### Required Before This Phase
- None (this is the first phase)

### Required for This Phase
- Existing workspace CRUD functionality
- Existing workspace list functionality
- Existing authentication system

### Blocks Next Phase
- Phase 02 (Workspace Shell + Dashboard) depends on this phase

---

## Risks

### Technical Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Breaking existing entry flow | High | Test thoroughly, maintain backward compatibility |
| Cookie issues with workspace activation | Medium | Test cookie setting/reading across browsers |
| Redirect loops | Medium | Test all redirect paths |
| Performance issues with workspace metrics | Low | Optimize queries, add caching if needed |

### Product Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Users confused by new entry flow | Medium | Clear UI, onboarding hints |
| Workspace selector feels empty for new users | Low | Good empty state, create workspace CTA |

---

## Definition of Done

### Functional Requirements
- [ ] Login redirects to `/workspace` (Workspace Selector)
- [ ] Workspace Selector page loads correctly
- [ ] Workspace cards display summary metrics:
  - [ ] Member count
  - [ ] Open tasks count (placeholder for Phase 04)
  - [ ] Content count (existing posts_count)
  - [ ] Last activity timestamp (existing)
- [ ] Workspace search works
- [ ] Workspace filtering works (if implemented)
- [ ] Create new workspace works
- [ ] Open workspace button works
- [ ] `activateWorkspace()` redirects to `/workspace/[id]/dashboard`
- [ ] Active workspace cookie is set correctly
- [ ] Workspace Selector has NO sidebar
- [ ] All existing workspace functionality still works

### Non-Functional Requirements
- [ ] All static analysis passes (ESLint, TypeScript)
- [ ] All existing tests still pass
- [ ] No regressions in existing functionality
- [ ] Performance is maintained or improved
- [ ] Mobile responsive
- [ ] Accessible

### Acceptance Criteria

#### User Stories
1. **As a user, I want to see all my workspaces after login so I can choose which client to work on**
   - [ ] After login, I am redirected to the workspace selector
   - [ ] I see all workspaces I have access to
   - [ ] Each workspace shows useful summary information
   - [ ] I can search for a specific workspace
   - [ ] I can create a new workspace

2. **As a user, I want to open a workspace and go to its dashboard so I can see its status**
   - [ ] I can click "Open" on a workspace card
   - [ ] I am redirected to the workspace dashboard
   - [ ] The workspace context is maintained

3. **As a new user, I want to create my first workspace easily so I can start using MarketOS**
   - [ ] If I have no workspaces, I am redirected to create one
   - [ ] The create workspace flow is clear and simple
   - [ ] After creating, I am redirected to the workspace dashboard

---

## Expected Result

After this phase, users will experience:

1. **Clear Entry Point**
   - Login takes them to a clean workspace selector
   - No confusing sidebar or navigation
   - Clear next steps (select or create workspace)

2. **Workspace Context**
   - Each workspace card shows useful summary information
   - Users can quickly identify which workspace they need
   - Easy to create new workspaces

3. **Foundation for Future Phases**
   - Workspace activation redirects to dashboard (ready for Phase 02)
   - Workspace context is properly maintained
   - No sidebar in workspace selector (clean separation)

---

## Files Likely Affected

| File | Change | Reason |
|------|--------|--------|
| `src/app/(dashboard)/layout.tsx` | MODIFY | Update to handle workspace context |
| `src/app/page.tsx` | MODIFY | Redirect to workspace selector |
| `src/app/auth/callback/page.tsx` | MODIFY | Redirect to workspace selector |
| `src/lib/actions/workspace.ts` | MODIFY | Change `activateWorkspace()` redirect |
| `src/app/(dashboard)/workspace/page.tsx` | MODIFY | Enhance WorkspaceManager |
| `src/app/(dashboard)/workspace/WorkspaceManager.tsx` | MODIFY | Add metrics to cards, improve UI |

---

## Files to Create

None - This phase only modifies existing files.

---

## Migration / Compatibility Considerations

### Backward Compatibility
1. **Existing Workspace List** - The existing `/workspace` page will be enhanced, not replaced
2. **Existing Workspace CRUD** - All existing functionality will continue to work
3. **Existing Redirects** - Any existing redirects to `/content` will be updated

### Data Migration
- No data migration required for this phase
- All existing workspace data remains unchanged

### Feature Flags
- Consider feature flag for new entry flow to allow rollback
- `NEXT_PUBLIC_NEW_ENTRY_FLOW=true/false`

---

## Testing Strategy

### Unit Tests
- Test workspace activation redirect
- Test workspace metrics calculation
- Test workspace selector data fetching

### Integration Tests
- Test Login → Workspace Selector flow
- Test Workspace Selector → Dashboard flow
- Test Workspace CRUD in new flow

### E2E Tests
- Test full user journey: Login → Select Workspace → Open Workspace
- Test new user journey: Login → Create Workspace → Open Workspace
- Test workspace metrics display

### Permission Tests
- Test workspace access control in new flow
- Test that users can only see their workspaces

### Workspace Isolation Tests
- Test that workspace data is properly scoped
- Test that switching workspaces doesn't leak data

### Regression Tests
- Test all existing workspace functionality
- Test all existing auth functionality

---

*Document Version: 1.0*
*Last Updated: August 8, 2026*
*Status: Ready for Implementation*
