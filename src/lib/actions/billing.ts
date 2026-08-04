'use server'

import { revalidatePath } from 'next/cache'
import { requireUser } from '@/lib/actions/auth'
import type { Plan, Subscription, Content } from '@/types'
import type { AiInput, AiOutput } from '@/lib/ai/types'
import { generateAiSuggestions } from '@/lib/ai/service'

export interface CurrentPlanInfo {
  plan: Plan
  subscription: Subscription
  usage: {
    workspaces: number
    postsThisMonth: number
    aiToday: number
    storageMb: number
  }
}

export async function getCurrentPlanInfo(): Promise<CurrentPlanInfo> {
  const { supabase, user } = await requireUser()

  const { data: subs } = await supabase
    .from('subscriptions')
    .select('*, plans(*)')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .is('deleted_at', null)
    .order('started_at', { ascending: false })
    .limit(1)

  let sub = subs?.[0] || null

  if (!sub) {
    const { data: freePlan } = await supabase
      .from('plans')
      .select('*')
      .eq('name', 'free')
      .maybeSingle()

    if (!freePlan) throw new Error('No default plan found')

    const { data: newSub } = await supabase
      .from('subscriptions')
      .insert({ user_id: user.id, plan_id: freePlan.id, status: 'active' })
      .select('*, plans(*)')
      .single()

    if (!newSub) throw new Error('Failed to create subscription')
    sub = newSub
  }

  const plan = sub.plans as Plan
  const subscription = {
    id: sub.id, user_id: sub.user_id, plan_id: sub.plan_id,
    status: sub.status, started_at: sub.started_at,
    expires_at: sub.expires_at, canceled_at: sub.canceled_at,
    payment_provider: sub.payment_provider ?? null,
    payment_id: sub.payment_id ?? null,
    amount_egp: sub.amount_egp ?? null,
  } as Subscription

  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString()
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString()

  const { data: userWorkspaces } = await supabase
    .from('workspaces')
    .select('id')
    .eq('owner_id', user.id)
    .is('deleted_at', null)

  const workspaceIds = (userWorkspaces || []).map((w: { id: string }) => w.id)

  const [{ count: workspaces }] = await Promise.all([
    supabase.from('workspaces').select('*', { count: 'exact', head: true }).eq('owner_id', user.id).is('deleted_at', null),
  ])

  let monthPosts: { id: string }[] = []
  let todayUpdates: { id: string }[] = []
  let allContent: { media_urls: string[] | null }[] = []

  if (workspaceIds.length > 0) {
    const [monthRes, todayRes, contentRes] = await Promise.all([
      supabase.from('content').select('id').in('workspace_id', workspaceIds).gte('created_at', monthStart).lt('created_at', monthEnd).is('deleted_at', null),
      supabase.from('content').select('id').in('workspace_id', workspaceIds).gte('updated_at', todayStart),
      supabase.from('content').select('media_urls').in('workspace_id', workspaceIds),
    ])
    monthPosts = (monthRes.data as { id: string }[]) || []
    todayUpdates = (todayRes.data as { id: string }[]) || []
    allContent = (contentRes.data as { media_urls: string[] | null }[]) || []
  }

  const totalStorage = allContent.reduce((acc, c) => acc + (c.media_urls?.length || 0) * 2, 0)

  return {
    plan,
    subscription,
    usage: {
      workspaces: workspaces || 0,
      postsThisMonth: (monthPosts as Content[] || []).length,
      aiToday: todayUpdates.length,
      storageMb: totalStorage,
    },
  }
}

export async function getPlans(): Promise<Plan[]> {
  const { supabase } = await requireUser()

  const { data } = await supabase
    .from('plans')
    .select('*')
    .eq('is_active', true)
    .order('price_egp', { ascending: true })

  return (data as Plan[]) || []
}

export async function createLead(email: string, planName: string) {
  const { supabase } = await requireUser()

  const { error } = await supabase
    .from('leads')
    .insert({ email, plan_name: planName })

  if (error) throw new Error(error.message)
}

export async function checkAiGenerationLimit(): Promise<{ allowed: boolean; remaining: number; limit: number }> {
  const { plan, usage } = await getCurrentPlanInfo()
  const remaining = Math.max(0, plan.ai_generations_per_day - usage.aiToday)
  return { allowed: remaining > 0, remaining, limit: plan.ai_generations_per_day }
}

export async function checkWorkspaceCreationLimit(): Promise<{ allowed: boolean; limit: number; current: number }> {
  const { plan, usage } = await getCurrentPlanInfo()
  return { allowed: usage.workspaces < plan.workspace_limit, limit: plan.workspace_limit, current: usage.workspaces }
}

export async function checkMonthlyPostLimit(workspaceId: string): Promise<{ allowed: boolean; limit: number; used: number }> {
  const { supabase } = await requireUser()

  const { data: subs } = await supabase
    .from('subscriptions')
    .select('*, plans(*)')
    .eq('workspace_id', workspaceId)
    .is('deleted_at', null)
    .in('status', ['active', 'trial'])
    .order('started_at', { ascending: false })
    .limit(1)

  const plan = (subs?.[0]?.plans as Plan | undefined) || (await getCurrentPlanInfo()).plan

  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString()

  const { count } = await supabase
    .from('content')
    .select('id', { count: 'exact', head: true })
    .eq('workspace_id', workspaceId)
    .gte('created_at', monthStart)
    .lt('created_at', monthEnd)
    .is('deleted_at', null)

  const used = count || 0
  const limit = plan.posts_per_month
  const allowed = limit < 0 || used < limit
  return { allowed, limit, used }
}

export async function checkPublishingAllowed(): Promise<boolean> {
  const { plan } = await getCurrentPlanInfo()
  return plan.has_publishing
}

import { logAiUsage } from './ai-usage'

export async function generateAiWithLimit(input: AiInput & { workspaceId?: string }): Promise<{ output: AiOutput | null; error?: string; quota: { allowed: boolean; remaining: number; limit: number } }> {
  const quota = await checkAiGenerationLimit()
  if (!quota.allowed) {
    return { output: null, quota, error: `AI generation limit reached (${quota.remaining}/${quota.limit} remaining today). Upgrade your plan for more.` }
  }

  try {
    const output = await generateAiSuggestions(input)
    if (input.workspaceId) {
      const { user } = await requireUser()
      logAiUsage(user.id, input.workspaceId, 1, input.actionType)
    }
    return { output, quota }
  } catch (err) {
    return { output: null, quota, error: err instanceof Error ? err.message : 'AI generation failed' }
  }
}

export async function cancelSubscription() {
  const { supabase, user } = await requireUser()

  const { data: subs } = await supabase
    .from('subscriptions')
    .select('id, expires_at, plan_id')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .is('deleted_at', null)
    .order('started_at', { ascending: false })
    .limit(1)

  const sub = subs?.[0] || null

  if (!sub) throw new Error('No active subscription found')

  const expiresAt = sub.expires_at || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()

  const { error } = await supabase
    .from('subscriptions')
    .update({
      status: 'canceled',
      canceled_at: new Date().toISOString(),
      expires_at: expiresAt,
    })
    .eq('id', sub.id)

  if (error) throw new Error(error.message)

  await supabase.from('subscription_events').insert({
    subscription_id: sub.id,
    event_type: 'canceled',
    from_status: 'active',
    to_status: 'canceled',
    created_by: user.id,
    metadata: { reason: 'user_canceled' },
  })

  revalidatePath('/', 'layout')
}

export async function reactivateSubscription() {
  const { supabase, user } = await requireUser()

  const { data: subs } = await supabase
    .from('subscriptions')
    .select('id, plan_id, expires_at')
    .eq('user_id', user.id)
    .eq('status', 'canceled')
    .is('deleted_at', null)
    .order('started_at', { ascending: false })
    .limit(1)

  const sub = subs?.[0] || null

  if (!sub) throw new Error('No canceled subscription found')

  const now = new Date()
  const expiresAt = sub.expires_at && new Date(sub.expires_at) > now
    ? sub.expires_at
    : new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString()

  const { error } = await supabase
    .from('subscriptions')
    .update({
      status: 'active',
      expires_at: expiresAt,
      canceled_at: null,
    })
    .eq('id', sub.id)

  if (error) throw new Error(error.message)

  await supabase.from('subscription_events').insert({
    subscription_id: sub.id,
    event_type: 'reactivated',
    from_status: 'canceled',
    to_status: 'active',
    created_by: user.id,
    metadata: { reason: 'user_reactivated' },
  })

  revalidatePath('/', 'layout')
}
