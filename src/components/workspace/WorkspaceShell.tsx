'use client'

import { useEffect, useState } from 'react'
import { WorkspaceSidebar, type ShellWorkspace } from './WorkspaceSidebar'
import { WorkspaceHeader, type ShellUser } from './WorkspaceHeader'
import { WorkspaceContentWidth } from './WorkspaceContentWidth'
import type { WorkspaceRole } from '@/types/roles'
import { PublishAlertsBanner, type PublishAlerts } from './PublishAlertsBanner'
import { WorkspaceStatusBanner } from './WorkspaceStatusBanner'

export interface WorkspaceShellProps {
  workspace: ShellWorkspace
  user: ShellUser
  role?: WorkspaceRole | null
  unreadCount?: number
  publishAlerts?: PublishAlerts | null
  children: React.ReactNode
}

export function WorkspaceShell({ workspace, user, role, unreadCount = 0, publishAlerts = null, children }: WorkspaceShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    if (!mobileOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [mobileOpen])

  return (
    <div className="flex h-full w-full overflow-hidden bg-[var(--color-page)]">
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
        <WorkspaceStatusBanner status={workspace.status} />
        <PublishAlertsBanner workspaceId={workspace.id} alerts={publishAlerts} />
        <main className="min-h-0 min-w-0 w-full flex-1 overflow-y-auto overflow-x-clip">
          <WorkspaceContentWidth>{children}</WorkspaceContentWidth>
        </main>
      </div>
    </div>
  )
}