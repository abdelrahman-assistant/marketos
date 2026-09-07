import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { getUserWorkspaceId } from '@/lib/workspace'
import { getOrCreateProfile } from '@/lib/portfolio'
import { WorkspaceHeader, type ShellUser } from '@/components/workspace/WorkspaceHeader'
import { ProfileDashboard } from '@/components/profile/dashboard/ProfileDashboard'
import { ProfileOnboarding } from '@/components/profile/onboarding/ProfileOnboarding'
import { getCurrentPlanInfo } from '@/lib/actions/billing'
import { PRO_PLAN_NAME } from '@/lib/portfolio'

export const dynamic = 'force-dynamic'

export default async function ProfilePage() {
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  const workspaceId = await getUserWorkspaceId()
  const ws = workspaceId
    ? await prisma.workspace.findUnique({
        where: { id: workspaceId },
        select: { id: true, name: true, logoUrl: true, themeColor: true, archivedAt: true, suspendedAt: true },
      })
    : null

  const workspace = ws
    ? {
        id: ws.id,
        name: ws.name,
        logoUrl: ws.logoUrl,
        themeColor: ws.themeColor,
        status: (ws.archivedAt ? 'archived' : ws.suspendedAt ? 'paused' : 'active') as 'active' | 'paused' | 'archived',
      }
    : { id: '', name: 'PortfolioHub', logoUrl: null, themeColor: null, status: 'active' as const }
  const shellUser: ShellUser = {
    name: user.displayName || user.email || 'User',
    email: user.email,
    avatarUrl: user.avatarUrl,
  }

  const profile = await getOrCreateProfile(user)

  const planInfo = await getCurrentPlanInfo().catch(() => null)
  const isPro = planInfo?.plan?.name?.toLowerCase() === PRO_PLAN_NAME

  const pages = await prisma.profilePage.findMany({
    where: { profileId: profile.id },
    include: { sections: { orderBy: { sectionOrder: 'asc' } } },
    orderBy: { pageOrder: 'asc' },
  })

  const projectPages = await prisma.projectPage.findMany({
    where: { profileId: profile.id },
    orderBy: { sortOrder: 'asc' },
  })

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-[var(--color-page)]">
      <WorkspaceHeader
        workspace={workspace}
        user={shellUser}
        role={null}
        pageTitleOverride="بروفايلي"
      />
      <main className="min-h-0 flex-1 overflow-hidden">
        {pages.length === 0 ? (
          <ProfileOnboarding profileId={profile.id} />
        ) : (
          <ProfileDashboard
            profile={profile}
            pages={pages as any}
            projectPages={projectPages as any}
            username={profile.username}
          />
        )}
      </main>
    </div>
  )
}
