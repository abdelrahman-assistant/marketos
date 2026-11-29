import { LEGACY_ROLE_MAP } from '@/lib/permissions'
import { isWorkspaceRole, type WorkspaceRole } from '@/types/roles'

export function normalizeRole(value: string | null | undefined): WorkspaceRole {
  if (isWorkspaceRole(value)) return value
  return LEGACY_ROLE_MAP[value ?? ''] ?? 'employee'
}

export function roleLevel(role: WorkspaceRole): number {
  return { admin: 3, manager: 2, employee: 1 }[role]
}
