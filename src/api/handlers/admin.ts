
import { prisma } from '@/lib/prisma'
import { computeRefundPolicy, REFUND_WINDOW_DAYS } from '@/lib/payments/refund-policy'
import { getProrationPreview, consumeCredit, planPrice } from '@/lib/payments/proration'
import { logAudit, type AuditEntryInput } from '../audit'
import { decryptToken } from '@/lib/crypto'
export { logAudit, type AuditEntryInput } from '../audit'
import { Prisma } from '@prisma/client'

import type { Plan } from '@/types'

export interface AdminUser {
  id: string
  email: string
  display_name: string | null
  avatar_url: string | null
  created_at: string
  last_login: string | null
  status: 'active' | 'inactive' | 'suspended'
  current_plan: string
  workspaces_count: number
  subscriptions: AdminSubscription[]
}

export interface AdminSubscription {
  id: string
  plan_id: string
  plan_name: string
  status: string
  started_at: string
  expires_at: string | null
  amount_egp: number | null
  payment_provider: string | null
}

export interface AdminWorkspace {
  id: string
  name: string
  created_at: string
  owner_id: string
}

export interface AdminStats {
  total_users: number
  active_subscribers: number
  total_revenue: number
  total_workspaces: number
}

export interface SubscriptionRow {
  id: string
  user_id: string
  plan_id: string
  status: string
  started_at: string
  expires_at: string | null
  amount_egp: number | null
  payment_provider: string | null
  plans: { name: string } | null
}


import { evictSessionCache } from '../auth-core'
import type { ApiCtx } from '../context'

import type { Handler } from '../rpc'
async function getAllUsersBatched(opts?: { includeTest?: boolean }) {
  const all: {
    id: string
    email: string | null
    createdAt: Date
    lastLoginAt: Date | null
    metadata: unknown
    suspendedAt: Date | null
  }[] = []
  let skip = 0
  for (;;) {
    const batch = await prisma.user.findMany({
      skip,
      take: 1000,
      orderBy: { createdAt: 'asc' },
      where: opts?.includeTest ? {} : { isTest: false },
      select: { id: true, email: true, createdAt: true, lastLoginAt: true, metadata: true, suspendedAt: true },
    })
    if (batch.length === 0) break
    all.push(...batch)
    if (batch.length < 1000) break
    skip += 1000
  }
  return all
}

async function getCurrentPlansByUser(): Promise<Map<string, string>> {
  const newest = new Map<string, { plan: string; startedAt: string | null }>()
  const subs = await prisma.subscription.findMany({
    where: { status: 'active', deletedAt: null },
    orderBy: { startedAt: 'desc' },
    include: { plan: { select: { name: true } }, user: { select: { isTest: true } } },
  })
  for (const sub of subs) {
    if (sub.user?.isTest) continue
    if (!sub.userId) continue
    const plan = sub.plan?.name || 'free'
    const startedAt = sub.startedAt.toISOString()
    const current = newest.get(sub.userId)
    if (!current || (startedAt && (!current.startedAt || startedAt > current.startedAt))) {
      newest.set(sub.userId, { plan, startedAt })
    }
  }
  const result = new Map<string, string>()
  for (const [userId, value] of newest) {
    result.set(userId, value.plan)
  }
  return result
}

async function getSubscriptionsForUsers(userIds: string[]): Promise<SubscriptionRow[]> {
  if (userIds.length === 0) return []
  const subs = await prisma.subscription.findMany({
    where: { userId: { in: userIds } },
    orderBy: { startedAt: 'desc' },
    include: { plan: { select: { name: true } } },
  })
  return subs.map((sub) => ({
    id: sub.id,
    user_id: sub.userId,
    plan_id: sub.planId,
    status: sub.status,
    started_at: sub.startedAt.toISOString(),
    expires_at: sub.expiresAt ? sub.expiresAt.toISOString() : null,
    amount_egp: sub.amountEgp ?? null,
    payment_provider: sub.paymentProvider ?? null,
    plans: sub.plan ? { name: sub.plan.name } : null,
  }))
}

export async function getAdminStats(): Promise<AdminStats> {
  // These four numbers are the headline on the Overview page and each one links
  // to a page that lists the same rows, so they count the same population the
  // list pages show - test accounts included, nothing silently filtered out.
  const [usersCount, payments, workspacesCount, paidSubs] = await Promise.all([
    prisma.user.count(),
    prisma.payment.findMany({ where: { status: 'completed' }, select: { amountEgp: true } }),
    prisma.workspace.count({ where: { deletedAt: null } }),
    prisma.subscription.findMany({
      where: { status: 'active', deletedAt: null, plan: { priceEgp: { gt: 0 } } },
      select: { userId: true },
    }),
  ])

  const activeSubscriberCount = new Set(paidSubs.map((s) => s.userId)).size

  const totalRevenue = (payments as { amountEgp: number | null }[]).reduce(
    (sum, p) => sum + (p.amountEgp || 0),
    0,
  )

  return {
    total_users: usersCount,
    active_subscribers: activeSubscriberCount,
    total_revenue: totalRevenue,
    total_workspaces: workspacesCount,
  }
}

export async function getAdminUsers(
  page: number = 1,
  limit: number = 20,
  search?: string,
  planFilter?: string,
): Promise<{ users: AdminUser[]; total: number; totalPages: number }> {
  const needsFilter = Boolean(search || planFilter)

  const allUsers = await getAllUsersBatched({ includeTest: true })
  const totalUsers = allUsers.length

  const currentPlans = needsFilter ? await getCurrentPlansByUser() : new Map<string, string>()

  let filtered = allUsers
  if (search) {
    const needle = search.toLowerCase()
    filtered = filtered.filter((u) => {
      const meta = (u.metadata as { display_name?: string } | null) || {}
      const display = typeof meta.display_name === 'string' ? meta.display_name : ''
      return (u.email || '').toLowerCase().includes(needle) || display.toLowerCase().includes(needle)
    })
  }
  if (planFilter) {
    filtered = filtered.filter((u) => (currentPlans.get(u.id) || 'free') === planFilter)
  }

  const total = needsFilter ? filtered.length : totalUsers
  const totalPages = Math.max(1, Math.ceil(total / limit))
  const offset = (page - 1) * limit
  const pageUsers = filtered.slice(offset, offset + limit)

  const users: AdminUser[] = []
  const userIds = pageUsers.map((u) => u.id)

  if (userIds.length > 0) {
    const [subscriptions, workspacesRes, profilesRes] = await Promise.all([
      getSubscriptionsForUsers(userIds),
      prisma.workspace.findMany({
        where: { ownerId: { in: userIds }, deletedAt: null },
        select: { id: true, name: true, ownerId: true, createdAt: true },
      }),
      prisma.profile.findMany({ where: { userId: { in: userIds } } }),
    ])

    const workspacesByUser = new Map<string, AdminWorkspace[]>()
    for (const ws of workspacesRes) {
      if (!workspacesByUser.has(ws.ownerId)) workspacesByUser.set(ws.ownerId, [])
      workspacesByUser.get(ws.ownerId)!.push({
        id: ws.id,
        name: ws.name,
        owner_id: ws.ownerId,
        created_at: ws.createdAt.toISOString(),
      })
    }

    const subscriptionsByUser = new Map<string, AdminSubscription[]>()
    for (const sub of subscriptions) {
      if (!subscriptionsByUser.has(sub.user_id)) subscriptionsByUser.set(sub.user_id, [])
      subscriptionsByUser.get(sub.user_id)!.push({
        id: sub.id,
        plan_id: sub.plan_id,
        plan_name: sub.plans?.name || 'Unknown',
        status: sub.status,
        started_at: sub.started_at,
        expires_at: sub.expires_at,
        amount_egp: sub.amount_egp,
        payment_provider: sub.payment_provider,
      })
    }

    const profilesByUser = new Map<string, { displayName: string | null; avatarUrl: string | null }>()
    for (const profile of profilesRes) {
      profilesByUser.set(profile.userId, { displayName: profile.displayName, avatarUrl: profile.avatarUrl })
    }

    for (const userData of pageUsers) {
      const userId = userData.id
      const userMetadata = (userData.metadata as { display_name?: string; avatar_url?: string } | null) || {}
      const profile = profilesByUser.get(userId)
      const userSubscriptions = subscriptionsByUser.get(userId) || []
      const userWorkspaces = workspacesByUser.get(userId) || []

      const currentPlan = userSubscriptions.find((s) => s.status === 'active')?.plan_name || 'free'

      users.push({
        id: userId,
        email: userData.email || '',
        display_name:
          profile?.displayName || userMetadata.display_name || (userData.email || '').split('@')[0],
        avatar_url: profile?.avatarUrl || userMetadata.avatar_url || null,
        created_at: userData.createdAt.toISOString(),
        last_login: userData.lastLoginAt ? userData.lastLoginAt.toISOString() : null,
        status: userData.suspendedAt ? 'suspended' : 'active',
        current_plan: currentPlan,
        workspaces_count: userWorkspaces.length,
        subscriptions: userSubscriptions,
      })
    }
  }

  return { users, total, totalPages }
}

export async function getUserDetails(userId: string): Promise<AdminUser | null> {
  const userData = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, createdAt: true, lastLoginAt: true, metadata: true, suspendedAt: true },
  })
  if (!userData) return null

  const [subscriptions, workspacesRes, profilesRes] = await Promise.all([
    getSubscriptionsForUsers([userId]),
    prisma.workspace.findMany({
      where: { ownerId: userId, deletedAt: null },
      select: { id: true, name: true, ownerId: true, createdAt: true },
    }),
    prisma.profile.findUnique({ where: { userId } }),
  ])

  const profile = profilesRes
  const userMetadata = (userData.metadata as { display_name?: string; avatar_url?: string } | null) || {}
  const currentPlan = subscriptions.find((s) => s.status === 'active')?.plans?.name || 'free'

  return {
    id: userData.id,
    email: userData.email || '',
    display_name:
      profile?.displayName || userMetadata.display_name || (userData.email || '').split('@')[0],
    avatar_url: profile?.avatarUrl || userMetadata.avatar_url || null,
    created_at: userData.createdAt.toISOString(),
    last_login: userData.lastLoginAt ? userData.lastLoginAt.toISOString() : null,
    status: userData.suspendedAt ? 'suspended' : 'active',
    current_plan: currentPlan,
    workspaces_count: workspacesRes.length,
    subscriptions: subscriptions.map((sub) => ({
      id: sub.id,
      plan_id: sub.plan_id,
      plan_name: sub.plans?.name || 'Unknown',
      status: sub.status,
      started_at: sub.started_at,
      expires_at: sub.expires_at,
      amount_egp: sub.amount_egp,
      payment_provider: sub.payment_provider,
    })),
  }
}

export async function getAllPlans(): Promise<Plan[]> {
  const plans = await prisma.plan.findMany({
    where: { isActive: true, deletedAt: null },
    orderBy: { sortOrder: 'asc' },
  })
  return plans.map((p) => ({
    id: p.id,
    name: p.name,
    price_egp: p.priceEgp,
    price_egp_annual: p.priceEgpAnnual ?? null,
    workspace_limit: p.workspaceLimit,
    posts_per_month: p.postsPerMonth,
    storage_mb: p.storageMb,
    is_active: p.isActive,
    trial_days: p.trialDays,
    sort_order: p.sortOrder,
    created_at: p.createdAt.toISOString(),
    updated_at: p.updatedAt.toISOString(),
    deleted_at: p.deletedAt ? p.deletedAt.toISOString() : null,
    features: (p.features as Record<string, unknown>) ?? undefined,
  }))
}

export async function getUserWorkspaces(userId: string): Promise<AdminWorkspace[]> {
  const workspaces = await prisma.workspace.findMany({
    where: { ownerId: userId, deletedAt: null },
    orderBy: { createdAt: 'desc' },
    select: { id: true, name: true, ownerId: true, createdAt: true },
  })
  return workspaces.map((ws) => ({
    id: ws.id,
    name: ws.name,
    owner_id: ws.ownerId,
    created_at: ws.createdAt.toISOString(),
  }))
}

export async function updateUserPlan(
  userId: string,
  planId: string,
  reason?: string,
  adminId?: string,
  billingCycle: 'monthly' | 'annual' = 'monthly',
  opts?: { prorate?: boolean }
): Promise<{
  error?: string
  proration?: {
    unusedCreditEgp: number
    availableCreditEgp: number
    creditAppliedEgp: number
    newPriceEgp: number
    netDueEgp: number
    remainingDays: number
    totalDays: number
    creditNoteId?: string
  }
}> {
  const plan = await prisma.plan.findUnique({ where: { id: planId } })
  if (!plan) return { error: 'Plan not found' }

  const currentSub = await prisma.subscription.findFirst({
    where: { userId, status: 'active', deletedAt: null },
    orderBy: { startedAt: 'desc' },
    include: { plan: { select: { name: true } } },
  })

  const fromPlanName = currentSub?.plan?.name || 'free'
  const now = new Date()

  // Proration: credit the unused part of the current paid period plus any open
  // credit notes against the new plan's price.
  let proration: NonNullable<Awaited<ReturnType<typeof getProrationPreview>>['breakdown']> | undefined
  if (opts?.prorate) {
    const preview = await getProrationPreview(userId, planId, billingCycle, now)
    if (preview.error) return { error: preview.error }
    proration = preview.breakdown
  }

  const newPriceEgp = planPrice(plan, billingCycle)
  const creditAppliedEgp = proration ? proration.creditAppliedEgp : 0
  const netDueEgp = Math.max(0, newPriceEgp - creditAppliedEgp)

  if (currentSub) {
    await prisma.subscription.update({
      where: { id: currentSub.id },
      data: {
        status: 'canceled',
        canceledAt: now,
        deletedAt: now,
      },
    })

    await prisma.subscriptionEvent.create({
      data: {
        subscriptionId: currentSub.id,
        eventType: 'plan_changed',
        fromStatus: currentSub.status,
        toStatus: 'canceled',
        fromPlanId: currentSub.planId,
        toPlanId: planId,
        createdBy: adminId || userId,
        metadata: { from: currentSub.planId, to: planId, reason: reason ?? null, adminId: adminId ?? null },
      },
    })
  }

  const expiresAt = new Date(Date.now() + (billingCycle === 'annual' ? 365 : 30) * 24 * 60 * 60 * 1000)

  const newSub = await prisma.$transaction(async (tx) => {
    let creditNoteId: string | undefined
    if (proration && proration.unusedCreditEgp > 0 && currentSub) {
      const note = await tx.creditNote.create({
        data: {
          userId,
          subscriptionId: currentSub.id,
          amountEgp: proration.unusedCreditEgp,
          source: 'proration',
          reason: reason ?? null,
          metadata: {
            fromPlan: currentSub.planId,
            toPlan: planId,
            remainingDays: proration.remainingDays,
            totalDays: proration.totalDays,
            adminId: adminId ?? null,
          },
          createdBy: adminId || userId,
        },
      })
      creditNoteId = note.id
    }
    if (creditAppliedEgp > 0) {
      await consumeCredit(tx as unknown as Parameters<typeof consumeCredit>[0], userId, creditAppliedEgp)
    }
    const created = await tx.subscription.create({
      data: {
        userId,
        planId,
        status: 'active',
        startedAt: now,
        expiresAt,
        paymentProvider: 'manual',
        amountEgp: netDueEgp,
      },
    })
    await tx.subscriptionEvent.create({
      data: {
        subscriptionId: created.id,
        eventType: 'created',
        fromStatus: null,
        toStatus: 'active',
        fromPlanId: null,
        toPlanId: planId,
        createdBy: adminId || userId,
        metadata: {
          planId,
          reason: reason ?? null,
          adminId: adminId ?? null,
          manual: true,
          proration: proration
            ? {
                unusedCreditEgp: proration.unusedCreditEgp,
                availableCreditEgp: proration.availableCreditEgp,
                creditAppliedEgp,
                newPriceEgp,
                netDueEgp,
                creditNoteId: creditNoteId ?? null,
              }
            : null,
        },
      },
    })
    return { id: created.id, creditNoteId }
  })

  await logAudit({
    adminId,
    action: 'plan_change',
    targetType: 'user',
    targetUserId: userId,
    reason,
    metadata: {
      from: fromPlanName,
      to: plan.name,
      to_plan_id: planId,
      billingCycle,
      proration: proration
        ? { creditAppliedEgp, netDueEgp, creditNoteId: newSub.creditNoteId ?? null }
        : null,
    },
  })

  if (!proration) return {}
  return {
    proration: {
      unusedCreditEgp: proration.unusedCreditEgp,
      availableCreditEgp: proration.availableCreditEgp,
      creditAppliedEgp,
      newPriceEgp,
      netDueEgp,
      remainingDays: proration.remainingDays,
      totalDays: proration.totalDays,
      creditNoteId: newSub.creditNoteId,
    },
  }
}

export async function getProrationForUser(
  userId: string,
  planId: string,
  billingCycle: 'monthly' | 'annual' = 'monthly'
) {
  const { error, breakdown } = await getProrationPreview(userId, planId, billingCycle)
  if (error) return { error }
  return { proration: breakdown }
}

export interface AdminAuditEntry {
  id: string
  admin_id: string | null
  action: string
  target_type: string
  target_user_id: string | null
  reason: string | null
  metadata: Record<string, unknown>
  created_at: string
}

export async function getAdminAuditLog(opts?: {
  targetUserId?: string
  action?: string
  limit?: number
}): Promise<AdminAuditEntry[]> {
  try {
    const logs = await prisma.adminAuditLog.findMany({
      where: {
        ...(opts?.targetUserId ? { targetUserId: opts.targetUserId } : {}),
        ...(opts?.action ? { action: opts.action } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: opts?.limit || 50,
    })
    return logs.map((row) => ({
      id: row.id,
      admin_id: row.adminId,
      action: row.action,
      target_type: row.targetType,
      target_user_id: row.targetUserId,
      reason: row.reason,
      metadata: (row.metadata as Record<string, unknown>) || {},
      created_at: row.createdAt.toISOString(),
    }))
  } catch (error) {
    console.error('[admin] failed to load audit log:', error)
    return []
  }
}

export interface AdminUserNote {
  id: string
  user_id: string
  admin_id: string | null
  note: string
  created_at: string
}

export async function getUserNotes(userId: string): Promise<AdminUserNote[]> {
  try {
    const notes = await prisma.adminUserNote.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    })
    return notes.map((n) => ({
      id: n.id,
      user_id: n.userId,
      admin_id: n.adminId,
      note: n.note,
      created_at: n.createdAt.toISOString(),
    }))
  } catch (error) {
    console.error('[admin] failed to load user notes:', error)
    return []
  }
}

export async function addUserNote(
  userId: string,
  note: string,
  adminId?: string,
): Promise<{ error?: string }> {
  const trimmed = (note || '').trim()
  if (!trimmed) return { error: 'Note cannot be empty' }

  await prisma.adminUserNote.create({
    data: { userId, adminId: adminId || null, note: trimmed, createdAt: new Date() },
  })

  await logAudit({
    adminId,
    action: 'note_added',
    targetType: 'user',
    targetUserId: userId,
    metadata: { note_length: trimmed.length },
  })
  return {}
}

export async function updateUserInfo(
  userId: string,
  displayName: string,
  email: string,
): Promise<{ error?: string }> {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!email || !emailRegex.test(email)) {
    return { error: 'Invalid email address' }
  }

  await prisma.profile.upsert({
    where: { userId },
    create: { userId, displayName, isAdmin: false },
    update: { displayName },
  })

  evictSessionCache(userId)
  await prisma.user.update({
    where: { id: userId },
    data: { email, displayName },
  })
  return {}
}

export async function deleteUser(userId: string): Promise<{ error?: string }> {
  try {
    const ownedWorkspaces = await prisma.workspace.findMany({
      where: { ownerId: userId, deletedAt: null },
      select: { id: true },
    })
    const workspaceIds = ownedWorkspaces.map((w) => w.id)

    if (workspaceIds.length > 0) {
      await prisma.workspace.deleteMany({ where: { id: { in: workspaceIds } } })
    }

    await prisma.workspaceMember.deleteMany({ where: { userId } })

    await prisma.content.updateMany({ where: { assignedTo: userId }, data: { assignedTo: null } })
    await prisma.content.updateMany({ where: { reviewerId: userId }, data: { reviewerId: null } })

    await prisma.subscription.deleteMany({ where: { userId } })
    await prisma.payment.deleteMany({ where: { userId } })
    await prisma.fcmToken.deleteMany({ where: { userId } })
    await prisma.referral.deleteMany({ where: { OR: [{ userId }, { referredBy: userId }] } })
    await prisma.adminUserNote.deleteMany({ where: { userId } })
    await prisma.adminAuditLog.deleteMany({
      where: { OR: [{ adminId: userId }, { targetUserId: userId }] },
    })

    await prisma.profile.deleteMany({ where: { userId } })
    evictSessionCache(userId)
    await prisma.session.deleteMany({ where: { userId } })
    await prisma.user.delete({ where: { id: userId } })
    return {}
  } catch (err) {
    console.error('[admin] deleteUser failed:', err)
    return { error: (err as Error).message }
  }
}

export interface AnalyticsSeriesPoint {
  date: string
  count: number
}

export interface AnalyticsTopUser {
  user_id: string
  display_name: string | null
  email: string
  workspaces: number
  plan: string
}

export interface AdminAnalytics {
  total_users: number
  active_today: number
  active_week: number
  active_month: number
  new_users_series: AnalyticsSeriesPoint[]
  revenue_series: AnalyticsSeriesPoint[]
  plan_distribution: { plan: string; count: number }[]
  conversion_rate: number
  churn_rate: number
  total_revenue: number
  top_users: AnalyticsTopUser[]
}

const ANALYTICS_PAGE_CAP = 200

async function collectAll<T>(fetcher: (offset: number) => Promise<T[]>): Promise<T[]> {
  const all: T[] = []
  for (let page = 0; page < ANALYTICS_PAGE_CAP; page++) {
    const offset = page * 1000
    const data = await fetcher(offset)
    if (!data || data.length === 0) break
    all.push(...data)
    if (data.length < 1000) break
  }
  return all
}

export async function getAdminAnalytics(): Promise<AdminAnalytics> {
  const now = new Date()
  const dayBucket = (iso: string) => iso.slice(0, 10)

  const startOfDay = new Date(now)
  startOfDay.setHours(0, 0, 0, 0)
  const dayMs = 86_400_000
  const activeDayCutoff = startOfDay.getTime()
  const activeWeekCutoff = activeDayCutoff - 6 * dayMs
  const activeMonthCutoff = activeDayCutoff - 29 * dayMs
  const rangeStart = activeMonthCutoff

  const users = await collectAll<{
    id: string
    email: string | null
    createdAt: Date
    lastLoginAt: Date | null
    metadata: unknown
  }>(async (offset) => {
    return prisma.user.findMany({
      skip: offset,
      take: 1000,
      orderBy: { createdAt: 'asc' },
      where: { isTest: false },
      select: { id: true, email: true, createdAt: true, lastLoginAt: true, metadata: true, suspendedAt: true },
    })
  })

  const newUsersMap = new Map<string, number>()
  let activeToday = 0
  let activeWeek = 0
  let activeMonth = 0

  for (const u of users) {
    const created = dayBucket(u.createdAt.toISOString())
    if (u.createdAt.getTime() >= rangeStart) {
      newUsersMap.set(created, (newUsersMap.get(created) || 0) + 1)
    }
    const last = u.lastLoginAt ? u.lastLoginAt.getTime() : 0
    if (last >= activeDayCutoff) activeToday++
    if (last >= activeWeekCutoff) activeWeek++
    if (last >= activeMonthCutoff) activeMonth++
  }

  const newUsersSeries: AnalyticsSeriesPoint[] = []
  for (let i = 29; i >= 0; i--) {
    const d = new Date(rangeStart + i * dayMs)
    const key = d.toISOString().slice(0, 10)
    newUsersSeries.push({ date: key, count: newUsersMap.get(key) || 0 })
  }

  const payments = await collectAll<{ amountEgp: number | null; createdAt: Date; status: string }>(
    async (offset) => {
      return prisma.payment.findMany({
        skip: offset,
        take: 1000,
        where: { user: { isTest: false } },
        orderBy: { createdAt: 'asc' },
        select: { amountEgp: true, createdAt: true, status: true },
      })
    },
  )
  const revenueMap = new Map<string, number>()
  let totalRevenue = 0
  for (const p of payments) {
    if (p.status !== 'completed') continue
    totalRevenue += p.amountEgp || 0
    const key = dayBucket(p.createdAt.toISOString())
    if (p.createdAt.getTime() >= rangeStart) {
      revenueMap.set(key, (revenueMap.get(key) || 0) + (p.amountEgp || 0))
    }
  }
  const revenueSeries: AnalyticsSeriesPoint[] = newUsersSeries.map((pt) => ({
    date: pt.date,
    count: revenueMap.get(pt.date) || 0,
  }))

  const currentPlans = await getCurrentPlansByUser()
  const planDistribution = new Map<string, number>()
  let currentPaid = 0
  for (const plan of currentPlans.values()) {
    planDistribution.set(plan, (planDistribution.get(plan) || 0) + 1)
    if (plan !== 'free') currentPaid++
  }

  const subs = await collectAll<{ userId: string; plan: { name: string } | null; status: string }>(
    async (offset) => {
      return prisma.subscription.findMany({
        skip: offset,
        take: 1000,
        where: { deletedAt: null, user: { isTest: false } },
        select: { userId: true, status: true, plan: { select: { name: true } } },
      })
    },
  )
  const everPaid = new Set<string>()
  for (const s of subs) {
    const name = s.plan?.name
    if (name && name !== 'free') everPaid.add(s.userId)
  }
  const churnRate = everPaid.size === 0 ? 0 : ((everPaid.size - currentPaid) / everPaid.size) * 100
  const conversionRate = users.length === 0 ? 0 : (currentPaid / users.length) * 100

  const workspaceRows = await collectAll<{ ownerId: string }>(async (offset) => {
    return prisma.workspace.findMany({
      skip: offset,
      take: 1000,
      where: { deletedAt: null, owner: { isTest: false } },
      select: { ownerId: true },
    })
  })
  const wsCount = new Map<string, number>()
  for (const w of workspaceRows) {
    if (!w.ownerId) continue
    wsCount.set(w.ownerId, (wsCount.get(w.ownerId) || 0) + 1)
  }
  const userMeta = new Map(users.map((u) => [u.id, u]))
  const topUsers: AnalyticsTopUser[] = [...wsCount.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([uid, count]) => {
      const u = userMeta.get(uid)
      const meta = (u?.metadata as { display_name?: string } | null) || {}
      return {
        user_id: uid,
        display_name: meta.display_name || null,
        email: u?.email || '',
        workspaces: count,
        plan: currentPlans.get(uid) || 'free',
      }
    })

  return {
    total_users: users.length,
    active_today: activeToday,
    active_week: activeWeek,
    active_month: activeMonth,
    new_users_series: newUsersSeries,
    revenue_series: revenueSeries,
    plan_distribution: [...planDistribution.entries()].map(([plan, count]) => ({ plan, count })),
    conversion_rate: Math.round(conversionRate * 10) / 10,
    churn_rate: Math.round(churnRate * 10) / 10,
    total_revenue: totalRevenue,
    top_users: topUsers,
  }
}

export async function isAdminUser(userId: string): Promise<boolean> {
  const profile = await prisma.profile.findUnique({
    where: { userId },
    select: { isAdmin: true },
  })
  if (profile?.isAdmin) return true
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { isAdmin: true } })
  return user?.isAdmin === true
}

export async function getAdminWorkspaces(
  page = 1,
  limit = 20,
  search?: string,
  status?: string
) {
  const where: Prisma.WorkspaceWhereInput = {
    deletedAt: null,
    ...(search ? {
      OR: [
        { name: { contains: search, mode: 'insensitive' } },
        { owner: { email: { contains: search, mode: 'insensitive' } } }
      ]
    } : {}),
    ...(status === 'suspended' ? { suspendedByAdmin: true } : {}),
    ...(status === 'archived' ? { archivedAt: { not: null } } : {}),
    ...(status === 'active' ? { suspendedByAdmin: false, archivedAt: null } : {}),
  }

  const [workspaces, total] = await Promise.all([
    prisma.workspace.findMany({
      where,
      include: {
        owner: { select: { id: true, email: true, displayName: true } },
        _count: { select: { members: true, content: true } }
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.workspace.count({ where })
  ])

  return {
    workspaces: workspaces.map((w) => ({
      id: w.id,
      name: w.name,
      owner: w.owner,
      membersCount: w._count.members,
      contentCount: w._count.content,
      status: (w.suspendedByAdmin ? 'suspended' : w.archivedAt ? 'archived' : 'active') as 'active' | 'suspended' | 'archived',
      createdAt: w.createdAt.toISOString(),
    })),
    total,
    totalPages: Math.max(1, Math.ceil(total / limit))
  }
}

export async function adminSetWorkspaceStatus(
  workspaceId: string,
  action: 'suspend' | 'unsuspend' | 'archive' | 'restore',
  adminId: string,
  reason?: string
) {
  const data: Record<string, Date | boolean | null> = {}
  if (action === 'suspend') { data.suspendedAt = new Date(); data.suspendedByAdmin = true }
  else if (action === 'unsuspend') { data.suspendedAt = null; data.suspendedByAdmin = false }
  else if (action === 'archive') data.archivedAt = new Date()
  else if (action === 'restore') data.archivedAt = null

  await prisma.workspace.update({ where: { id: workspaceId }, data })
  await logAudit({
    adminId,
    action: `workspace_${action}`,
    targetType: 'workspace',
    targetId: workspaceId,
    reason: reason || '',
    metadata: { action }
  })
}

export async function setUserSuspended(
  userId: string,
  suspend: boolean,
  adminId: string,
  reason?: string
): Promise<{ error?: string }> {
  const target = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, isAdmin: true, email: true } })
  if (!target) return { error: 'User not found' }
  if (target.isAdmin && suspend) return { error: 'Cannot suspend an admin account' }
  await prisma.user.update({
    where: { id: userId },
    data: { suspendedAt: suspend ? new Date() : null },
  })
  if (suspend) {
    await prisma.session.deleteMany({ where: { userId } })
    try {
      const { evictSessionCache } = await import('../auth-core')
      evictSessionCache(userId)
    } catch { /* cache eviction is best-effort */ }
  }
  await logAudit({
    adminId,
    action: suspend ? 'user_suspended' : 'user_activated',
    targetType: 'user',
    targetId: userId,
    reason: reason || '',
    metadata: { email: target.email },
  })
  return {}
}

export async function adminResendVerification(
  userId: string,
  adminId: string
): Promise<{ error?: string }> {
  const target = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, email: true, emailVerified: true, displayName: true } })
  if (!target) return { error: 'User not found' }
  if (target.emailVerified) return { error: 'Email already verified' }
  const { createEmailVerificationToken } = await import('../auth-core')
  const token = await createEmailVerificationToken(target.id)
  const base = process.env.NEXT_PUBLIC_APP_URL || process.env.APP_URL || 'https://marktos.online'
  const url = `${base}/auth/verify?token=${token}`
  const { sendVerifyEmail } = await import('@/lib/resend/send')
  await sendVerifyEmail(target.email, target.displayName || target.email.split('@')[0], url)
  await logAudit({
    adminId,
    action: 'user_verification_resent',
    targetType: 'user',
    targetId: userId,
    reason: '',
    metadata: { email: target.email },
  })
  return {}
}

export async function impersonateUser(
  userId: string,
  adminId: string
): Promise<{ token?: string; error?: string }> {
  const target = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, isAdmin: true, email: true, suspendedAt: true } })
  if (!target) return { error: 'User not found' }
  if (target.isAdmin) return { error: 'Cannot impersonate an admin account' }
  if (target.suspendedAt) return { error: 'Cannot impersonate a suspended account' }
  const { createSession } = await import('../auth-core')
  const token = await createSession(target.id)
  await logAudit({
    adminId,
    action: 'impersonation_started',
    targetType: 'user',
    targetId: userId,
    reason: '',
    metadata: { email: target.email },
  })
  return { token }
}

export async function getAdminWorkspaceDetails(workspaceId: string) {
  const ws = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    include: {
      owner: { select: { id: true, email: true, displayName: true, isTest: true } },
      members: { include: { user: { select: { id: true, email: true, displayName: true } } } },
    },
  })
  if (!ws) return null
  const socialAccounts = await prisma.socialAccount.findMany({
    where: { workspaceId },
    select: { id: true, network: true, handle: true, status: true, createdAt: true },
  })
  const [mediaAgg, contentCount, latestContent, latestMedia, ownerSub] = await Promise.all([
    prisma.media.aggregate({ where: { workspaceId }, _sum: { sizeBytes: true }, _count: { _all: true } }),
    prisma.content.count({ where: { workspaceId } }),
    prisma.content.findFirst({ where: { workspaceId }, orderBy: { updatedAt: 'desc' }, select: { updatedAt: true } }),
    prisma.media.findFirst({ where: { workspaceId }, orderBy: { createdAt: 'desc' }, select: { createdAt: true } }),
    prisma.subscription.findFirst({
      where: { userId: ws.ownerId, status: { in: ['active', 'trial'] }, deletedAt: null },
      include: { plan: { select: { name: true, storageMb: true, channelsLimit: true } } },
      orderBy: { startedAt: 'desc' },
    }),
  ])
  const activityDates = [ws.updatedAt, latestContent?.updatedAt, latestMedia?.createdAt].filter(Boolean) as Date[]
  const lastActivity = activityDates.length ? new Date(Math.max(...activityDates.map((d) => d.getTime()))) : null
  return {
    id: ws.id,
    name: ws.name,
    createdAt: ws.createdAt.toISOString(),
    suspendedAt: ws.suspendedByAdmin && ws.suspendedAt ? ws.suspendedAt.toISOString() : null,
    archivedAt: ws.archivedAt ? ws.archivedAt.toISOString() : null,
    owner: ws.owner,
    members: ws.members.map((m) => ({ id: m.user?.id || m.id, email: m.user?.email || m.email || '', displayName: m.user?.displayName || null, role: m.role })),
    channels: socialAccounts.map((a) => ({ id: a.id, network: a.network, handle: a.handle, status: a.status, createdAt: a.createdAt.toISOString() })),
    storageBytes: mediaAgg._sum.sizeBytes || 0,
    mediaCount: mediaAgg._count._all,
    contentCount,
    lastActivityAt: lastActivity ? lastActivity.toISOString() : null,
    planName: ownerSub?.plan?.name || 'free',
    planStorageMb: ownerSub?.plan?.storageMb ?? null,
    planChannelsLimit: ownerSub?.plan?.channelsLimit ?? null,
  }
}

export async function getAdminPayments(
  page = 1,
  limit = 20,
  status?: string
) {
  const where: Prisma.PaymentWhereInput = status ? { status } : {}
  const [payments, total] = await Promise.all([
    prisma.payment.findMany({
      where,
      include: {
        user: { select: { id: true, email: true, displayName: true } },
        subscription: { include: { plan: { select: { name: true } } } }
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.payment.count({ where })
  ])
  return {
    payments: payments.map((p) => ({
      id: p.id,
      orderId: p.orderId,
      amountEgp: p.amountEgp,
      currency: p.currency,
      status: p.status,
      provider: p.provider,
      createdAt: p.createdAt.toISOString(),
      completedAt: p.completedAt ? p.completedAt.toISOString() : null,
      user: p.user,
      planName: p.subscription?.plan?.name || null,
    })),
    total,
    totalPages: Math.max(1, Math.ceil(total / limit))
  }
}

export interface AdminPublishingStats {
  published: number
  scheduled: number
  failed: number
  queued: number
  recent: {
    id: string
    workspace: string
    provider: string
    text: string
    status: string
    error: string | null
    createdAt: string
  }[]
}

/** Publishing health for the admin Publishing page: the numbers plus the last jobs. */
export async function getAdminPublishingStats(): Promise<AdminPublishingStats> {
  const [published, scheduled, failed, queued, recent] = await Promise.all([
    prisma.publishJob.count({ where: { status: 'published' } }),
    prisma.publishJob.count({ where: { status: { in: ['scheduled', 'queued'] } } }),
    prisma.publishJob.count({ where: { status: 'failed' } }),
    prisma.publishJob.count({ where: { status: 'queued' } }),
    prisma.publishJob.findMany({
      orderBy: { createdAt: 'desc' },
      take: 20,
      select: {
        id: true,
        provider: true,
        text: true,
        status: true,
        error: true,
        createdAt: true,
        workspace: { select: { name: true } },
      },
    }),
  ])

  return {
    published,
    scheduled,
    failed,
    queued,
    recent: recent.map((job) => ({
      id: job.id,
      workspace: job.workspace?.name || '-',
      provider: job.provider,
      text: (job.text || '').slice(0, 120),
      status: job.status,
      error: job.error,
      createdAt: job.createdAt.toISOString(),
    })),
  }
}

export async function getAdminSubscriptions(
  page = 1,
  limit = 20,
  status?: string,
  planId?: string
) {
  const where: Prisma.SubscriptionWhereInput = {
    deletedAt: null,
    ...(status ? { status } : {}),
    ...(planId ? { planId } : {}),
  }
  const [subs, total] = await Promise.all([
    prisma.subscription.findMany({
      where,
      include: {
        user: { select: { id: true, email: true, displayName: true } },
        plan: { select: { id: true, name: true, priceEgp: true, priceEgpAnnual: true } }
      },
      orderBy: { startedAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.subscription.count({ where })
  ])
  const ids = subs.map((s) => s.id)
  const paid = ids.length
    ? await prisma.payment.findMany({
        where: { subscriptionId: { in: ids }, provider: 'xpay', status: 'completed' },
        orderBy: { createdAt: 'desc' },
        select: { id: true, subscriptionId: true, amountEgp: true, completedAt: true, createdAt: true, metadata: true },
      })
    : []
  const lastPaymentBySub = new Map<string, { id: string; amountEgp: number; paidAt: string | null; refundedEgp: number; refundableEgp: number; refundEligible: boolean; refundDaysLeft: number }>()
  for (const p of paid) {
    if (!p.subscriptionId || lastPaymentBySub.has(p.subscriptionId)) continue
    const meta = (p.metadata || {}) as Record<string, unknown>
    const refunds = Array.isArray(meta.refunds) ? (meta.refunds as { amount_egp?: number }[]) : []
    const refundedEgp = refunds.reduce((sum, r) => sum + (typeof r.amount_egp === 'number' ? r.amount_egp : 0), 0)
    const rowSub = subs.find((x) => x.id === p.subscriptionId)
    const policy = computeRefundPolicy({
      paidAt: p.completedAt ?? p.createdAt,
      amountEgp: p.amountEgp,
      periodStart: rowSub?.startedAt ?? null,
      periodEnd: rowSub?.expiresAt ?? null,
      alreadyRefundedEgp: refundedEgp,
    })
    lastPaymentBySub.set(p.subscriptionId, {
      id: p.id,
      amountEgp: p.amountEgp,
      paidAt: p.completedAt ? p.completedAt.toISOString() : null,
      refundedEgp,
      refundableEgp: policy.maxRefundEgp,
      refundEligible: policy.eligible,
      refundDaysLeft: policy.daysLeft,
    })
  }
  return {
    subscriptions: subs.map((s) => ({
      id: s.id,
      userId: s.userId,
      user: s.user,
      planId: s.planId,
      plan: s.plan,
      status: s.status,
      paymentProvider: s.paymentProvider,
      paymentId: s.paymentId,
      amountEgp: s.amountEgp,
      startedAt: s.startedAt.toISOString(),
      expiresAt: s.expiresAt ? s.expiresAt.toISOString() : null,
      canceledAt: s.canceledAt ? s.canceledAt.toISOString() : null,
      lastPayment: lastPaymentBySub.get(s.id) ?? null,
    })),
    total,
    totalPages: Math.max(1, Math.ceil(total / limit))
  }
}

const SECRET_SETTING_KEY = /secret|token|api_?key|password|whsec/i

export async function getSystemSettings() {
  const settings = await prisma.systemSetting.findMany({ orderBy: { key: 'asc' } })
  return settings.map((s) => ({
    id: s.id,
    key: s.key,
    // never ship provider secrets to the browser; presence is enough for the UI
    value: SECRET_SETTING_KEY.test(s.key) ? null : s.value,
    type: s.type,
    description: s.description,
  }))
}

export async function updateSystemSetting(
  key: string,
  value: unknown,
  adminId: string
) {
  const setting = await prisma.systemSetting.upsert({
    where: { key },
    update: { value: value as Prisma.InputJsonValue },
    create: { key, value: value as Prisma.InputJsonValue, type: 'json' }
  })
  await logAudit({
    adminId,
    action: 'setting_updated',
    targetType: 'setting',
    targetId: key,
    reason: '',
    metadata: { key, value: /secret|token|api_?key|password/i.test(key) ? '[redacted]' : (value as Record<string, unknown>) }
  })
  return setting
}

export async function getAdminAllPlans() {
  const plans = await prisma.plan.findMany({
    where: { deletedAt: null },
    orderBy: { sortOrder: 'asc' }
  })
  return plans.map((p) => ({
    id: p.id,
    name: p.name,
    priceEgp: p.priceEgp,
    priceEgpAnnual: p.priceEgpAnnual ?? null,
    workspaceLimit: p.workspaceLimit,
    postsPerMonth: p.postsPerMonth,
    storageMb: p.storageMb,
    channelsLimit: p.channelsLimit,
    isActive: p.isActive,
    trialDays: p.trialDays,
    sortOrder: p.sortOrder,
    features: (p.features as Record<string, unknown>) ?? {},
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  }))
}

export async function upsertPlan(
  id: string | null,
  data: {
    name: string
    priceEgp: number
    priceEgpAnnual?: number | null
    workspaceLimit: number
    postsPerMonth: number
    storageMb: number
    channelsLimit?: number
    isActive: boolean
    trialDays: number
    features?: Record<string, unknown>
  },
  adminId: string
) {
  const cleanData = {
    name: data.name,
    priceEgp: data.priceEgp,
    priceEgpAnnual: data.priceEgpAnnual ?? null,
    workspaceLimit: data.workspaceLimit,
    postsPerMonth: data.postsPerMonth,
    storageMb: data.storageMb,
    channelsLimit: data.channelsLimit ?? 100,
    isActive: data.isActive,
    trialDays: data.trialDays,
    features: data.features ? (data.features as Prisma.InputJsonValue) : Prisma.JsonNull,
  }

  const result = id
    ? await prisma.plan.update({ where: { id }, data: cleanData })
    : await prisma.plan.create({ data: { ...cleanData, sortOrder: 99 } })
  
  await logAudit({
    adminId,
    action: id ? 'plan_updated' : 'plan_created',
    targetType: 'plan',
    targetId: result.id,
    reason: '',
    metadata: data
  })
  return result
}


export async function uploadPostOverview(): Promise<{
  configured: boolean
  profiles: number | null
  status: 'ok' | 'error' | 'unconfigured'
  error?: string
  usage?: { plan: string | null; unlimited: boolean; used: number | null; limit: number | null; remaining: number | null; resetsAt: string | null }
}> {
  const row = await prisma.systemSetting.findUnique({ where: { key: 'social.uploadpost' } })
  const apiKey = String(((row?.value ?? {}) as { apiKey?: string }).apiKey || process.env.UPLOADPOST_API_KEY || '').trim()
  if (!apiKey) return { configured: false, profiles: null, status: 'unconfigured' }
  try {
    const { listProfiles } = await import('@/lib/publishing/uploadpost')
    const { planUsage } = await import('@/lib/publishing/uploadpost')
    const profiles = await listProfiles({ apiKey })
    const usage = await planUsage({ apiKey }).catch(() => undefined)
    return { configured: true, profiles: profiles.length, status: 'ok', ...(usage ? { usage } : {}) }
  } catch (e) {
    return { configured: true, profiles: null, status: 'error', error: e instanceof Error ? e.message : 'Check failed' }
  }
}

/**
 * Channel passes switch (billing.per_channel_enabled). Off means connecting and
 * publishing on a channel are free; on means each channel needs a paid pass.
 * Read straight from system_settings so flipping it takes effect immediately.
 */
export async function channelBillingOverview(): Promise<{ enabled: boolean; prices: { default: number; networks: Record<string, number> } }> {
  const { isPerChannelBillingEnabled, getChannelPrices } = await import('@/lib/billing/channels')
  return { enabled: await isPerChannelBillingEnabled(), prices: await getChannelPrices() }
}

export async function setChannelBillingEnabled(enabled: boolean, adminId: string): Promise<{ enabled: boolean }> {
  const on = Boolean(enabled)
  await prisma.systemSetting.upsert({
    where: { key: 'billing.per_channel_enabled' },
    update: { value: on as Prisma.InputJsonValue },
    create: { key: 'billing.per_channel_enabled', value: on as Prisma.InputJsonValue, type: 'json' },
  })
  await logAudit({ adminId, action: 'setting_updated', targetType: 'setting', targetId: 'billing.per_channel_enabled', reason: '', metadata: { key: 'billing.per_channel_enabled', value: on } })
  return { enabled: on }
}

/** Save (or clear) the Upload-Post key, after checking it against the API. */
export async function setUploadPostKey(key: string, adminId: string): Promise<{ configured: boolean; profiles: number | null; verified: boolean; error?: string }> {
  const apiKey = String(key || '').trim()
  if (!apiKey) {
    await prisma.systemSetting.deleteMany({ where: { key: 'social.uploadpost' } })
    await logAudit({ adminId, action: 'setting_updated', targetType: 'setting', targetId: 'social.uploadpost', reason: '', metadata: { key: 'social.uploadpost', value: '[cleared]' } })
    return { configured: false, profiles: null, verified: true }
  }
  let profiles: number | null = null
  let verified = false
  let error: string | undefined
  try {
    const { listProfiles } = await import('@/lib/publishing/uploadpost')
    profiles = (await listProfiles({ apiKey })).length
    verified = true
  } catch (e) {
    // A rejected key is not saved: the admin should see the provider's answer first.
    error = e instanceof Error ? e.message : 'Check failed'
    if (/rejected the API key|not a valid/i.test(error)) return { configured: false, profiles: null, verified: false, error }
  }
  await prisma.systemSetting.upsert({
    where: { key: 'social.uploadpost' },
    update: { value: { apiKey } as Prisma.InputJsonValue },
    create: { key: 'social.uploadpost', value: { apiKey } as Prisma.InputJsonValue, type: 'json' },
  })
  await logAudit({ adminId, action: 'setting_updated', targetType: 'setting', targetId: 'social.uploadpost', reason: '', metadata: { key: 'social.uploadpost', value: '[redacted]', profiles, verified } })
  return { configured: true, profiles, verified, error }
}

/** Point Upload-Post result webhooks at this deployment and store the signing secret. */
export async function enableUploadPostWebhooks(): Promise<{ ok: boolean; url?: string; error?: string }> {
  const row = await prisma.systemSetting.findUnique({ where: { key: 'social.uploadpost' } })
  const value = (row?.value ?? {}) as { apiKey?: string; webhookSecret?: string; webhookUrl?: string }
  const apiKey = String(value.apiKey || '').trim()
  if (!apiKey) return { ok: false, error: 'Save the Upload-Post API key first' }
  const site = (process.env.NEXT_PUBLIC_APP_URL || 'https://marktos.online').replace(/\/$/, '')
  const url = `${site}/api/webhooks/uploadpost`
  try {
    const { setResultWebhook } = await import('@/lib/publishing/uploadpost')
    const secret = await setResultWebhook({ apiKey }, url, [
      'upload_completed',
      'social_account_connected',
      'social_account_disconnected',
      'social_account_reauth_required',
      'comment_received',
      'dm_received',
    ])
    await prisma.systemSetting.update({ where: { key: 'social.uploadpost' }, data: { value: { ...value, webhookSecret: secret, webhookUrl: url } } })
    return { ok: true, url }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Failed' }
  }
}

export async function getGlobalAuditLog(
  page = 1,
  limit = 50,
  filters?: { action?: string; adminId?: string; targetUserId?: string }
) {
  const where: Prisma.AdminAuditLogWhereInput = {
    ...(filters?.action ? { action: { contains: filters.action, mode: 'insensitive' } } : {}),
    ...(filters?.adminId ? { adminId: filters.adminId } : {}),
    ...(filters?.targetUserId ? { targetUserId: filters.targetUserId } : {}),
  }
  const [logs, total] = await Promise.all([
    prisma.adminAuditLog.findMany({
      where,
      include: {
        admin: { select: { email: true, displayName: true } },
        targetUser: { select: { email: true, displayName: true } }
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.adminAuditLog.count({ where })
  ])
  return {
    logs: logs.map((l) => ({
      id: l.id,
      adminId: l.adminId,
      admin: l.admin,
      action: l.action,
      targetType: l.targetType,
      targetId: l.targetId,
      targetUserId: l.targetUserId,
      targetUser: l.targetUser,
      reason: l.reason,
      metadata: (l.metadata as Record<string, unknown>) || {},
      createdAt: l.createdAt.toISOString(),
    })),
    total,
    totalPages: Math.max(1, Math.ceil(total / limit))
  }
}

export async function adminGrantManualSubscription(
  userId: string,
  planName: 'pro',
  billingCycle: 'monthly' | 'annual',
  adminId: string,
  reason: string
) {
  const plan = await prisma.plan.findFirst({ where: { name: planName, isActive: true } })
  if (!plan) throw new Error('Plan not found')

  return updateUserPlan(userId, plan.id, reason, adminId, billingCycle)
}

// ============================================================
// MANUAL SUBSCRIPTION MANAGEMENT (WhatsApp flow)
// Schema note: Subscription uses startedAt/expiresAt + paymentProvider/
// paymentId/amountEgp; events use eventType; audit uses action/reason/metadata.
// ============================================================

export async function requireAdminSession(ctx: ApiCtx | null) {
  const user = (ctx?.user ?? null)
  if (!user) return { error: 'Unauthorized' as const, adminId: null as string | null }
  const admin = await isAdminUser(user.id)
  if (!admin) return { error: 'Forbidden' as const, adminId: null as string | null }
  return { error: undefined as string | undefined, adminId: user.id as string }
}

export interface ManualSubscriptionInput {
  cycle: 'monthly' | 'annual'
  startDate: string | Date
  endDate: string | Date
  note?: string
}

export async function activateManualSubscription(ctx: ApiCtx | null, 
  userId: string,
  data: ManualSubscriptionInput,
): Promise<{ success?: boolean; error?: string }> {
  const { error, adminId } = await requireAdminSession(ctx)
  if (error || !adminId) return { error }

  const startDate = new Date(data.startDate)
  const endDate = new Date(data.endDate)
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    return { error: 'Invalid start or end date' }
  }
  if (endDate <= startDate) {
    return { error: 'End date must be after start date' }
  }

  const plan =
    (await prisma.plan.findFirst({ where: { name: 'pro', isActive: true } })) ||
    (await prisma.plan.findFirst({ where: { name: 'pro' } }))
  if (!plan) return { error: 'Pro plan not found' }

  const now = new Date()
  const existingActive = await prisma.subscription.findMany({
    where: { userId, status: 'active', deletedAt: null },
    select: { id: true, status: true, planId: true },
  })
  for (const sub of existingActive) {
    await prisma.subscription.update({
      where: { id: sub.id },
      data: { status: 'canceled', canceledAt: now, deletedAt: now },
    })
    await prisma.subscriptionEvent.create({
      data: {
        subscriptionId: sub.id,
        eventType: 'canceled',
        fromStatus: 'active',
        toStatus: 'canceled',
        fromPlanId: sub.planId,
        toPlanId: plan.id,
        createdBy: adminId,
        metadata: { reason: 'replaced_by_manual_activation', adminId },
      },
    })
  }

  const amountEgp = data.cycle === 'annual' ? (plan.priceEgpAnnual ?? 999) : plan.priceEgp

  const newSub = await prisma.subscription.create({
    data: {
      userId,
      planId: plan.id,
      status: 'active',
      startedAt: startDate,
      expiresAt: endDate,
      paymentProvider: 'manual',
      paymentId: `manual_${Date.now()}`,
      amountEgp,
    },
  })

  await prisma.subscriptionEvent.create({
    data: {
      subscriptionId: newSub.id,
      eventType: 'created',
      fromStatus: null,
      toStatus: 'active',
      fromPlanId: null,
      toPlanId: plan.id,
      createdBy: adminId,
      metadata: {
        manual: true,
        provider: 'manual',
        cycle: data.cycle,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        note: data.note ?? null,
      },
    },
  })

  await logAudit({
    adminId,
    action: 'MANUAL_SUBSCRIPTION_ACTIVATED',
    targetType: 'user',
    targetUserId: userId,
    reason: data.note?.trim() ? data.note.trim() : null,
    metadata: {
      cycle: data.cycle,
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      note: data.note ?? null,
      planId: plan.id,
      subscriptionId: newSub.id,
    },
  })

  // Trigger 2 — subscription activated (fire-and-forget, never breaks activation)
  try {
    const { sendFcmToUser } = await import('@/lib/fcm/send')
    const { FCM_MESSAGES } = await import('@/lib/fcm/messages')
    const { formatDateArUTC } = await import('@/lib/format-date')
    sendFcmToUser(
      userId,
      FCM_MESSAGES.SUBSCRIPTION_ACTIVATED('Pro', formatDateArUTC(endDate)),
      undefined,
      'SUBSCRIPTION_ACTIVATED',
      '/settings'
    ).catch(() => {})
  } catch {
    // FCM must never break activation
  }
  return { success: true }
}

export async function cancelManualSubscription(ctx: ApiCtx | null, 
  userId: string,
  note?: string,
): Promise<{ success?: boolean; error?: string }> {
  const { error, adminId } = await requireAdminSession(ctx)
  if (error || !adminId) return { error }

  const sub = await prisma.subscription.findFirst({
    where: { userId, status: 'active', deletedAt: null },
    orderBy: { startedAt: 'desc' },
    select: { id: true, planId: true, status: true },
  })
  if (!sub) return { error: 'No active subscription found' }

  const now = new Date()
  await prisma.subscription.update({
    where: { id: sub.id },
    data: { status: 'canceled', canceledAt: now, expiresAt: now },
  })

  await prisma.subscriptionEvent.create({
    data: {
      subscriptionId: sub.id,
      eventType: 'canceled',
      fromStatus: 'active',
      toStatus: 'canceled',
      fromPlanId: sub.planId,
      toPlanId: sub.planId,
      createdBy: adminId,
      metadata: { reason: 'manual_cancel', manual: true, note: note ?? null, adminId },
    },
  })

  await logAudit({
    adminId,
    action: 'MANUAL_SUBSCRIPTION_CANCELED',
    targetType: 'user',
    targetUserId: userId,
    reason: note?.trim() ? note.trim() : null,
    metadata: { subscriptionId: sub.id, note: note ?? null },
  })
  return { success: true }
}

export async function extendManualSubscription(ctx: ApiCtx | null, 
  userId: string,
  days: number,
  note?: string,
  customEndDate?: string,
): Promise<{ success?: boolean; error?: string }> {
  const { error, adminId } = await requireAdminSession(ctx)
  if (error || !adminId) return { error }

  const sub = await prisma.subscription.findFirst({
    where: { userId, status: { in: ['active', 'canceled'] }, deletedAt: null },
    orderBy: { startedAt: 'desc' },
    select: { id: true, planId: true, status: true, expiresAt: true, startedAt: true },
  })
  if (!sub) return { error: 'No subscription found to extend' }

  let newEnd: Date
  if (customEndDate) {
    newEnd = new Date(customEndDate)
    if (Number.isNaN(newEnd.getTime())) return { error: 'Invalid custom end date' }
  } else {
    if (!Number.isFinite(days) || days <= 0) return { error: 'Extension days must be positive' }
    const base = sub.expiresAt && sub.expiresAt > new Date() ? sub.expiresAt : new Date()
    newEnd = new Date(base.getTime() + days * 24 * 60 * 60 * 1000)
  }

  const fromStatus = sub.status
  await prisma.subscription.update({
    where: { id: sub.id },
    data: { status: 'active', expiresAt: newEnd, canceledAt: null },
  })

  await prisma.subscriptionEvent.create({
    data: {
      subscriptionId: sub.id,
      eventType: 'extended',
      fromStatus,
      toStatus: 'active',
      fromPlanId: sub.planId,
      toPlanId: sub.planId,
      createdBy: adminId,
      metadata: {
        reason: 'manual_extend',
        manual: true,
        days: customEndDate ? null : days,
        customEndDate: customEndDate ?? null,
        newEndDate: newEnd.toISOString(),
        note: note ?? null,
        adminId,
      },
    },
  })

  await logAudit({
    adminId,
    action: 'MANUAL_SUBSCRIPTION_EXTENDED',
    targetType: 'user',
    targetUserId: userId,
    reason: note?.trim() ? note.trim() : null,
    metadata: {
      subscriptionId: sub.id,
      days: customEndDate ? null : days,
      customEndDate: customEndDate ?? null,
      newEndDate: newEnd.toISOString(),
      note: note ?? null,
    },
  })

  // Trigger 6 — subscription renewed (fire-and-forget, never breaks extension)
  try {
    const { sendFcmToUser } = await import('@/lib/fcm/send')
    const { FCM_MESSAGES } = await import('@/lib/fcm/messages')
    const { formatDateArUTC } = await import('@/lib/format-date')
    sendFcmToUser(
      userId,
      FCM_MESSAGES.SUBSCRIPTION_RENEWED(formatDateArUTC(newEnd)),
      undefined,
      'SUBSCRIPTION_RENEWED',
      '/settings'
    ).catch(() => {})
  } catch {
    // FCM must never break extension
  }
  return { success: true }
}

/**
 * Issue an XPay invoice for a subscription renewal and send it to the customer.
 * Payment lands through the `invoice.paid` webhook, which extends the period.
 */
export async function adminCreateRenewalInvoice(
  ctx: ApiCtx | null,
  subscriptionId: string,
  billingCycle: 'monthly' | 'annual',
  amountOverrideEgp?: number,
): Promise<{ success?: boolean; error?: string; invoiceUrl?: string; invoiceNumber?: string | null; amountEgp?: number }> {
  const { error, adminId } = await requireAdminSession(ctx)
  if (error || !adminId) return { error }

  const sub = await prisma.subscription.findUnique({
    where: { id: subscriptionId },
    select: {
      id: true,
      userId: true,
      status: true,
      planId: true,
      plan: { select: { name: true, priceEgp: true, priceEgpAnnual: true } },
      user: { select: { email: true, displayName: true } },
    },
  })
  if (!sub) return { error: 'الاشتراك غير موجود' }
  if (!sub.plan) return { error: 'الخطة غير موجودة' }
  if (sub.plan.name === 'free') return { error: 'الخطة المجانية لا تحتاج فاتورة' }

  const listPriceEgp =
    billingCycle === 'annual' ? sub.plan.priceEgpAnnual ?? sub.plan.priceEgp : sub.plan.priceEgp
  if (!listPriceEgp || listPriceEgp <= 0) return { error: 'سعر الخطة غير محدد' }
  // A prorated plan change leaves a net amount due that is lower than the list
  // price; invoice that net amount instead of the full price.
  const override = amountOverrideEgp != null ? Math.round(amountOverrideEgp) : null
  if (override != null && (override <= 0 || override > listPriceEgp)) {
    return { error: 'قيمة الفاتورة غير صحيحة' }
  }
  const amountEgp = override ?? listPriceEgp

  // One open invoice per subscription: re-issue only after the last one closed.
  const pending = await prisma.payment.findFirst({
    where: { subscriptionId: sub.id, provider: 'xpay', status: 'pending' },
    orderBy: { createdAt: 'desc' },
    select: { metadata: true },
  })
  const pendingUrl = pending
    ? (pending.metadata as { hosted_invoice_url?: string }).hosted_invoice_url
    : undefined
  if (pendingUrl) return { success: true, invoiceUrl: pendingUrl, amountEgp }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://marktos.online'
  try {
    const { createXpayInvoice } = await import('@/lib/payments/xpay')
    const cycleLabel = billingCycle === 'annual' ? 'سنوي' : 'شهري'
    const inv = await createXpayInvoice({
      userId: sub.userId,
      userEmail: sub.user?.email,
      userName: sub.user?.displayName,
      description:
        override != null
          ? `MarketOS ${sub.plan.name} — ${cycleLabel} بعد خصم الرصيد غير المستخدم`
          : `MarketOS ${sub.plan.name} — تجديد ${cycleLabel}`,
      amountEgp,
      subscriptionId: sub.id,
      billingCycle,
      daysUntilDue: 7,
      webhookUrl: `${appUrl}/api/payments/webhook/xpay`,
    })

    await prisma.payment.create({
      data: {
        subscriptionId: sub.id,
        userId: sub.userId,
        provider: 'xpay',
        orderId: inv.invoiceId,
        amountEgp,
        currency: 'EGP',
        status: 'pending',
        metadata: {
          kind: override != null ? 'subscription_proration' : 'subscription_renewal',
          invoice_id: inv.invoiceId,
          invoice_number: inv.number,
          hosted_invoice_url: inv.hostedInvoiceUrl,
          billing_cycle: billingCycle,
        },
      },
    })

    await prisma.subscriptionEvent.create({
      data: {
        subscriptionId: sub.id,
        eventType: 'invoice_sent',
        fromStatus: sub.status,
        toStatus: sub.status,
        fromPlanId: sub.planId,
        toPlanId: sub.planId,
        createdBy: adminId,
        metadata: {
          invoice_id: inv.invoiceId,
          invoice_number: inv.number,
          amount_egp: amountEgp,
          billing_cycle: billingCycle,
          hosted_invoice_url: inv.hostedInvoiceUrl,
        },
      },
    })

    await logAudit({
      adminId,
      action: 'SUBSCRIPTION_INVOICE_SENT',
      targetType: 'user',
      targetUserId: sub.userId,
      reason: null,
      metadata: { subscriptionId: sub.id, invoiceId: inv.invoiceId, amountEgp, billingCycle },
    })

    return { success: true, invoiceUrl: inv.hostedInvoiceUrl, invoiceNumber: inv.number, amountEgp }
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'تعذر إصدار الفاتورة' }
  }
}

/**
 * Refund a completed XPay payment, in full or in part.
 * The subscription is deliberately left alone: what a refund does to access is
 * the owner's policy decision, not something this action assumes.
 */
export async function adminRefundPayment(
  ctx: ApiCtx | null,
  paymentId: string,
  amountEgp?: number,
  reason?: string,
): Promise<{ success?: boolean; error?: string; refundId?: string; amountEgp?: number; status?: string }> {
  const { error, adminId } = await requireAdminSession(ctx)
  if (error || !adminId) return { error }

  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    select: { id: true, provider: true, orderId: true, amountEgp: true, status: true, metadata: true, subscriptionId: true, userId: true, completedAt: true, createdAt: true },
  })
  if (!payment) return { error: 'الدفعة غير موجودة' }
  if (payment.provider !== 'xpay') return { error: 'الاسترداد متاح لمدفوعات XPay فقط' }
  if (payment.status !== 'completed') return { error: 'لا يمكن استرداد دفعة غير مكتملة' }

  const meta = (payment.metadata || {}) as Record<string, unknown>
  const refunded = Array.isArray(meta.refunds) ? (meta.refunds as { amount_egp?: number }[]) : []
  const alreadyRefunded = refunded.reduce((sum, r) => sum + (typeof r.amount_egp === 'number' ? r.amount_egp : 0), 0)
  const remaining = payment.amountEgp - alreadyRefunded
  if (remaining <= 0) return { error: 'الدفعة مستردة بالكامل بالفعل' }

  // Owner policy: prorated remainder inside 7 days of payment, nothing after.
  const policySub = payment.subscriptionId
    ? await prisma.subscription.findUnique({ where: { id: payment.subscriptionId }, select: { startedAt: true, expiresAt: true } })
    : null
  const policy = computeRefundPolicy({
    paidAt: payment.completedAt ?? payment.createdAt,
    amountEgp: payment.amountEgp,
    periodStart: policySub?.startedAt ?? null,
    periodEnd: policySub?.expiresAt ?? null,
    alreadyRefundedEgp: alreadyRefunded,
  })
  if (!policy.eligible) {
    return {
      error: policy.reason === 'window_closed'
        ? `الاسترداد متاح خلال ${REFUND_WINDOW_DAYS} أيام من الدفع فقط، وعدّت المدة`
        : 'مفيش مبلغ متبقي قابل للاسترداد على الدفعة دي',
    }
  }
  const requested = typeof amountEgp === 'number' && amountEgp > 0 ? Math.round(amountEgp) : policy.maxRefundEgp
  if (requested > policy.maxRefundEgp) {
    return { error: `أقصى مبلغ قابل للاسترداد دلوقتي ${policy.maxRefundEgp} ج.م (الباقي من الشهر بعد خصم الأيام المستخدمة)` }
  }
  const amount = Math.min(requested, remaining)

  try {
    const { resolveXpayPaymentIntentId, createXpayRefund } = await import('@/lib/payments/xpay')
    const paymentIntentId = await resolveXpayPaymentIntentId({ orderId: payment.orderId, metadata: meta })
    if (!paymentIntentId) return { error: 'مش قادرين نلاقي مرجع الدفع عند XPay للاسترداد' }

    const refund = await createXpayRefund({
      paymentIntentId,
      amountEgp: amount,
      reason: 'REQUESTED_BY_CUSTOMER',
      metadata: { payment_id: payment.id, subscription_id: payment.subscriptionId },
    })

    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        metadata: {
          ...meta,
          refunds: [
            ...refunded,
            {
              refund_id: refund.refundId,
              amount_egp: refund.amountEgp,
              status: refund.status,
              at: new Date().toISOString(),
              by_admin: adminId,
              reason: reason ?? null,
            },
          ],
        },
      },
    })

    // Owner policy: a refund ends access immediately - the month was refunded, so
    // it is not kept. The platform account and the workspaces themselves stay.
    let endedSubscription: string | null = null
    if (payment.subscriptionId) {
      const sub = await prisma.subscription.findUnique({
        where: { id: payment.subscriptionId },
        select: { id: true, planId: true, status: true },
      })
      if (sub && sub.status !== 'canceled') {
        const now = new Date()
        await prisma.subscription.update({
          where: { id: sub.id },
          data: { status: 'canceled', canceledAt: now, expiresAt: now },
        })
        await prisma.subscriptionEvent.create({
          data: {
            subscriptionId: sub.id,
            eventType: 'canceled',
            fromStatus: sub.status,
            toStatus: 'canceled',
            fromPlanId: sub.planId,
            toPlanId: sub.planId,
            createdBy: adminId,
            metadata: { reason: 'payment_refunded', paymentId: payment.id, refundId: refund.refundId, amountEgp: refund.amountEgp, adminId },
          },
        })
        endedSubscription = sub.id
      }
    }

    await logAudit({
      adminId,
      action: 'PAYMENT_REFUNDED',
      targetType: 'user',
      targetUserId: payment.userId,
      reason: reason?.trim() ? reason.trim() : null,
      metadata: {
        paymentId: payment.id,
        refundId: refund.refundId,
        amountEgp: refund.amountEgp,
        subscriptionId: payment.subscriptionId,
        subscriptionEnded: endedSubscription,
        accessEndedImmediately: !!endedSubscription,
      },
    })

    return { success: true, refundId: refund.refundId, amountEgp: refund.amountEgp, status: refund.status }
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'تعذر تنفيذ الاسترداد' }
  }
}

export const adminHandlers: Record<string, Handler> = {
  getAdminStats: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((getAdminStats) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  getAdminPublishingStats: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((getAdminPublishingStats) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  getAdminUsers: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((getAdminUsers) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  getUserDetails: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((getUserDetails) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  getAllPlans: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((getAllPlans) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  getUserWorkspaces: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((getUserWorkspaces) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  updateUserPlan: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((updateUserPlan) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  getProrationForUser: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((getProrationForUser) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  logAudit: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((logAudit) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  getAdminAuditLog: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((getAdminAuditLog) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  getUserNotes: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((getUserNotes) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  addUserNote: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((addUserNote) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  updateUserInfo: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((updateUserInfo) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  deleteUser: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((deleteUser) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  getAdminAnalytics: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((getAdminAnalytics) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  isAdminUser: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((isAdminUser) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  getAdminWorkspaces: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((getAdminWorkspaces) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  getAdminWorkspaceDetails: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((getAdminWorkspaceDetails) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  setUserSuspended: (async (ctx: ApiCtx | null, ...a: unknown[]) =>
    setUserSuspended(a[0] as string, a[1] as boolean, ctx?.user?.id as string, a[2] as string | undefined)) as Handler,
  adminResendVerification: (async (ctx: ApiCtx | null, ...a: unknown[]) =>
    adminResendVerification(a[0] as string, ctx?.user?.id as string)) as Handler,
  impersonateUser: (async (ctx: ApiCtx | null, ...a: unknown[]) =>
    impersonateUser(a[0] as string, ctx?.user?.id as string)) as Handler,
  adminSetWorkspaceStatus: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((adminSetWorkspaceStatus) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  getAdminPayments: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((getAdminPayments) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  getAdminSubscriptions: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((getAdminSubscriptions) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  getSystemSettings: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((getSystemSettings) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  updateSystemSetting: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((updateSystemSetting) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  getAdminAllPlans: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((getAdminAllPlans) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  upsertPlan: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((upsertPlan) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  getGlobalAuditLog: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((getGlobalAuditLog) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  uploadPostOverview: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((uploadPostOverview) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  enableUploadPostWebhooks: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((enableUploadPostWebhooks) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  setUploadPostKey: (async (ctx: ApiCtx | null, ...a: unknown[]) =>
    setUploadPostKey(a[0] as string, ctx?.user?.id as string)) as Handler,
  channelBillingOverview: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((channelBillingOverview) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  setChannelBillingEnabled: (async (ctx: ApiCtx | null, ...a: unknown[]) =>
    setChannelBillingEnabled(Boolean(a[0]), ctx?.user?.id as string)) as Handler,
  adminGrantManualSubscription: ((_ctx: ApiCtx | null, ...a: unknown[]) => ((adminGrantManualSubscription) as unknown as (...x: unknown[]) => Promise<unknown>)(...a)) as Handler,
  activateManualSubscription: activateManualSubscription as unknown as Handler,
  cancelManualSubscription: cancelManualSubscription as unknown as Handler,
  extendManualSubscription: extendManualSubscription as unknown as Handler,
  adminCreateRenewalInvoice: adminCreateRenewalInvoice as unknown as Handler,
  adminRefundPayment: adminRefundPayment as unknown as Handler,
}

function escapeCsv(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value)
  return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str
}

Object.assign(adminHandlers, {
  revenueStats: (async () => {
    const [totalRevenueRes, activeCount, trialCount, failedCount, payingCount] = await Promise.all([
      prisma.payment.aggregate({ where: { status: 'completed', user: { isTest: false } }, _sum: { amountEgp: true } }),
      prisma.subscription.count({ where: { status: 'active', deletedAt: null, user: { isTest: false } } }),
      prisma.subscription.count({ where: { status: 'trial', deletedAt: null, user: { isTest: false } } }),
      prisma.payment.count({ where: { status: 'failed', user: { isTest: false } } }),
      prisma.subscription.count({ where: { status: 'active', deletedAt: null, plan: { name: { not: 'free' } }, user: { isTest: false } } }),
    ])
    return { totalRevenue: totalRevenueRes._sum.amountEgp || 0, activeCount, trialCount, failedCount, payingCount }
  }) as unknown as Handler,
  adminFinanceReport: (async (_ctx: ApiCtx | null, monthsArg: unknown) => {
    const months = Math.min(Math.max(Number(monthsArg) || 12, 1), 36)
    const now = new Date()
    const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1)
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const rangeStart = new Date(now.getFullYear(), now.getMonth() - (months - 1), 1)

    const [allTime, payments, subs, failedCount, pendingCount] = await Promise.all([
      prisma.payment.aggregate({
        where: { status: 'completed', user: { isTest: false } },
        _sum: { amountEgp: true },
        _count: { _all: true },
      }),
      prisma.payment.findMany({
        where: { createdAt: { gte: rangeStart }, user: { isTest: false } },
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, email: true, displayName: true } },
          subscription: { select: { plan: { select: { name: true } } } },
        },
      }),
      prisma.subscription.findMany({
        where: { deletedAt: null, user: { isTest: false } },
        include: {
          user: { select: { id: true, email: true, displayName: true } },
          plan: { select: { id: true, name: true, priceEgp: true, priceEgpAnnual: true } },
        },
        orderBy: { startedAt: 'desc' },
      }),
      prisma.payment.count({ where: { status: 'failed', user: { isTest: false } } }),
      prisma.payment.count({ where: { status: 'pending', user: { isTest: false } } }),
    ])

    // Monthly buckets (oldest -> newest, always contiguous so charts have a
    // stable x axis even in months with no activity).
    const buckets = new Map<
      string,
      { revenueEgp: number; payments: number; refundedEgp: number; failed: number; newSubs: number; cancellations: number }
    >()
    for (let i = months - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      buckets.set(monthKey(d), { revenueEgp: 0, payments: 0, refundedEgp: 0, failed: 0, newSubs: 0, cancellations: 0 })
    }

    let revenueThisMonthEgp = 0
    let revenueLastMonthEgp = 0
    let periodRevenueEgp = 0
    let periodPayments = 0
    let periodRefundedEgp = 0

    for (const p of payments) {
      const key = monthKey(p.createdAt)
      const bucket = buckets.get(key)
      const amount = p.amountEgp || 0
      if (p.status === 'completed') {
        periodRevenueEgp += amount
        periodPayments++
        if (bucket) {
          bucket.revenueEgp += amount
          bucket.payments++
        }
        if (p.createdAt >= thisMonthStart) revenueThisMonthEgp += amount
        else if (p.createdAt >= lastMonthStart && p.createdAt < thisMonthStart) revenueLastMonthEgp += amount
      } else if (p.status === 'refunded') {
        periodRefundedEgp += amount
        if (bucket) bucket.refundedEgp += amount
      } else if (p.status === 'failed') {
        if (bucket) bucket.failed++
      }
    }

    for (const s of subs) {
      const startedKey = monthKey(s.startedAt)
      const startedBucket = buckets.get(startedKey)
      if (startedBucket) startedBucket.newSubs++
      if (s.canceledAt) {
        const canceledBucket = buckets.get(monthKey(s.canceledAt))
        if (canceledBucket) canceledBucket.cancellations++
      }
    }

    const monthly = [...buckets.entries()].map(([month, v]) => ({
      month,
      revenueEgp: v.revenueEgp,
      payments: v.payments,
      refundedEgp: v.refundedEgp,
      failed: v.failed,
      newSubs: v.newSubs,
      cancellations: v.cancellations,
    }))

    // Plan breakdown: active subscribers, MRR and revenue booked in the period.
    const planMap = new Map<
      string,
      { id: string; name: string; priceEgp: number; priceEgpAnnual: number | null; activeCount: number; mrrEgp: number; revenueEgp: number }
    >()
    for (const s of subs) {
      if (!s.plan) continue
      const entry =
        planMap.get(s.plan.id) ??
        {
          id: s.plan.id,
          name: s.plan.name,
          priceEgp: s.plan.priceEgp,
          priceEgpAnnual: s.plan.priceEgpAnnual ?? null,
          activeCount: 0,
          mrrEgp: 0,
          revenueEgp: 0,
        }
      if (s.status === 'active') {
        entry.activeCount++
        entry.mrrEgp += s.amountEgp ?? s.plan.priceEgp ?? 0
      }
      planMap.set(s.plan.id, entry)
    }
    for (const p of payments) {
      if (p.status !== 'completed') continue
      const planName = p.subscription?.plan?.name
      if (!planName) continue
      for (const entry of planMap.values()) {
        if (entry.name === planName) {
          entry.revenueEgp += p.amountEgp || 0
          break
        }
      }
    }
    const plans = [...planMap.values()].sort((a, b) => b.mrrEgp - a.mrrEgp)

    const activeSubs = subs.filter((s) => s.status === 'active' && s.plan?.name !== 'free').length
    const trialSubs = subs.filter((s) => s.status === 'trial').length
    const canceledSubs = subs.filter((s) => s.status === 'canceled').length
    const mrrEgp = plans.reduce((sum, p) => sum + p.mrrEgp, 0)
    const momPct =
      revenueLastMonthEgp > 0
        ? Math.round(((revenueThisMonthEgp - revenueLastMonthEgp) / revenueLastMonthEgp) * 1000) / 10
        : null

    const ledger = payments.slice(0, 500).map((p) => ({
      id: p.id,
      orderId: p.orderId,
      amountEgp: p.amountEgp,
      currency: p.currency,
      status: p.status,
      provider: p.provider,
      planName: p.subscription?.plan?.name ?? null,
      createdAt: p.createdAt.toISOString(),
      completedAt: p.completedAt ? p.completedAt.toISOString() : null,
      user: p.user,
    }))

    const subscribers = subs
      .filter((s) => s.status === 'active' || s.status === 'trial' || s.status === 'past_due')
      .map((s) => ({
        id: s.id,
        userId: s.userId,
        user: s.user,
        planName: s.plan?.name ?? null,
        amountEgp: s.amountEgp ?? s.plan?.priceEgp ?? null,
        status: s.status,
        provider: s.paymentProvider,
        startedAt: s.startedAt.toISOString(),
        expiresAt: s.expiresAt ? s.expiresAt.toISOString() : null,
        trialEndsAt: s.trialEndsAt ? s.trialEndsAt.toISOString() : null,
      }))

    return {
      summary: {
        totalRevenueEgp: allTime._sum.amountEgp || 0,
        totalPayments: allTime._count._all,
        revenueThisMonthEgp,
        revenueLastMonthEgp,
        momPct,
        periodRevenueEgp,
        periodPayments,
        periodRefundedEgp,
        activeSubs,
        trialSubs,
        canceledSubs,
        mrrEgp,
        failedPayments: failedCount,
        pendingPayments: pendingCount,
        avgPaymentEgp: periodPayments > 0 ? Math.round(periodRevenueEgp / periodPayments) : 0,
      },
      monthly,
      plans,
      ledger,
      subscribers,
    }
  }) as unknown as Handler,
  exportFinanceCsv: (async (_ctx: ApiCtx | null, monthsArg: unknown) => {
    const months = Math.min(Math.max(Number(monthsArg) || 12, 1), 36)
    const now = new Date()
    const rangeStart = new Date(now.getFullYear(), now.getMonth() - (months - 1), 1)
    const payments = await prisma.payment.findMany({
      where: { createdAt: { gte: rangeStart } },
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { email: true, displayName: true } },
        subscription: { select: { plan: { select: { name: true } } } },
      },
    })
    const header = ['Date', 'Order ID', 'Customer', 'Email', 'Plan', 'Amount EGP', 'Currency', 'Status', 'Provider', 'Completed At']
    const rows = payments.map((p) => [
      p.createdAt.toISOString(),
      p.orderId || p.id,
      p.user.displayName || '',
      p.user.email || '',
      p.subscription?.plan?.name || '',
      p.amountEgp,
      p.currency,
      p.status,
      p.provider,
      p.completedAt ? p.completedAt.toISOString() : '',
    ])
    return '\ufeff' + [header, ...rows].map((r) => r.map(escapeCsv).join(',')).join('\n')
  }) as unknown as Handler,
  exportUsersCsv: (async (_ctx: ApiCtx | null, search: unknown, plan: unknown) => {
    const allUsers = await prisma.user.findMany({
      orderBy: { createdAt: 'asc' },
      select: { id: true, email: true, displayName: true, createdAt: true, lastLoginAt: true },
    })
    let filtered = allUsers
    if (search) {
      const needle = (search as string).toLowerCase()
      filtered = filtered.filter(
        (u) => (u.email || '').toLowerCase().includes(needle) || (u.displayName || '').toLowerCase().includes(needle),
      )
    }
    const subs = await prisma.subscription.findMany({
      where: { status: 'active', deletedAt: null },
      include: { plan: { select: { name: true } } },
    })
    const plans = new Map<string, string>()
    for (const sub of subs) if (sub.userId) plans.set(sub.userId, sub.plan?.name || 'free')
    const workspaces = await prisma.workspace.findMany({ where: { deletedAt: null }, select: { ownerId: true } })
    const byUser = new Map<string, number>()
    for (const w of workspaces) if (w.ownerId) byUser.set(w.ownerId, (byUser.get(w.ownerId) || 0) + 1)
    const header = ['Name', 'Email', 'Plan', 'Workspaces', 'Created', 'Last Login', 'Status']
    const rows = filtered.map((u) => {
      const planName = plans.get(u.id) || 'free'
      return [
        u.displayName || '', u.email, planName, byUser.get(u.id) ?? 0, u.createdAt.toISOString(),
        u.lastLoginAt ? u.lastLoginAt.toISOString() : '', planName !== 'free' ? 'active' : 'inactive',
      ]
    })
    const finalRows = plan ? rows.filter((r) => r[2] === plan) : rows
    return '\ufeff' + [header, ...finalRows].map((r) => r.map(escapeCsv).join(',')).join('\n')
  }) as unknown as Handler,
})

// Every admin RPC requires an authenticated admin (the original server actions
// relied on page-level checks only).
for (const key of Object.keys(adminHandlers)) {
  if (key === 'isAdminUser') continue
  const inner = adminHandlers[key]
  adminHandlers[key] = async (ctx, ...args) => {
    if (!ctx) throw new Error('Unauthorized')
    if (!(await isAdminUser(ctx.user.id))) throw new Error('Forbidden')
    return inner(ctx, ...args)
  }
}
