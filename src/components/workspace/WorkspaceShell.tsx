'use client'

import { useState } from 'react'
import { usePathname } from 'next/navigation'
import { WorkspaceSidebar, type ShellWorkspace } from './WorkspaceSidebar'
import { WorkspaceHeader, type ShellUser } from './WorkspaceHeader'
import { WorkspaceContentWidth } from './WorkspaceContentWidth'
import type { WorkspaceRole } from '@/types/roles'

export interface WorkspaceShellProps {
  workspace: ShellWorkspace
  user: ShellUser
  role?: WorkspaceRole | null
  unreadCount?: number
  children: React.ReactNode
}

export function WorkspaceShell({ workspace, user, role, unreadCount = 0, children }: WorkspaceShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const pathname = usePathname() ?? ''

  const isSettings = pathname.includes('/settings')

  if (isSettings) {
    return (
      <div className="min-h-screen w-full bg-[var(--color-page)]">
        {children}
      </div>
    )
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[var(--color-page)]">
      <WorkspaceSidebar
        workspace={workspace}
        role={role}
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
      />
      <div className="flex min-w-0 w-full flex-1 flex-col">
        <WorkspaceHeader
          workspace={workspace}
          user={user}
          role={role}
          unreadCount={unreadCount}
          onMenuToggle={() => setMobileOpen(true)}
        />
        <main className="min-h-0 min-w-0 w-full flex-1 overflow-y-auto overflow-x-clip">
          <WorkspaceContentWidth>{children}</WorkspaceContentWidth>
        </main>
      </div>
    </div>
  )
}