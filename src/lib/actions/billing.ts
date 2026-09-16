'use server'

import { revalidatePath } from 'next/cache'
import { requireUser } from '@/lib/actions/auth'
import { prisma } from '@/lib/prisma'
import { mapPlan } from '@/lib/mappers'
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

function toSubscriptionType(s: {
  id: string
  userId: string
  workspaceId: string | null
  planId: string
  status: string
  startedAt: Date
  expiresAt: Date | null
  canceledAt: Date | null
  trialStartedAt: Date | null
  trialEndsAt: Date | null
  gracePeriodEndsAt: Date | null
  paymentProvider: string | null
  paymentId: string | null
  amountEgp: number | null
  deletedAt: Date | null
}): Subscription {
  return {
    id: s.id,
    user_id: s.userId,
    workspace_id: s.workspaceId ?? null,
    plan_id: s.planId,
    status: s.status as Subscription['status'],
    started_at: s.startedAt.toISOString(),
    expires_at: s.expiresAt ? s.expiresAt.toISOString() : null,
    canceled_at: s.canceledAt ? s.canceledAt.toISOString() : null,
    trial_started_at: s.trialStartedAt ? s.trialStartedAt.toISOString() : null,
    trial_ends_at: s.trialEndsAt ? s.trialEndsAt.toISOString() : null,
    grace_period_ends_at: s.gracePeriodEndsAt ? s.gracePeriodEndsAt.toISOString() : null,
    payment_provider: s.paymentProvider ?? null,
    payment_id: s.paymentId ?? null,
    amount_egp: s.amountEgp ?? null,
    deleted_at: s.deletedAt ? s.deletedAt.toISOString() : null,
  }
}

async function computeUsage(user: { id: string }) {
  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString()
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString()

  const userWorkspaces = await prisma.workspace.findMany({
    where: { ownerId: user.id, deletedAt: null },
    select: { id: true },
  })
  const workspaceIds = userWorkspaces.map((w) => w.id)

  const workspaces = await prisma.workspace.count({
    where: { ownerId: user.id, deletedAt: null },
  })

  let monthPosts: { id: string }[] = []
  let todayUpdates: { id: string }[] = []
  let allContent: { mediaUrls: string[] | null }[] = []

  if (workspaceIds.length > 0) {
    const [monthRes, todayRes, contentRes] = await Promise.all([
      prisma.content.findMany({
        where: {
          workspaceId: { in: workspaceIds },
          deletedAt: null,
          createdAt: { gte: new Date(monthStart), lt: new Date(monthEnd) },
        },
        select: { id: true },
      }),
      prisma.content.findMany({
        where: { workspaceId: { in: workspaceIds }, updatedAt: { gte: new Date(todayStart) } },
        select: { id: true },
      }),
      prisma.content.findMany({
        where: { workspaceId: { in: workspaceIds } },
        select: { mediaUrls: true },
      }),
    ])
    monthPosts = monthRes
    todayUpdates = todayRes
    allContent = contentRes
  }

  const totalStorage = allContent.reduce((acc, c) => acc + (c.mediaUrls?.length || 0) * 2, 0)

  return {
    workspaces: workspaces || 0,
    postsThisMonth: (monthPosts as Content[])?.length || 0,
    aiToday: todayUpdates.length,
    storageMb: totalStorage,
  }
}

export async function getCurrentPlanInfo(): Promise<CurrentPlanInfo> {
  const { user } = await requireUser()

  const sub = await prisma.subscription.findFirst({
    where: { userId: user.id, status: 'active', deletedAt: null },
    orderBy: { startedAt: 'desc' },
    include: { plan: true },
  })

  if (!sub) {
    const freePlan = await prisma.plan.findFirst({ where: { name: 'free' } })

    if (!freePlan) {
      // Self-heal: the `plans` table has no seeded "free" plan (e.g. migrations
      // haven't been applied/seeded yet). Return a built-in default so plan-gated
      // flows like workspace creation keep working instead of throwing
      // "No default plan found". For real billing, run the plans migrations.
      const defaultFreePlan: Plan = {
        id: '00000000-0000-0000-0000-000000000000',
        name: 'free',
        price_egp: 0,
        workspace_limit: 3,
        posts_per_month: 30,
        ai_generations_per_day: 50,
        storage_mb: 500,
        has_publishing: false,
        is_active: true,
        trial_days: 0,
        sort_order: 0,
        created_at: new Date(0).toISOString(),
        updated_at: new Date(0).toISOString(),
        deleted_at: null,
      }
      return {
        plan: defaultFreePlan,
        subscription: {
          id: '00000000-0000-0000-0000-000000000000',
          user_id: user.id,
          workspace_id: null,
          plan_id: defaultFreePlan.id,
          status: 'active',
          started_at: new Date(0).toISOString(),
          expires_at: null,
          canceled_at: null,
          trial_started_at: null,
          trial_ends_at: null,
          grace_period_ends_at: null,
          payment_provider: null,
          payment_id: null,
          amount_egp: 0,
          deleted_at: null,
        },
        usage: { workspaces: 0, postsThisMonth: 0, aiToday: 0, storageMb: 0 },
      }
    }

    const newSub = await prisma.subscription.create({
      data: {
        userId: user.id,
        planId: freePlan.id,
        status: 'active',
      },
    })
    return {
      plan: mapPlan(freePlan),
      subscription: toSubscriptionType(newSub),
      usage: { workspaces: 0, postsThisMonth: 0, aiToday: 0, storageMb: 0 },
    }
  }

  const plan = mapPlan(sub.plan)
  const subscription = toSubscriptionType(sub)
  const usage = await computeUsage(user)

  return { plan, subscription, usage }
}

export async function getPlans(): Promise<Plan[]> {
  await requireUser()

  const plans = await prisma.plan.findMany({
    where: { isActive: true },
    orderBy: { priceEgp: 'asc' },
  })

  return plans.map(mapPlan)
}

export async function createLead(email: string, planName: string) {
  await requireUser()

  await prisma.lead.create({ data: { email, planName } })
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
  await requireUser()

  const sub = await prisma.subscription.findFirst({
    where: { workspaceId, deletedAt: null, status: { in: ['active', 'trial'] } },
    orderBy: { startedAt: 'desc' },
    include: { plan: true },
  })

  const plan = sub?.plan ? mapPlan(sub.plan) : (await getCurrentPlanInfo()).plan

  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString()

  const used = await prisma.content.count({
    where: {
      workspaceId,
      deletedAt: null,
      createdAt: { gte: new Date(monthStart), lt: new Date(monthEnd) },
    },
  })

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
  const { user } = await requireUser()

  const sub = await prisma.subscription.findFirst({
    where: { userId: user.id, status: 'active', deletedAt: null },
    orderBy: { startedAt: 'desc' },
    select: { id: true, expiresAt: true, planId: true },
  })

  if (!sub) throw new Error('No active subscription found')

  const expiresAt = sub.expiresAt ?? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)

  await prisma.subscription.update({
    where: { id: sub.id },
    data: {
      status: 'canceled',
      canceledAt: new Date(),
      expiresAt,
    },
  })

  await prisma.subscriptionEvent.create({
    data: {
      subscriptionId: sub.id,
      eventType: 'canceled',
      fromStatus: 'active',
      toStatus: 'canceled',
      createdBy: user.id,
      metadata: { reason: 'user_canceled' },
    },
  })

  revalidatePath('/', 'layout')
}

export async function reactivateSubscription() {
  const { user } = await requireUser()

  const sub = await prisma.subscription.findFirst({
    where: { userId: user.id, status: 'canceled', deletedAt: null },
    orderBy: { startedAt: 'desc' },
    select: { id: true, planId: true, expiresAt: true },
  })

  if (!sub) throw new Error('No canceled subscription found')

  const now = new Date()
  const expiresAt =
    sub.expiresAt && sub.expiresAt > now
      ? sub.expiresAt
      : new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)

  await prisma.subscription.update({
    where: { id: sub.id },
    data: {
      status: 'active',
      expiresAt,
      canceledAt: null,
    },
  })

  await prisma.subscriptionEvent.create({
    data: {
      subscriptionId: sub.id,
      eventType: 'reactivated',
      fromStatus: 'canceled',
      toStatus: 'active',
      createdBy: user.id,
      metadata: { reason: 'user_reactivated' },
    },
  })

  revalidatePath('/', 'layout')
}
