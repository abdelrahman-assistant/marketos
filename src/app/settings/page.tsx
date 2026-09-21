import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { getCurrentPlanInfo } from '@/lib/actions/billing'
import { getSubscriptionSettings } from '@/lib/subscription-settings'
import SettingsClient from './SettingsClient'

export default async function SettingsPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  const startOfMonth = new Date()
  startOfMonth.setDate(1)
  startOfMonth.setHours(0, 0, 0, 0)

  const [current, profile, userWorkspaces, subscriptionSettings] = await Promise.all([
    getCurrentPlanInfo(),
    prisma.profile.findUnique({
      where: { userId: user.id },
      select: { displayName: true, avatarUrl: true },
    }),
    prisma.workspace.findMany({
      where: { ownerId: user.id, deletedAt: null },
      select: { id: true },
    }),
    getSubscriptionSettings(),
  ])

  const workspaceIds = userWorkspaces.map((w) => w.id)
  const postsCount =
    workspaceIds.length > 0
      ? await prisma.content.count({
          where: {
            workspaceId: { in: workspaceIds },
            deletedAt: null,
            createdAt: { gte: startOfMonth },
          },
        })
      : 0

  const userData = {
    id: user.id,
    email: user.email,
    displayName: profile?.displayName || user.displayName || '',
    avatarUrl: profile?.avatarUrl || user.avatarUrl || '',
    emailVerified: user.emailVerified,
  }

  const usageStats = {
    workspacesUsed: userWorkspaces.length,
    postsThisMonth: postsCount,
  }

  return (
    <SettingsClient
      current={current}
      subscription={current.subscription}
      user={userData}
      usageStats={usageStats}
      subscriptionSettings={subscriptionSettings}
      userName={userData.displayName || user.email.split('@')[0]}
      userEmail={user.email}
    />
  )
}
