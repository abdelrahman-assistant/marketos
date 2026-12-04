'use client'

import { createContext, useContext } from 'react'
import type { WorkspaceRole } from '@/types/roles'
import type { MemberPermission } from '@/lib/member-permissions'

export interface WorkspaceCaps {
  role: WorkspaceRole | null
  permissions: MemberPermission[]
  /** True when the signed-in user holds one of the eight permissions. */
  can: (permission: MemberPermission) => boolean
}

const CapsContext = createContext<WorkspaceCaps>({ role: null, permissions: [], can: () => false })

export function WorkspaceCapsProvider({
  role,
  permissions,
  children,
}: {
  role: WorkspaceRole | null
  permissions: MemberPermission[]
  children: React.ReactNode
}) {
  const value: WorkspaceCaps = {
    role,
    permissions,
    can: (permission) => permissions.includes(permission),
  }
  return <CapsContext.Provider value={value}>{children}</CapsContext.Provider>
}

/** The current workspace's role and checklist permissions. */
export function useWorkspaceCaps() {
  return useContext(CapsContext)
}
