'use server'

import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { Sidebar } from './Sidebar'
import { getCurrentPlanInfo } from '@/lib/actions/billing'
import { getWorkspaceRole } from '@/lib/actions/members'
import { Zap } from 'lucide-react'

export async function DashboardShell({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const {
    data: { user },
  } = await supabase.auth.getUser()

  let workspaceName = 'MarketOS'
  let planName = 'free'
  let role: 'owner' | 'editor' | 'viewer' | null = null

  if (user) {
    let workspaceId: string | null = null

    const [{ data: owned }] = await Promise.all([
      supabase
        .from('workspaces')
        .select('id, name')
        .eq('owner_id', user.id)
        .is('deleted_at', null)
        .limit(1),
    ])

    if (owned && owned.length > 0) {
      workspaceId = owned[0].id
      workspaceName = owned[0].name
    } else {
      const { data: memberWorkspaces } = await supabase
        .from('workspace_members')
        .select('workspace_id')
        .eq('user_id', user.id)
        .not('accepted_at', 'is', null)
        .limit(1)

      if (memberWorkspaces && memberWorkspaces.length > 0) {
        workspaceId = memberWorkspaces[0].workspace_id
        const { data: ws } = await supabase
          .from('workspaces')
          .select('name')
          .eq('id', workspaceId)
          .single()
        if (ws) workspaceName = ws.name
      }
    }

    if (workspaceId) {
      role = await getWorkspaceRole(workspaceId)
    }

    const planInfo = await getCurrentPlanInfo().catch(() => null)
    if (planInfo) {
      planName = planInfo.plan.name
    }
  }

  const isFree = planName === 'free'
  let isPlatformOwner = false
  try {
    const { data: isAdmin } = await supabase.rpc('is_platform_admin')
    isPlatformOwner = isAdmin ?? false
  } catch {}

  return (
    <div className="min-h-screen">
      <Sidebar workspaceName={workspaceName} role={role} isPlatformOwner={isPlatformOwner} />
      <main className="lg:pl-64 pt-14 lg:pt-0 min-h-screen">
        {isFree && user && (
          <div className="flex items-center justify-center gap-2 bg-[var(--color-primary)]/5 border-b border-[var(--color-primary)]/10 py-2 px-4">
            <span className="text-xs text-[var(--color-text-muted)]">
              You&apos;re on the Free plan.
            </span>
            <a
              href="/settings"
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-primary)] hover:underline"
            >
              <Zap className="h-3 w-3" />
              Upgrade
            </a>
          </div>
        )}
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </div>
      </main>
    </div>
  )
}
