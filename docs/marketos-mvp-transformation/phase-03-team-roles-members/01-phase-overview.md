# Phase 03 — Team Roles + Members

---

## Objective

Update the role model to support **Admin (Organization), Manager (Workspace), Employee (Workspace)** and implement workspace-level team management.

---

## Why This Phase Exists

### Current Problem
The current role model (`owner`, `editor`, `viewer`) is:
1. **Too simple** - Doesn't support the new Admin/Manager/Employee hierarchy
2. **Workspace-unaware** - Roles are per-workspace, but we need organization-level Admin
3. **Limited permissions** - Doesn't support the new permission matrix

### Solution
Implement:
1. **New Role Model** - Admin, Manager, Employee
2. **Permission Hierarchy** - Admin > Manager > Employee
3. **Workspace Assignment** - Admin assigns Managers to Workspaces
4. **Team Management** - Manager invites Employees to Workspace
5. **Access Control** - Employees only see assigned work

---

## Current State

### What Exists Today

| Component | Status | Location | Notes |
|-----------|--------|----------|-------|
| Member Roles | ✅ Implemented | `src/lib/actions/members.ts` | owner, editor, viewer |
| Member Invitation | ✅ Implemented | `inviteMember()` | Email-based |
| Member List | ✅ Implemented | `getWorkspaceMembers()` | With profiles |
| Member Management | ✅ Implemented | `removeMember()`, `changeMemberRole()` | Full CRUD |
| Workspace Members Table | ✅ Implemented | `workspace_members` | Full schema with RLS |

### Problems with Current State

1. **Role Model**
   - Only 3 roles: owner, editor, viewer
   - No organization-level Admin
   - No workspace-level Manager/Employee distinction

2. **Permission Model**
   - Simple role-based access
   - Doesn't support new hierarchy

3. **Team Management**
   - Owner can invite anyone
   - No distinction between workspace-level and organization-level

---

## Target State

### What Should Exist After This Phase

1. **New Role Model**
   - **Admin**: Organization owner, can create/delete workspaces, assign Managers
   - **Manager**: Workspace leader, can manage workspace, invite Employees
   - **Employee**: Team member, can only see and work on assigned tasks/content

2. **Permission Hierarchy**
   - Admin can do everything in their organization
   - Manager can manage their assigned workspaces
   - Employee can only do assigned work in their assigned workspaces

3. **Workspace Assignment**
   - Admin can assign Managers to Workspaces
   - Manager can invite Employees to their Workspaces
   - Employees can only access Workspaces they're assigned to

4. **Updated Member Management UI**
   - Role selection includes Admin, Manager, Employee
   - Clear role descriptions
   - Workspace assignment for Managers

---

## Scope

### Included in Phase 03

| Item | Description | Type |
|------|-------------|------|
| Role Model Update | Add Admin, Manager, Employee roles | MODIFY |
| Permission Hierarchy | Implement role-based permissions | NEW |
| Workspace Assignment | Admin assigns Managers to Workspaces | NEW |
| Team Invitation | Manager invites Employees | MODIFY |
| Member List Update | Show role and workspace assignment | MODIFY |
| Permission Utilities | Centralized permission checking | NEW |

### Out of Scope

| Item | Description | Why |
|------|-------------|-----|
| Task Assignment | Assign tasks to employees | Phase 04 |
| Content Assignment | Assign content to employees | Phase 05 |
| Advanced Permissions | Custom permission rules | FUTURE |
| Organization Model | Multi-organization support | FUTURE |

---

## Dependencies

### Required Before This Phase
- Phase 01 (Workspace Entry) - Entry flow must be complete
- Phase 02 (Workspace Shell) - Workspace context must be established

### Required for This Phase
- Existing member system
- Existing workspace system
- Existing role system (to migrate from)

### Blocks Next Phase
- Phase 04 (Tasks) depends on role model
- Phase 05 (Content) depends on role model
- All subsequent phases depend on permissions

---

## Risks

### Technical Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Breaking existing permissions | High | Test all permission scenarios, maintain backward compatibility |
| Role migration issues | Medium | Create migration script for existing roles |
| Permission logic complexity | Medium | Keep permission logic simple and clear |

### Product Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| Users confused by new roles | Medium | Clear role descriptions, onboarding hints |
| Permission errors | Medium | Clear error messages, helpful UI |

---

## Definition of Done

### Functional Requirements
- [ ] New role model is implemented (Admin, Manager, Employee)
- [ ] Permission hierarchy is enforced (Admin > Manager > Employee)
- [ ] Admin can create workspaces
- [ ] Admin can assign Managers to workspaces
- [ ] Manager can invite Employees to workspace
- [ ] Employee can only see assigned workspaces
- [ ] Employee can only see assigned tasks/content (when implemented)
- [ ] All permission checks respect new roles
- [ ] Member list shows role and workspace assignment
- [ ] All existing member functionality still works

### Non-Functional Requirements
- [ ] All static analysis passes (ESLint, TypeScript)
- [ ] All existing tests still pass
- [ ] No regressions in existing functionality
- [ ] Performance is maintained or improved
- [ ] Mobile responsive
- [ ] Accessible

### Acceptance Criteria

#### User Stories
1. **As an Admin, I want to assign Managers to workspaces so they can manage clients**
   - [ ] I can see all workspaces in my organization
   - [ ] I can assign a Manager to a workspace
   - [ ] The Manager can access the workspace

2. **As a Manager, I want to invite Employees to my workspace so they can help with work**
   - [ ] I can invite Employees to my workspace
   - [ ] The Employee can access the workspace
   - [ ] The Employee can only see assigned work

3. **As an Employee, I want to only see workspaces I'm assigned to so I don't get confused**
   - [ ] I only see workspaces I'm assigned to
   - [ ] I cannot access workspaces I'm not assigned to
   - [ ] I can only see tasks/content assigned to me

---

## Expected Result

After this phase, users will experience:

1. **Clear Role Hierarchy**
   - Admin can manage organization and workspaces
   - Manager can manage their workspaces
   - Employee can work on assigned tasks

2. **Proper Access Control**
   - Users only see what they have permission to see
   - No accidental access to other workspaces
   - Clear permission boundaries

3. **Foundation for Collaboration**
   - Team structure supports the new workflow
   - Managers can build their teams
   - Employees can focus on their work

---

## Files Likely Affected

| File | Change | Reason |
|------|--------|--------|
| `src/lib/actions/members.ts` | MODIFY | Update role definitions and permission checks |
| `src/lib/actions/workspace.ts` | MODIFY | Update workspace creation/management for Admin |
| `src/types/index.ts` | MODIFY | Add new role types |
| `src/components/MemberList.tsx` | MODIFY | Update for new roles and workspace assignment |
| `src/components/InviteMemberModal.tsx` | MODIFY | Update role selection |
| `src/app/(dashboard)/settings/MembersSection.tsx` | MODIFY | Update member management UI |

---

## Files to Create

| File | Description | Notes |
|------|-------------|-------|
| `src/lib/permissions.ts` | Centralized permission utilities | Permission checking, role utilities |
| `src/types/roles.ts` | Role type definitions | Type definitions for new roles |

---

## Migration / Compatibility Considerations

### Backward Compatibility
1. **Existing Roles** - Map old roles to new roles:
   - `owner` → `admin` (for organization owners)
   - `editor` → `manager` (for workspace editors)
   - `viewer` → `employee` (for workspace viewers)

2. **Existing Members** - All existing members keep their access

3. **Existing Permissions** - All existing permission checks still work

### Migration Script
```typescript
// Migration script to update existing roles
// Run this as a one-time migration

async function migrateRoles() {
  const { data: workspaces } = await supabase
    .from('workspaces')
    .select('id, owner_id')
    .is('deleted_at', null)

  // Map owners to admin role
  for (const workspace of workspaces || []) {
    await supabase
      .from('workspace_members')
      .update({ role: 'admin' })
      .eq('workspace_id', workspace.id)
      .eq('user_id', workspace.owner_id)
  }

  // Map editors to manager role
  await supabase
    .from('workspace_members')
    .update({ role: 'manager' })
    .eq('role', 'editor')

  // Map viewers to employee role
  await supabase
    .from('workspace_members')
    .update({ role: 'employee' })
    .eq('role', 'viewer')
}
```

### Rollback Plan
If issues arise:
1. Revert role definitions
2. Revert permission checks
3. Revert UI changes
4. All changes are isolated to specific files

---

## Testing Strategy

### Unit Tests
- Test role definitions
- Test permission hierarchy
- Test role mapping

### Integration Tests
- Test Admin → Manager → Employee workflow
- Test workspace assignment
- Test team invitation

### E2E Tests
- Test Admin creates workspace and assigns Manager
- Test Manager invites Employee
- Test Employee access control

### Permission Tests
- Test all role-action combinations
- Test workspace isolation

### Workspace Isolation Tests
- Test that users only see their workspaces
- Test that users only see their assigned work

### Regression Tests
- Test existing member functionality
- Test existing workspace functionality

---

*Document Version: 1.0*
*Last Updated: August 8, 2026*
*Status: Ready for Implementation*
