import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { getCurrentPlanInfo, getPlans } from '@/lib/actions/billing'
import { PlansClient } from './PlansClient'

export default async function PlansPage() {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const [current, allPlans] = await Promise.all([
    getCurrentPlanInfo(),
    getPlans(),
  ])

  const plans = allPlans.filter((p) => p.name === 'free' || p.name === 'pro')

  return <PlansClient current={current} allPlans={plans} />
}
