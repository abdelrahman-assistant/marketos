
import { prisma } from '@/lib/prisma'
import { mapPlan } from '@/lib/mappers'
import type { Plan, Subscription } from '@/types'

export interface WorkspacePlanInfo {
  plan: Plan
  subscription: Subscription
  features: Record<string, unknown>
  usage: {
    workspaces: number
    postsThisMonth: number
    storageMb: number
  }
}

export type SubWithPlan = {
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
  plan: {
    id: string
    name: string
    features: unknown
  } | null
}


import type { ApiCtx } from '../context'
import { requireUserCtx, requireWorkspaceAccessCtx, requireWorkspaceOwnerCtx } from '../guards'
import type { Handler } from '../rpc'
export async function getWorkspacePlanInfo(ctx: ApiCtx | null, workspaceId: string): Promise<WorkspacePlanInfo> {
  const { user } = await requireWorkspaceAccessCtx(ctx, workspaceId)

  const workspaceSub = await prisma.subscription.findFirst({
    where: { workspaceId, deletedAt: null, status: { in: ['active', 'trial'] } },
    orderBy: { startedAt: 'desc' },
    include: { plan: { select: { id: true, name: true, features: true } } },
  })

  let sub: SubWithPlan | null = (workspaceSub as unknown as SubWithPlan) || null

  if (!sub) {
    const userSub = await prisma.subscription.findFirst({
      where: { userId: user.id, status: 'active', deletedAt: null },
      orderBy: { startedAt: 'desc' },
      include: { plan: { select: { id: true, name: true, features: true } } },
    })
    sub = (userSub as unknown as SubWithPlan) || null
  }

  if (sub) {
    return buildPlanInfo(sub as SubWithPlan, workspaceId)
  }

  const setting = await prisma.systemSetting.findUnique({
    where: { key: 'subscription.auto_create_free' },
    select: { value: true },
  })

  const autoCreate = setting ? Boolean(setting.value) : true
  if (!autoCreate) throw new Error('No subscription found for this workspace')

  const freePlan = await prisma.plan.findFirst({
    where: { name: 'free', isActive: true },
  })
  if (!freePlan) throw new Error('No default plan found')

  const newSub = await prisma.subscription.create({
    data: { workspaceId, userId: user.id, planId: freePlan.id, status: 'active' },
    include: { plan: { select: { id: true, name: true, features: true } } },
  })

  return buildPlanInfo(newSub as unknown as SubWithPlan, workspaceId)
}

async function buildPlanInfo(sub: SubWithPlan, workspaceId: string): Promise<WorkspacePlanInfo> {
  const plan = sub.plan as { id: string; name: string; features: unknown }

  const subscription: Subscription = {
    id: sub.id,
    user_id: sub.userId,
    workspace_id: sub.workspaceId ?? null,
    plan_id: sub.planId,
    status: sub.status as Subscription['status'],
    started_at: sub.startedAt.toISOString(),
    expires_at: sub.expiresAt ? sub.expiresAt.toISOString() : null,
    canceled_at: sub.canceledAt ? sub.canceledAt.toISOString() : null,
    trial_started_at: sub.trialStartedAt ? sub.trialStartedAt.toISOString() : null,
    trial_ends_at: sub.trialEndsAt ? sub.trialEndsAt.toISOString() : null,
    grace_period_ends_at: sub.gracePeriodEndsAt ? sub.gracePeriodEndsAt.toISOString() : null,
    payment_provider: sub.paymentProvider ?? null,
    payment_id: sub.paymentId ?? null,
    amount_egp: sub.amountEgp ?? null,
    deleted_at: sub.deletedAt ? sub.deletedAt.toISOString() : null,
  }

  const features: Record<string, unknown> = (plan.features as Record<string, unknown>) || {}

  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1)

  const workspaces = await prisma.workspace.count({
    where: { id: workspaceId, deletedAt: null },
  })

  // Counts only: two scalar queries instead of pulling every content row (and
  // every media array) into memory just to add them up.
  const [monthPosts, mediaAgg] = await Promise.all([
    prisma.content.count({
      where: { workspaceId, deletedAt: null, createdAt: { gte: monthStart, lt: monthEnd } },
    }),
    prisma.$queryRaw<{ n: bigint | null }[]>`
      SELECT COALESCE(SUM(cardinality(media_urls)), 0)::bigint AS n
      FROM content
      WHERE workspace_id = ${workspaceId} AND deleted_at IS NULL`,
  ])
  const mediaCount = Number(mediaAgg[0]?.n ?? 0)
  const storageMb = mediaCount * 2

    return {
    plan: mapPlan({
      id: plan.id,
      name: plan.name,
      priceEgp: 0,
      workspaceLimit: 0,
      postsPerMonth: 0,
      storageMb: 0,
      isActive: true,
      trialDays: 0,
      sortOrder: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null,
      features: plan.features,
    } as never),
    subscription,
    features,
    usage: { workspaces: workspaces || 1, postsThisMonth: monthPosts, storageMb },
  }
}

export async function getPlans(ctx: ApiCtx | null): Promise<Plan[]> {
  requireUserCtx(ctx)

  const plans = await prisma.plan.findMany({
    where: { isActive: true, deletedAt: null },
    orderBy: [{ sortOrder: 'asc' }, { priceEgp: 'asc' }],
  })
  return plans.map(mapPlan)
}

export async function createLead(ctx: ApiCtx | null, email: string, planName: string): Promise<void> {
  requireUserCtx(ctx)

  await prisma.lead.create({ data: { email, planName } })
}

export async function cancelWorkspaceSubscription(ctx: ApiCtx | null, workspaceId: string): Promise<void> {
  const { user } = await requireWorkspaceOwnerCtx(ctx, workspaceId, 'team')

  const setting = await prisma.systemSetting.findUnique({
    where: { key: 'billing.grace_period_days' },
    select: { value: true },
  })
  const graceDays = setting ? Number(setting.value) : 3

  const sub = await prisma.subscription.findFirst({
    where: { workspaceId, status: 'active', deletedAt: null },
    orderBy: { startedAt: 'desc' },
    select: { id: true, expiresAt: true },
  })
  if (!sub) throw new Error('No active subscription found for this workspace')

  const expiresAt = sub.expiresAt || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
  const graceEndsAt = new Date(new Date(expiresAt).getTime() + graceDays * 24 * 60 * 60 * 1000)

  await prisma.subscription.update({
    where: { id: sub.id },
    data: {
      status: 'canceled',
      canceledAt: new Date(),
      expiresAt,
      gracePeriodEndsAt: graceEndsAt,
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

export const subscriptionsHandlers: Record<string, Handler> = {
  getWorkspacePlanInfo: getWorkspacePlanInfo as unknown as Handler,
  getPlans: getPlans as unknown as Handler,
  createLead: createLead as unknown as Handler,
  cancelWorkspaceSubscription: cancelWorkspaceSubscription as unknown as Handler,
}
