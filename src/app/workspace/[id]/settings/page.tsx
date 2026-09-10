import { notFound, redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { getCurrentPlanInfo, getPlans } from '@/lib/actions/billing'
import { getWorkspaceRole, requireWorkspaceAccess } from '@/lib/actions/members'
import { getWorkspaceModuleMinRole } from '@/lib/navigation'
import {
  WorkspaceSettingsClient,
  type SettingsTabId,
  type WorkspaceData,
} from './WorkspaceSettingsClient'

interface PageProps {
  params: Promise<{ id: string }>
  searchParams?: Promise<{ tab?: string }>
}

export default async function WorkspaceSettingsPage({ params, searchParams }: PageProps) {
  const { id } = await params
  const sp = searchParams ? await searchParams : {}

  const access = await requireWorkspaceAccess(id, getWorkspaceModuleMinRole('settings') ?? 'viewer').catch(
    () => null,
  )
  if (!access) redirect(`/workspace/${id}/dashboard`)

  const [workspace, role, currentPlan, allPlans] = await Promise.all([
    prisma.workspace.findUnique({
      where: { id, deletedAt: null },
      select: {
        id: true,
        name: true,
        description: true,
        logoUrl: true,
        themeColor: true,
        suspendedAt: true,
        archivedAt: true,
        ownerId: true,
      },
    }),
    getWorkspaceRole(id),
    getCurrentPlanInfo(),
    getPlans(),
  ])

  if (!workspace) notFound()

  const workspaceData: WorkspaceData = {
    id: workspace.id,
    name: workspace.name,
    description: workspace.description,
    logoUrl: workspace.logoUrl,
    themeColor: workspace.themeColor,
    status: workspace.suspendedAt ? 'paused' : workspace.archivedAt ? 'archived' : 'active',
    isOwner: workspace.ownerId === access.user.id,
  }

  const validTabs: SettingsTabId[] = ['general', 'billing', 'members', 'danger']
  const initialTab: SettingsTabId = validTabs.includes(sp?.tab as SettingsTabId)
    ? (sp.tab as SettingsTabId)
    : 'general'

  return (
    <WorkspaceSettingsClient
      workspace={workspaceData}
      currentPlan={currentPlan}
      allPlans={allPlans}
      subscription={currentPlan.subscription}
      role={role}
      initialTab={initialTab}
    />
  )
}