import { getCurrentPlanInfo, getPlans } from '@/lib/actions/billing'
import { PlansClient } from '@/app/(dashboard)/plans/PlansClient'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function WorkspaceSettingsBillingPage({ params }: PageProps) {
  await params

  const [current, allPlans] = await Promise.all([
    getCurrentPlanInfo(),
    getPlans(),
  ])

  const plans = allPlans.filter((p) => p.name === 'free' || p.name === 'pro')

  return <PlansClient current={current} allPlans={plans} />
}