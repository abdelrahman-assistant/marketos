import { redirect } from 'next/navigation'
import { getCurrentPlanInfo, getPlans } from '@/lib/actions/billing'
import { requireWorkspaceAccess } from '@/lib/actions/members'
import { getWorkspaceModuleMinRole } from '@/lib/navigation'
import { PlansClient } from '@/app/(dashboard)/plans/PlansClient'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function WorkspaceSettingsBillingPage({ params }: PageProps) {
  const { id } = await params

  const access = await requireWorkspaceAccess(id, getWorkspaceModuleMinRole('settings/billing') ?? 'viewer').catch(
    () => null,
  )
  if (!access) redirect(`/workspace/${id}/dashboard`)

  const [current, allPlans] = await Promise.all([
    getCurrentPlanInfo(),
    getPlans(),
  ])

  const plans = allPlans.filter((p) => p.name === 'free' || p.name === 'pro')

  return <PlansClient current={current} allPlans={plans} />
}