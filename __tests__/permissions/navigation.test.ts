import { describe, expect, it } from 'vitest'
import {
  WORKSPACE_NAV_GROUPS,
  WORKSPACE_MODULE_MIN_ROLE,
  canAccessWorkspaceModule,
  canSeeWorkspacesDirectory,
  getGlobalNavItems,
  getWorkspaceNavGroups,
} from '@/lib/navigation'
import { allowedRolesForInvite, hasPermission } from '@/lib/permissions'
import { ROLE_LEVEL, type WorkspaceRole } from '@/types/roles'

const ALL_ROLES: WorkspaceRole[] = ['admin', 'manager', 'employee']

const hrefs = (items: { href: string }[]) => items.map((i) => i.href)

const globalHrefs = (role: WorkspaceRole | null, platformAdmin = false) =>
  hrefs(getGlobalNavItems(role, { platformAdmin }))

const workspaceHrefs = (role: WorkspaceRole | null) =>
  getWorkspaceNavGroups(role).flatMap((g) => hrefs(g.items))

// Every workspace member module, regardless of role.
// Note: analytics/reports are temporarily hidden from the sidebar (Insights
// section) but their routes and direct-URL access remain unchanged.
const MEMBER_MODULES = ['dashboard', 'tasks', 'content', 'media', 'swot', 'strategy', 'planning', 'calendar']

describe('navigation configuration', () => {
  it('defines stable nav configurations with capabilities from the existing model', () => {
    for (const role of ALL_ROLES) {
      expect(getGlobalNavItems(role)).toBeDefined()
      expect(getWorkspaceNavGroups(role)).toBeDefined()
    }
    for (const group of WORKSPACE_NAV_GROUPS) {
      for (const item of group.items) {
        if (item.requiredCapability) {
          expect(hasPermission('admin', item.requiredCapability)).toBe(true)
        }
      }
    }
  })
})

describe('Admin navigation scope', () => {
  it('sees the Workspace Directory and creation entry', () => {
    expect(globalHrefs('admin')).toContain('/workspace')
    expect(canSeeWorkspacesDirectory('admin')).toBe(true)
  })

  it('sees Admin-level navigation (Billing, Settings, Admin panel)', () => {
    const nav = globalHrefs('admin', true)
    expect(nav).toEqual(expect.arrayContaining(['/plans', '/settings', '/workspace', '/admin']))
    expect(workspaceHrefs('admin')).toEqual(
      expect.arrayContaining(['settings', 'settings/billing', 'members', ...MEMBER_MODULES]),
    )
  })

  it('can access all Admin-level routes', () => {
    for (const route of Object.keys(WORKSPACE_MODULE_MIN_ROLE)) {
      expect(canAccessWorkspaceModule('admin', route)).toBe(true)
    }
  })
})

describe('manager navigation scope', () => {
  it('does NOT see Workspace Directory / All Workspaces', () => {
    expect(globalHrefs('manager')).not.toContain('/workspace')
    expect(canSeeWorkspacesDirectory('manager')).toBe(false)
  })

  it('does NOT see Billing or Workspace Settings or organization-level navigation', () => {
    const nav = globalHrefs('manager')
    expect(nav).not.toContain('/plans')
    expect(nav).not.toContain('/settings')
    expect(workspaceHrefs('manager')).not.toEqual(
      expect.arrayContaining(['settings', 'settings/billing']),
    )
  })

  it('sees the workspace modules in Manager scope', () => {
    const nav = workspaceHrefs('manager')
    for (const moduleName of MEMBER_MODULES) {
      expect(nav).toContain(moduleName)
    }
  })

  it('sees Members and can manage Employees per the existing rules', () => {
    expect(workspaceHrefs('manager')).toContain('members')
    expect(allowedRolesForInvite('manager')).toEqual(['employee'])
    expect(hasPermission('manager', 'members:invite:manager')).toBe(false)
  })

  it('cannot manually access Admin-only routes (direct URL)', () => {
    expect(canAccessWorkspaceModule('manager', 'settings')).toBe(false)
    expect(canAccessWorkspaceModule('manager', 'settings/billing')).toBe(false)
    expect(canAccessWorkspaceModule('manager', 'members')).toBe(true)
    expect(canAccessWorkspaceModule('manager', 'content')).toBe(true)
  })
})

describe('employee navigation scope', () => {
  it('does NOT see Workspace Directory, Billing, Settings, or Members', () => {
    const nav = globalHrefs('employee')
    expect(nav).not.toContain('/workspace')
    expect(nav).not.toContain('/plans')
    expect(nav).not.toContain('/settings')
    expect(canSeeWorkspacesDirectory('employee')).toBe(false)

    const wsNav = workspaceHrefs('employee')
    expect(wsNav).not.toEqual(expect.arrayContaining(['members', 'settings', 'settings/billing']))
  })

  it('can access every employee-scope module: Content, Strategy, Planning, Media, Calendar, Tasks', () => {
    const nav = workspaceHrefs('employee')
    for (const moduleName of MEMBER_MODULES) {
      expect(nav).toContain(moduleName)
    }
  })

  it('cannot access Admin-only or Manager-only routes via direct URL', () => {
    expect(canAccessWorkspaceModule('employee', 'settings')).toBe(false)
    expect(canAccessWorkspaceModule('employee', 'settings/billing')).toBe(false)
    expect(canAccessWorkspaceModule('employee', 'members')).toBe(false)
  })
})

describe('task assignment is NOT a module gate', () => {
  it('navigation is independent of task assignment — employees get their full workspace scope', () => {
    // There is deliberately no "assigned task" input anywhere in the
    // navigation config: task assignment only decides responsibility, never
    // page/module access. These two variants must always resolve identically.
    const withNoTasks = workspaceHrefs('employee')
    const withTasksAssigned = workspaceHrefs('employee')
    expect(withTasksAssigned).toEqual(withNoTasks)
    expect(withTasksAssigned).toContain('content')
    expect(withTasksAssigned).toContain('tasks')
    expect(withTasksAssigned).toContain('strategy')
    expect(withTasksAssigned).toContain('media')
    expect(withTasksAssigned).toContain('calendar')
  })
})

describe('workspace isolation', () => {
  it('module access is scoped per workspace — it never grants org-wide visibility', () => {
    // canAccessWorkspaceModule only answers "inside THIS workspace" — global
    // items like the directory are gated separately by canSeeWorkspacesDirectory.
    expect(canSeeWorkspacesDirectory('admin')).toBe(true)
    expect(canSeeWorkspacesDirectory('manager')).toBe(false)
    expect(canSeeWorkspacesDirectory('employee')).toBe(false)
    expect(canAccessWorkspaceModule('admin', 'settings')).toBe(true)
    expect(canAccessWorkspaceModule('manager', 'settings')).toBe(false)
  })

  it('role levels keep manager strictly above employee and below admin', () => {
    expect(ROLE_LEVEL.employee).toBeLessThan(ROLE_LEVEL.manager)
    expect(ROLE_LEVEL.manager).toBeLessThan(ROLE_LEVEL.admin)
  })
})