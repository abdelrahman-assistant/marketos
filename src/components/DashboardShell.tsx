'use server'

import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { Sidebar } from './Sidebar'
import { ContentWidth } from './ContentWidth'
import { getCurrentPlanInfo } from '@/lib/actions/billing'
import { getWorkspaceRole } from '@/lib/actions/members'
import { getUserWorkspaceId } from '@/lib/workspace'
import { isAdminUser } from '@/lib/actions/admin'
import { getUnreadNotificationsCount } from '@/lib/actions/notifications'
import type { WorkspaceRole } from '@/types/roles'
import { Zap } from 'lucide-react'
import { getServerLang, makeServerT } from '@/lib/i18n/server'


export async function DashboardShell({ children }: { children: React.ReactNode }) {
  const t = makeServerT(await getServerLang())
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const {
    data: { user },
  } = await supabase.auth.getUser()

  let workspaceName = 'PortfolioHub'
  let planName = 'free'
  let role: WorkspaceRole | null = null
  let isAdmin = false
  let unreadNotifications = 0

  if (user) {
    const workspaceId = await getUserWorkspaceId()

    if (workspaceId) {
      const { data: ws } = await supabase
        .from('workspaces')
        .select('name')
        .eq('id', workspaceId)
        .single()
      if (ws) workspaceName = ws.name
    }

    if (workspaceId) {
      role = await getWorkspaceRole(workspaceId)
    }

    const planInfo = await getCurrentPlanInfo().catch(() => null)
    if (planInfo) {
      planName = planInfo.plan.name
    }

    isAdmin = await isAdminUser(user.id)

    if (workspaceId) {
      unreadNotifications = await getUnreadNotificationsCount(workspaceId).catch(() => 0)
    }
  }

  const isFree = planName === 'free'

  return (
    <div className="min-h-screen">
       <Sidebar workspaceName={workspaceName} role={role} isAdmin={isAdmin} unreadNotifications={unreadNotifications} />
      <main className="lg:pl-[var(--sidebar-width)] pt-14 lg:pt-0 min-h-screen transition-[padding-left] duration-200 ease-out">
        {isFree && user && (
          <div className="flex items-center justify-center gap-2 border-b border-[var(--ph-gold)]/15 bg-[var(--ph-gold)]/5 py-2 px-4">
            <span className="text-xs text-[var(--color-text-muted)]">
              {t('You&apos;re on the Free plan.')}
            </span>
            <a
              href="/settings"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ph-gold)] hover:underline"
            >
              <Zap className="h-3 w-3" />
              {t('Upgrade')}
            </a>
          </div>
        )}
        <ContentWidth>{children}</ContentWidth>
      </main>
    </div>
  )
}
