# Phase 03 — Team Roles + Members — Implementation Plan

---

## Overview

This phase transforms the current role model (`owner`, `editor`, `viewer`) into the new hierarchy: **Admin (Organization) → Manager (Workspace) → Employee (Workspace)**. The current workspace owner becomes the Organization Admin. Publishing/premium and Platform Owner concepts are NOT part of this phase.

**Guiding rules for this phase:**
- Admin can create Workspaces and assign/create Managers within a Workspace.
- Manager can invite **Employees only** — a Manager CANNOT create or invite other Managers.
- Employee sees only the Workspaces they are assigned to, and only the work assigned to them.
- No publishing/scheduling features are touched in this phase.

---

## Frontend Changes

### Routes
| Route | Component | File | Notes |
|-------|-----------|------|-------|
| `/workspace/[id]/members` | Team Page | `src/app/(dashboard)/workspace/[id]/members/page.tsx` | NEW — workspace member management |
| `/workspace/[id]/settings/roles` *(optional)* | Role docs | `src/app/(dashboard)/workspace/[id]/settings/roles/page.tsx` | NEW — role explainer |

### Pages
| Page | Change | File | Notes |
|------|--------|------|-------|
| Members list | MOVE | from non-workspace `settings` page into workspace shell | The page becomes workspace-scoped |
| Member invite modal | MODIFY | `src/components/members/InviteMemberModal.tsx` | Role selection limited by current user's role |

### Components
| Component | Change | File | Notes |
|-----------|--------|------|-------|
| TeamPage | NEW | `src/components/members/TeamPage.tsx` | Lists members, role badges, invite/remove |
| MemberRow | NEW | `src/components/members/MemberRow.tsx` | Avatar, name, role, workspace assignment |
| InviteMemberModal | MODIFY | `src/components/members/InviteMemberModal.tsx` | Role dropdown filtered by permission |
| RoleBadge | NEW | `src/components/members/RoleBadge.tsx` | Visual badge for admin/manager/employee |
| WorkspaceAssignModal | NEW | `src/components/members/WorkspaceAssignModal.tsx` | Admin assigns Managers to Workspaces |

### Navigation
Same Sidebar structure as Phase 02 (no navigation changes in this phase):
```
TEAM
└── Members
```

---

## Backend Changes

### Server Actions (`src/lib/actions/members.ts` — MODIFY)

| Action | Change | Permissions (Level) | Notes |
|--------|--------|---------------------|-------|
| `inviteMember()` | MODIFY | admin, manager | Manager may only invite `employee`; Admin may invite `manager` and `employee` |
| `removeMember()` | MODIFY | admin, manager | Manager may only remove `employee` |
| `changeMemberRole()` | MODIFY | admin only | Can change employee → manager, manager → employee |
| `assignManagerToWorkspace()` | NEW | admin only | Admin assigns a Manager to a Workspace |
| `getWorkspaceMembers()` | MODIFY | all workspace members | Returns roles in new model |

### Permission Utilities (`src/lib/permissions.ts` — NEW)

Centralized permission checking so all later phases reuse one source of truth:

```typescript
// src/lib/permissions.ts
export type Role = 'admin' | 'manager' | 'employee'

// Hierarchy order for comparisons
export const ROLE_LEVEL: Record<Role, number> = {
  admin: 3,
  manager: 2,
  employee: 1,
}

// Minimum role level required for each capability
export const CAPABILITY_LEVEL: Record<Capability, Role> = {
  'workspace:manage': 'admin',      // create/delete workspace, assign managers
  'workspace:settings': 'manager',  // change workspace settings
  'members:invite:manager': 'admin',
  'members:invite:employee': 'manager',
  'members:manage': 'manager',      // remove employee, change employee->manager role
  'tasks:create': 'manager',
  'tasks:update:any': 'manager',
  'tasks:update:assigned': 'employee',
  'content:create': 'manager',
  'content:review': 'manager',      // unless manager is the reviewer
  'media:upload': 'employee',
  'analytics:view': 'manager',
  'calendar:manage': 'manager',
}

export function hasPermission(userRole: Role, capability: Capability): boolean {
  return ROLE_LEVEL[userRole] >= ROLE_LEVEL[ACTION_PERMISSION[capability]]
}
```

### Authorization
- `requireWorkspaceAccess(workspaceId, minLevel)` in `src/lib/actions/members.ts` uses the new role model.
- Every future phase must call the permission utilities above, not inline role checks.

---

## 3. Database Changes

### Modified Table: `workspace_members`

```sql
-- 1. Normalize roles: manager replaced by hierarchy values.
-- We keep string 'role' column and add CHECK constraint via migration.

ALTER TABLE public.workspace_members
  DROP CONSTRAINT IF EXISTS workspace_members_role_check;

-- Normalize existing role values
UPDATE public.workspace_members SET role = 'admin' WHERE role = 'owner';
UPDATE public.workspace_members SET role = 'manager' WHERE role = 'editor';
UPDATE public.workspace_members SET role = 'employee' WHERE role = 'viewer';

ALTER TABLE public.workspace_members
  ADD CONSTRAINT workspace_members_role_check
  CHECK (role IN ('admin', 'manager', 'employee'));

-- 2. Track who invited each member (useful for audit and permission checks)
ALTER TABLE public.workspace_members
  ADD COLUMN IF NOT EXISTS invited_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;
```

### RLS Policies Update

```sql
-- Admin sees everything; Manager sees members of their workspace;
-- Employee sees only themselves (minimal data) + manager/admin identifiers needed
ALTER POLICY "Members can view workspace members" ON public.workspace_members
  USING (public.user_has_workspace_access(workspace_id, 'viewer'));
```

### Migration Script (one-time)

```typescript
// scripts/migrate-roles.ts
// owner → admin (old owners = new Admins)
// editor → manager (old editors = new Managers)
// viewer → employee (old viewers = new Employees)
// Then drop old visual names — Teams pages now show the three-role model.
```

---

## 4. Permission Matrix (Target — used by all later phases)

| Action | Admin | Manager | Employee | Unauthenticated |
|--------|-------|---------|----------|-----------------|
| View Workspace Selector | ✅ | ✅ | ✅ | ❌ (Login) |
| Create Workspace | ✅ | ❌ | ❌ | ❌ |
| Assign Manager to Workspace | ✅ | ❌ | ❌ | ❌ |
| Invite Manager | ✅ | ❌ | ❌ | ❌ |
| Invite Employee | ✅ | ✅ | ❌ | ❌ |
| Remove Employee | ✅ | ✅ | ❌ | ❌ |
| Change Role (employee → manager) | ✅ | ❌ | ❌ | ❌ |
| View Members | ✅ | ✅ | ✅ | ❌ |
| Access Marketing Modules (content/tasks/etc.) | ✅ | ✅ | Role-scoped (assigned only) | ❌ |

**Security rule:** Employees never see invited_by — only admins/managers do.

---

## 5. Data Flow

```
Admin creates Workspace (existing Phase 01/02 flow)
  ↓
Admin invites/assigns Manager(s) to Workspace via WorkspaceAssignModal
  ↓
Manager opens Team → Invite Member (role: employee only)
  ↓
Employee receives email → Accepts → sees ONLY assigned Workspace in Selector
  ↓
Employee opens Workspace → sees shell → only assigned tasks/content (later phases)
  ↓
Permission checks always go through src/lib/permissions.ts
```

---

## 6. Files Likely Affected

| File | Change | Reason |
|------|--------|--------|
| `src/lib/actions/members.ts` | MODIFY | New roles, invite/remove rules |
| `src/lib/actions/workspace.ts` | MODIFY | Create/assign workspace (admin scope) |
| `src/types/index.ts` | MODIFY | `Role = 'admin' \| 'manager' \| 'employee'` |
| `src/types/roles.ts` | NEW | Role type + capability map |
| `src/lib/permissions.ts` | NEW | Central permission helpers |
| `src/app/(dashboard)/settings/*` | MODIFY | Team management moves into workspace |
| `src/components/Sidebar.tsx` | MODIFY | Keep TEAM → Members; no new items |

## 7. Files To Create

| File | Description | Notes |
|------|-------------|-------|
| `src/lib/permissions.ts` | Permission utilities | |declare new |
| `src/types/roles.ts` | Role types + levels | |
| `src/components/members/TeamPage.tsx` | Members page | |
| `src/components/members/MemberRow.tsx` | Member card/row | |
| `src/components/members/InviteMemberModal.tsx` | Role-filtered invite | |
| `src/components/members/WorkspaceAssignModal.tsx` | Admin-only | |

## 8. Files To Remove

**None** — all current files are modified, not deleted.

---

## 9. Exit Criteria — Gate to Phase 04

**Phase 04 must NOT start until:**
- [ ] New roles model live (admin/manager/employee) after migration.
- [ ] Permission matrix above is enforced everywhere.
- [ ] Admin can assign Managers; Manager can invite Employees **only**.
- [ ] Employee cannot create Workspaces, cannot see unassigned Workspaces.
- [ ] All regression tests pass (existing functionality unchanged).

---

## 10. Migration / Compatibility Considerations

### Backward Compatibility
1. **Old roles mapped** as shown above — no data loss.
2. **Old views/screens** that referenced `owner/editor/viewer` must update.
3. **Permissions** that previously relied on `owner` (i.e. `user_has_workspace_access`) remain valid.

### Rollback Plan
1. Revert role migration SQL.
2. Revert permission helpers.
3. Revert UI changes.
4. All changes isolated.

### Feature Flag
```
NEXT_PUBLIC_NEW_ROLE_MODEL=true
```

---

## 11. Testing Plan (summary — full details in `03-testing-and-acceptance.md`)

- Unit: permission helpers, role mapping, workspace assignment.
- Integration: admin → manager → employee invitations.
- E2E: invite employee vs invite manager denial; isolation.
- Permission: full matrix test.
- Workspace Isolation: employee cannot see/work outside assigned workspace.
- Regression: `owner`-based flows still functional.

---

## 12. Acceptance Criteria (checklist — full in `03-testing-and-acceptance.md`)

### Functional Requirements
- [ ] Roles: `admin`, `manager`, `employee` appear everywhere.
- [ ] Role migration ran once and mapped correctly.
- [ ] Manager invite: employee only — attempt to invite manager → denied.
- [ ] Admin can invite manager and assign manager to workspace.
- [ ] Remove/change roles: only Admin (and Manager for employees).
- [ ] Employee sees only assigned workspaces.
- [ ] Employee sees only assigned work (when later phases ship — sanctioned by Phase 04+).

### Non-Functional Requirements
- [ ] Static analysis (ESLint, TypeScript) passes.
- [ ] All tests pass.
- [ ] No regression in Phase 01-02 behaviors.
- [ ] Mobile responsive, accessible.

### User Stories
1. Admin: assign Manager to Workspace.
2. Manager: invite Employee; cannot invite Manager.
3. Employee: can only see assigned workspace + assigned work.

---

*Document Version: 1.0*
*Last Updated: August 8, 2026*
*Status: Ready for Implementation*