
import { prisma } from '@/lib/prisma'
import { mapPlan } from '@/lib/mappers'
import type { Plan, Subscription, Content } from '@/types'

export interface CurrentPlanInfo {
  plan: Plan
  subscription: Subscription
  usage: {
    workspaces: number
    postsThisMonth: number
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


import type { ApiCtx } from '../context'
import { requireUserCtx, requireWorkspaceAccessCtx } from '../guards'
import type { Handler } from '../rpc'
async function computeUsage(user: { id: string }) {
  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString()

  const userWorkspaces = await prisma.workspace.findMany({
    where: { ownerId: user.id, deletedAt: null },
    select: { id: true },
  })
  const workspaceIds = userWorkspaces.map((w) => w.id)

  const workspaces = await prisma.workspace.count({
    where: { ownerId: user.id, deletedAt: null },
  })

  let monthPosts: { id: string }[] = []
  let allContent: { mediaUrls: string[] | null }[] = []

  if (workspaceIds.length > 0) {
    const [monthRes, contentRes] = await Promise.all([
      prisma.content.findMany({
        where: {
          workspaceId: { in: workspaceIds },
          deletedAt: null,
          createdAt: { gte: new Date(monthStart), lt: new Date(monthEnd) },
        },
        select: { id: true },
      }),
      prisma.content.findMany({
        where: { workspaceId: { in: workspaceIds } },
        select: { mediaUrls: true },
      }),
    ])
    monthPosts = monthRes
    allContent = contentRes
  }

  const totalStorage = allContent.reduce((acc, c) => acc + (c.mediaUrls?.length || 0) * 2, 0)

  return {
    workspaces: workspaces || 0,
    postsThisMonth: (monthPosts as Content[])?.length || 0,
    storageMb: totalStorage,
  }
}

export async function getCurrentPlanInfo(ctx: ApiCtx | null): Promise<CurrentPlanInfo> {
  const { user } = requireUserCtx(ctx)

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
        storage_mb: 500,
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
        usage: { workspaces: 0, postsThisMonth: 0, storageMb: 0 },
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
      usage: { workspaces: 0, postsThisMonth: 0, storageMb: 0 },
    }
  }

  const plan = mapPlan(sub.plan)
  const subscription = toSubscriptionType(sub)
  const usage = await computeUsage(user)

  return { plan, subscription, usage }
}

export async function getPlans(ctx: ApiCtx | null): Promise<Plan[]> {
  requireUserCtx(ctx)

  const plans = await prisma.plan.findMany({
    where: { isActive: true },
    orderBy: { priceEgp: 'asc' },
  })

  return plans.map(mapPlan)
}

export async function createLead(ctx: ApiCtx | null, email: string, planName: string) {
  requireUserCtx(ctx)

  await prisma.lead.create({ data: { email, planName } })
}

export async function checkWorkspaceCreationLimit(ctx: ApiCtx | null): Promise<{ allowed: boolean; limit: number; current: number }> {
  const { plan, usage } = await getCurrentPlanInfo(ctx)
  return { allowed: usage.workspaces < plan.workspace_limit, limit: plan.workspace_limit, current: usage.workspaces }
}

export async function checkMonthlyPostLimit(ctx: ApiCtx | null, workspaceId: string): Promise<{ allowed: boolean; limit: number; used: number }> {
  await requireWorkspaceAccessCtx(ctx, workspaceId)

  const sub = await prisma.subscription.findFirst({
    where: { workspaceId, deletedAt: null, status: { in: ['active', 'trial'] } },
    orderBy: { startedAt: 'desc' },
    include: { plan: true },
  })

  const plan = sub?.plan ? mapPlan(sub.plan) : (await getCurrentPlanInfo(ctx)).plan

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


export async function cancelSubscription(ctx: ApiCtx | null) {
  const { user } = requireUserCtx(ctx)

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
}

export async function reactivateSubscription(ctx: ApiCtx | null) {
  const { user } = requireUserCtx(ctx)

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
}

export const billingHandlers: Record<string, Handler> = {
  getCurrentPlanInfo: getCurrentPlanInfo as unknown as Handler,
  getPlans: getPlans as unknown as Handler,
  createLead: createLead as unknown as Handler,
  checkWorkspaceCreationLimit: checkWorkspaceCreationLimit as unknown as Handler,
  checkMonthlyPostLimit: checkMonthlyPostLimit as unknown as Handler,
  cancelSubscription: cancelSubscription as unknown as Handler,
  reactivateSubscription: reactivateSubscription as unknown as Handler,
}
