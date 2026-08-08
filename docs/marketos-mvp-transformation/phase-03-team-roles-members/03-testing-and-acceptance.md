# Phase 03 — Team Roles + Members — Testing and Acceptance

---

## 1. Unit Tests

**File:** `__tests__/permissions/roles.test.ts`

```typescript
import { hasPermission, ROLE_LEVEL } from '@/lib/permissions'
import { migrateWorkspaceRoles } from '@/lib/actions/members' // mocked

describe('Permission Hierarchy', () => {
  it('admin level > manager level > employee level', () => {
    expect(ROLE_LEVEL.admin).toBeGreaterThan(ROLE_LEVEL.manager)
    expect(ROLE_LEVEL.manager).toBeGreaterThan(ROLE_LEVEL.employee)
  })

  it('admin can invite managers', () => {
    expect(hasPermission('admin', 'members:invite:manager')).toBe(true)
  })

  it('manager cannot invite managers', () => {
    expect(hasPermission('manager', 'members:invite:manager')).toBe(false)
  })

  it('manager can invite employees', () => {
    expect(hasPermission('manager', 'members:invite:employee')).toBe(true)
  })

  it('employee cannot invite anyone', () => {
    expect(hasPermission('employee', 'members:invite:employee')).toBe(false)
    expect(hasPermission('employee', 'members:invite:manager')).toBe(false)
  })

  it('employee can update own assigned tasks only', () => {
    expect(hasPermission('employee', 'tasks:update:assigned')).toBe(true)
    expect(hasPermission('employee', 'tasks:update:any')).toBe(false)
  })
})

describe('Role Migration Mapping', () => {
  it('owner → admin', () => {
    expect(migrateWorkspaceTo('owner')).toBe('admin')
  })
  it('editor → manager', () => {
    expect(migrateWorkspaceTo('editor')).toBe('manager')
  })
  it('viewer → employee', () => {
    expect(migrateWorkspaceTo('viewer')).toBe('employee')
  })
})
```

---

## 2. Integration Tests

**File:** `__tests__/integration/members.test.ts`

```typescript
import { inviteMember, assignManagerToWorkspace } from '@/lib/actions/members'
import { createClient } from '@/lib/supabase/server'

describe('Admin → Manager → Employee Flow', () => {
  it('admin can invite a manager to a workspace', async () => {
    // Mock user with admin role
    const result = await inviteMember({
      workspaceId: 'ws-1',
      email: 'managerA@example.com',
      role: 'manager',
    })
    expect(result.success).toBe(true)
    expect(result.data?.role).toBe('manager')
  })

  it('manager cannot invite a manager', async () => {
    // Mock user with manager role
    await expect(
      inviteMember({
        workspaceId: 'ws-1',
        email: 'managerB@example.com',
        role: 'manager',
      })
    ).rejects.toThrow(/permission/i)
  })

  it('manager can invite an employee', async () => {
    const result = await inviteMember({
      workspaceId: 'ws-1',
      email: 'employeeA@example.com',
      role: 'employee',
    })
    expect(result.success).toBe(true)
    expect(result.data?.role).toBe('employee')
  })

  it('admin assigns manager to another workspace', async () => {
    const result = await assignManagerToWorkspace('ws-2', 'manager-1')
    expect(result.success).toBe(true)
  })
})
```

---

## 3. E2E Tests

**File:** `e2e/team-roles.spec.ts` (Playwright)

```typescript
test.describe('Team Roles & Members', () => {
  test('manager can invite employee but not manager', async ({ page }) => {
    // login as manager
    await login(page, 'manager@example.com')
    await page.goto('/workspaces/ws-1/members')
    await page.click('text=Invite Member')

    // Employee invite succeeds
    await page.fill('input[name="email"]', 'emp@example.com')
    await page.selectOption('select[name="role"]', 'employee')
    await page.click('button:has-text("Send invite")')
    await expect(page.locator('text=emp@example.com')).toBeVisible()

    // Manager invite should be blocked
    await page.click('text=Invite Member')
    await page.fill('input[name="email"]', 'mgr2@example.com')
    await expect(page.locator('option[value="manager"]')).not.toBeVisible()
  })

  test('employee sees only assigned workspace', async ({ page }) => {
    await login(page, 'emp@example.com')
    await page.goto('/workspaces')
    const cards = await page.locator('.workspace-card').allTextContents()
    // employee assigned to ws-1 only
    expect(cards).toContain('Client A')
    expect(cards).not.toContain('Client B')
  })

  test('employee cannot access unassigned workspace dashboard', async ({ page }) => {
    await login(page, 'emp@example.com')
    await page.goto('/workspaces/ws-2/dashboard')
    await expect(page).toHaveURL(/\/(workspaces|workspace)/) // redirected away
  })
})
```

---

## 4. Permission Tests (Matrix)

| Scenario | Role | Expected |
|----------|------|----------|
| Create Workspace | admin | ✅ |
| Create Workspace | manager | ❌ |
| Create Workspace | employee | ❌ |
| Invite Manager | admin | ✅ |
| Invite Manager | manager | ❌ |
| Invite Employee | manager | ✅ |
| Invite Employee | employee | ❌ |
| Remove Employee | manager | ✅ |
| Change employee → manager | manager | ❌ |
| Change employee → manager | admin | ✅ |
| View all members | employee | ✅ (no invited_by shown) |
| View invited_by | employee | ❌ (field hidden/omitted) |

---

## 5. Workspace Isolation Tests

**File:** `__tests__/isolation/members.isolation.test.ts`

- Employee accessing `/api/workspaces/ws-2` → 403.
- `getWorkspaceMembers('ws-2')` from employee of ws-1 → empty/denied (RLS).
- Admin can access all workspaces they created; Admin cannot access workspaces created by ANOTHER admin (owner isolation preserved).
- Manager's invite list only shows members of their own workspace.

---

## 6. Regression Tests

- `owner` role flows from Phase 01/02 still function (workspace creation, selector, activation).
- Workspace selector counts still correct after migration.
- `activateWorkspace('ws-1')` still redirects correctly.
- Existing content/planning/SWOT pages render with new role value (no `owner/editor/viewer` strings).

---

## 7. Acceptance Criteria — Final Checklist

### Functional Requirements
- [ ] A user with admin role can create workspaces.
- [ ] An admin can assign a manager to a workspace.
- [ ] A manager can invite an employee into their workspace.
- [ ] A manager CANNOT invite a manager (blocked both UI and server).
- [ ] Employee only sees assigned workspace in the selector.
- [ ] Employee cannot access unassigned workspace (redirects/403).
- [ ] Role field shows `admin/manager/employee` everywhere.
- [ ] Old `owner/editor/viewer` strings removed (no leaks).
- [ ] Workspace dashboard remains per-workspace (each workspace independent).
- [ ] No publishing/scheduling gate appears in this phase.

### Non-Functional Requirements
- [ ] ESLint + TypeScript pass.
- [ ] Unit, integration, E2E, permission, isolation, regression all pass.
- [ ] Mobile responsive; accessible; no perf regression.

### User Stories (from 01-phase-overview)
- [ ] Admin assigns Manager to Workspace ✓
- [ ] Manager invites Employee ✓
- [ ] Employee sees only assigned workspace ✓

---

## 8. Exit Criteria — Gate to Phase 04

- [ ] All of the above checks pass.
- [ ] Role migration validated on a seeded copy of production data.
- [ ] No `owner/editor/viewer` references remain in UI copy or permission paths.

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
npm run test:unit     # roles/permissions
npm run test:integration
npm run test:permissions
npm run test:isolation
npm run test:regression
npm run test:e2e
```

CI must run them in this order on every PR.

---

## 11. Success Criteria

Phase 03 complete when:
1. ✅ All static analysis passes
2. ✅ All unit/integration/permission/isolation/regression/E2E tests pass
3. ✅ All acceptance criteria met
4. ✅ No critical bugs
5. ✅ Migration validated on a copy of production data
6. ✅ Documentation reflects the new role model (README, overview)

---

*Document Version: 1.0*
*Last Updated: August 8, 2026*
*Status: Ready for Implementation*