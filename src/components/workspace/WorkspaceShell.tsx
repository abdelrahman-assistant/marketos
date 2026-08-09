'use client'

import { useState } from 'react'
import { WorkspaceSidebar, type ShellWorkspace } from './WorkspaceSidebar'
import { WorkspaceHeader, type ShellUser } from './WorkspaceHeader'
import { WorkspaceContentWidth } from './WorkspaceContentWidth'

export interface WorkspaceShellProps {
  workspace: ShellWorkspace
  user: ShellUser
  children: React.ReactNode
}

export function WorkspaceShell({ workspace, user, children }: WorkspaceShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[var(--color-page)]">
      <WorkspaceSidebar
        workspace={workspace}
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
      />
      <div className="flex min-w-0 w-full flex-1 flex-col">
        <WorkspaceHeader
          workspace={workspace}
          user={user}
          onMenuToggle={() => setMobileOpen(true)}
        />
        <main className="min-h-0 min-w-0 w-full flex-1 overflow-y-auto overflow-x-clip">
          <WorkspaceContentWidth>{children}</WorkspaceContentWidth>
        </main>
      </div>
    </div>
  )
}