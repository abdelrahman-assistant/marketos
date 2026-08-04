'use server'

import { revalidatePath } from 'next/cache'
import type { SupabaseClient } from '@supabase/supabase-js'
import { requireUser } from '@/lib/actions/auth'
import type { Plan, Subscription } from '@/types'

export interface WorkspacePlanInfo {
  plan: Plan
  subscription: Subscription
  features: Record<string, unknown>
  usage: {
    workspaces: number
    postsThisMonth: number
    aiToday: number
    storageMb: number
  }
}

interface SubWithPlan {
  id: string
  user_id: string
  workspace_id: string | null
  plan_id: string
  status: string
  started_at: string
  expires_at: string | null
  canceled_at: string | null
  trial_started_at: string | null
  trial_ends_at: string | null
  grace_period_ends_at: string | null
  payment_provider: string | null
  payment_id: string | null
  amount_egp: number | null
  deleted_at: string | null
  plans: Plan | null
}

export async function getWorkspacePlanInfo(workspaceId: string): Promise<WorkspacePlanInfo> {
  const { supabase, user } = await requireUser()

  const { data: workspaceSubs } = await supabase
    .from('subscriptions')
    .select('*, plans(*)')
    .eq('workspace_id', workspaceId)
    .is('deleted_at', null)
    .in('status', ['active', 'trial'])
    .order('started_at', { ascending: false })
    .limit(1)

  let sub = (workspaceSubs?.[0] as unknown as SubWithPlan | undefined) || null

  if (!sub) {
    const { data: userSubs } = await supabase
      .from('subscriptions')
      .select('*, plans(*)')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .is('deleted_at', null)
      .order('started_at', { ascending: false })
      .limit(1)

    sub = (userSubs?.[0] as unknown as SubWithPlan | undefined) || null
  }

  if (sub) {
    return buildPlanInfo(supabase, sub, workspaceId)
  }

  const { data: settings } = await supabase
    .from('system_settings')
    .select('value')
    .eq('key', 'subscription.auto_create_free')
    .maybeSingle()

  const autoCreate = settings ? (settings.value as boolean) : true
  if (!autoCreate) throw new Error('No subscription found for this workspace')

  const { data: freePlan } = await supabase
    .from('plans')
    .select('*')
    .eq('name', 'free')
    .eq('is_active', true)
    .single()

  if (!freePlan) throw new Error('No default plan found')

  const { data: newSub } = await supabase
    .from('subscriptions')
    .insert({
      workspace_id: workspaceId,
      user_id: user.id,
      plan_id: freePlan.id,
      status: 'active',
    })
    .select('*, plans(*)')
    .single()

  if (!newSub) throw new Error('Failed to create subscription')

  return buildPlanInfo(supabase, newSub as unknown as SubWithPlan, workspaceId)
}

async function buildPlanInfo(supabase: SupabaseClient, sub: SubWithPlan, workspaceId: string): Promise<WorkspacePlanInfo> {
  const plan = sub.plans as Plan

  const subscription = {
    id: sub.id,
    user_id: sub.user_id,
    workspace_id: sub.workspace_id ?? null,
    plan_id: sub.plan_id,
    status: sub.status,
    started_at: sub.started_at,
    expires_at: sub.expires_at ?? null,
    canceled_at: sub.canceled_at ?? null,
    trial_started_at: sub.trial_started_at ?? null,
    trial_ends_at: sub.trial_ends_at ?? null,
    grace_period_ends_at: sub.grace_period_ends_at ?? null,
    payment_provider: sub.payment_provider ?? null,
    payment_id: sub.payment_id ?? null,
    amount_egp: sub.amount_egp ?? null,
    deleted_at: sub.deleted_at ?? null,
  } as Subscription

  const { data: featureRows } = await supabase
    .from('plan_features')
    .select('feature_key, feature_value')
    .eq('plan_id', plan.id)

  const features: Record<string, unknown> = {}
  for (const f of featureRows || []) {
    features[f.feature_key] = f.feature_value
  }

  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString()

  const [{ count: workspaces }] = await Promise.all([
    supabase.from('workspaces').select('*', { count: 'exact', head: true }).eq('id', workspaceId).is('deleted_at', null),
  ])

  let monthPosts = 0
  let storageMb = 0

  const { data: content } = await supabase
    .from('content')
    .select('media_urls, created_at')
    .eq('workspace_id', workspaceId)
    .is('deleted_at', null)

  const contentList = (content || []) as { media_urls: string[] | null; created_at: string }[]

  monthPosts = contentList.filter((c) => c.created_at >= monthStart && c.created_at < monthEnd).length
  storageMb = contentList.reduce((acc: number, c: { media_urls: string[] | null }) => acc + (c.media_urls?.length || 0) * 2, 0)

  return {
    plan,
    subscription,
    features,
    usage: { workspaces: workspaces || 1, postsThisMonth: monthPosts, aiToday: 0, storageMb },
  }
}

export async function getPlans(): Promise<Plan[]> {
  const { supabase } = await requireUser()

  const { data } = await supabase
    .from('plans')
    .select('*')
    .eq('is_active', true)
    .is('deleted_at', null)
    .order('sort_order', { ascending: true })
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

export async function cancelWorkspaceSubscription(workspaceId: string) {
  const { supabase, user } = await requireUser()

  const { data: settings } = await supabase
    .from('system_settings')
    .select('value')
    .eq('key', 'billing.grace_period_days')
    .maybeSingle()

  const graceDays = settings ? Number(settings.value) : 3

  const { data: subs } = await supabase
    .from('subscriptions')
    .select('id, expires_at')
    .eq('workspace_id', workspaceId)
    .eq('status', 'active')
    .is('deleted_at', null)
    .order('started_at', { ascending: false })
    .limit(1)

  const sub = subs?.[0] || null

  if (!sub) throw new Error('No active subscription found for this workspace')

  const expiresAt = sub.expires_at || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
  const graceEndsAt = new Date(new Date(expiresAt).getTime() + graceDays * 24 * 60 * 60 * 1000).toISOString()

  const { error } = await supabase
    .from('subscriptions')
    .update({
      status: 'canceled',
      canceled_at: new Date().toISOString(),
      expires_at: expiresAt,
      grace_period_ends_at: graceEndsAt,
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
