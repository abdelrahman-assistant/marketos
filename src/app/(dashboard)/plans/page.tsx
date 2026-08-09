import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { getCurrentPlanInfo, getPlans } from '@/lib/actions/billing'
import { getWorkspaceRole } from '@/lib/actions/members'
import { getUserWorkspaceId } from '@/lib/workspace'
import { PlansClient } from './PlansClient'

export default async function PlansPage() {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  // Billing is an Admin-level area. Managers/Employees get routed to their
  // workspace dashboard instead of the organization Billing pages.
  const workspaceId = await getUserWorkspaceId()
  if (workspaceId) {
    const role = await getWorkspaceRole(workspaceId)
    if (role && role !== 'admin') redirect(`/workspace/${workspaceId}/dashboard`)
  }

  const [current, allPlans] = await Promise.all([
    getCurrentPlanInfo(),
    getPlans(),
  ])

  const plans = allPlans.filter((p) => p.name === 'free' || p.name === 'pro')

  return <PlansClient current={current} allPlans={plans} />
}
