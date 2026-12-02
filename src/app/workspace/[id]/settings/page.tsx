import { notFound, redirect } from 'next/navigation'
import { rpc } from '@/lib/api-client'
import { getCurrentPlanInfo, getPlans } from '@/lib/actions/billing'
import { must, mustAsync } from '@/lib/action-result'
import { getWorkspaceRole, requireWorkspaceAccess } from '@/lib/actions/members'
import { getWorkspaceModuleMinRole } from '@/lib/navigation'
import { getSubscriptionSettings } from '@/lib/subscription-settings'
import { getPaymentEnvironment } from '@/lib/payments/env'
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

  const [workspace, role, currentPlan, allPlans, subscriptionSettings] = await Promise.all([
    rpc<{ id: string; name: string; description: string | null; logoUrl: string | null; themeColor: string | null; suspendedAt: string | null; archivedAt: string | null; ownerId: string } | null>('app', 'workspaceSettingsRow', id),
    getWorkspaceRole(id),
    mustAsync(getCurrentPlanInfo()),
    mustAsync(getPlans()),
    getSubscriptionSettings(),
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
      paymentEnv={await getPaymentEnvironment()}
      subscriptionSettings={subscriptionSettings}
      userName={access.user.displayName || access.user.email.split('@')[0]}
      userEmail={access.user.email}
    />
  )
}