import {
  ROLE_LEVEL,
  CAPABILITY_LEVEL,
  type Capability,
  type WorkspaceRole,
} from '@/types/roles'

export { ROLE_LEVEL, CAPABILITY_LEVEL }
export type { Capability, WorkspaceRole }

export function hasPermission(
  userRole: WorkspaceRole | null | undefined,
  capability: Capability,
): boolean {
  if (!userRole) return false
  const required = CAPABILITY_LEVEL[capability]
  return ROLE_LEVEL[userRole] >= ROLE_LEVEL[required]
}

export function allowedRolesForInvite(userRole: WorkspaceRole | null | undefined): WorkspaceRole[] {
  if (!userRole) return []
  if (hasPermission(userRole, 'members:invite:manager')) return ['manager', 'employee']
  if (hasPermission(userRole, 'members:invite:employee')) return ['employee']
  return []
}

export function migrateLegacyRole(role: string | null | undefined): WorkspaceRole {
  switch (role) {
    case 'owner':
      return 'admin'
    case 'editor':
      return 'manager'
    case 'viewer':
      return 'employee'
    default:
      return 'employee'
  }
}

export const LEGACY_ROLE_MAP: Record<string, WorkspaceRole> = {
  owner: 'admin',
  editor: 'manager',
  viewer: 'employee',
}