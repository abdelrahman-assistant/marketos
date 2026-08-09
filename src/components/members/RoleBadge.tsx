import type { WorkspaceRole } from '@/types/roles'

const ROLE_STYLES: Record<WorkspaceRole, string> = {
  admin: 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]',
  manager: 'bg-[var(--color-info)]/10 text-[var(--color-info)]',
  employee: 'bg-[var(--color-text-muted)]/10 text-[var(--color-text-muted)]',
}

const ROLE_LABELS: Record<WorkspaceRole, string> = {
  admin: 'Admin',
  manager: 'Manager',
  employee: 'Employee',
}

interface RoleBadgeProps {
  role: WorkspaceRole
}

export function RoleBadge({ role }: RoleBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${ROLE_STYLES[role]}`}
    >
      {ROLE_LABELS[role]}
    </span>
  )
}