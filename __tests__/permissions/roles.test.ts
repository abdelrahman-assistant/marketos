import { describe, it, expect } from 'vitest'
import {
  hasPermission,
  allowedRolesForInvite,
  migrateLegacyRole,
  ROLE_LEVEL,
  CAPABILITY_LEVEL,
} from '@/lib/permissions'
import { WORKSPACE_ROLES } from '@/types/roles'

describe('Permission Hierarchy', () => {
  it('admin level > manager level > employee level', () => {
    expect(ROLE_LEVEL.admin).toBeGreaterThan(ROLE_LEVEL.manager)
    expect(ROLE_LEVEL.manager).toBeGreaterThan(ROLE_LEVEL.employee)
  })

  it('every capability maps to a valid role', () => {
    for (const capability of Object.keys(CAPABILITY_LEVEL)) {
      expect(WORKSPACE_ROLES).toContain(CAPABILITY_LEVEL[capability as keyof typeof CAPABILITY_LEVEL])
    }
  })

  it('requires a role to use any permission', () => {
    expect(hasPermission(null, 'members:invite:employee')).toBe(false)
    expect(hasPermission(undefined, 'content:create')).toBe(false)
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
    expect(hasPermission('employee', 'tasks:create')).toBe(false)
  })

  it('manager can create and update any task', () => {
    expect(hasPermission('manager', 'tasks:create')).toBe(true)
    expect(hasPermission('manager', 'tasks:update:any')).toBe(true)
    expect(hasPermission('manager', 'tasks:update:assigned')).toBe(true)
  })

  it('admin can create and update any task', () => {
    expect(hasPermission('admin', 'tasks:create')).toBe(true)
    expect(hasPermission('admin', 'tasks:update:any')).toBe(true)
  })

  it('employee never sees invited_by details', () => {
    expect(hasPermission('employee', 'members:view-invited-by')).toBe(false)
    expect(hasPermission('manager', 'members:view-invited-by')).toBe(true)
  })

  it('only admins can assign managers', () => {
    expect(hasPermission('admin', 'members:assign-manager')).toBe(true)
    expect(hasPermission('manager', 'members:assign-manager')).toBe(false)
  })
})

describe('Allowed invite roles', () => {
  it('admin can invite managers and employees', () => {
    expect(allowedRolesForInvite('admin')).toEqual(['manager', 'employee'])
  })

  it('manager can only invite employees', () => {
    expect(allowedRolesForInvite('manager')).toEqual(['employee'])
  })

  it('employee or null can invite nobody', () => {
    expect(allowedRolesForInvite('employee')).toEqual([])
    expect(allowedRolesForInvite(null)).toEqual([])
  })
})

describe('Role Migration Mapping', () => {
  it('owner → admin', () => {
    expect(migrateLegacyRole('owner')).toBe('admin')
  })

  it('editor → manager', () => {
    expect(migrateLegacyRole('editor')).toBe('manager')
  })

  it('viewer → employee', () => {
    expect(migrateLegacyRole('viewer')).toBe('employee')
  })

  it('unknown roles fall back to employee', () => {
    expect(migrateLegacyRole('superuser')).toBe('employee')
    expect(migrateLegacyRole(null)).toBe('employee')
  })
})