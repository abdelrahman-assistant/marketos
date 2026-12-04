import { prisma } from '@/lib/prisma'
import { mapStrategy } from '@/lib/mappers'
import { readSubscriptionSettings } from '../services/subscription-settings'
import type { ApiCtx } from '../context'
import { requireUserCtx, requireWorkspaceAccessCtx } from '../guards'
import type { Handler } from '../rpc'

const h = (fn: (ctx: ApiCtx | null, ...a: unknown[]) => Promise<unknown>) => fn as Handler

export const appHandlers: Record<string, Handler> = {
  // Public (no session needed)
  health: h(async () => {
    await prisma.$queryRaw`SELECT 1`
    return { status: 'ok' }
  }),
  readSubscriptionSettings: h(async () => readSubscriptionSettings()),
  readPlatformName: h(async () => {
    const setting = await prisma.systemSetting.findUnique({
      where: { key: 'platform.name' },
      select: { value: true },
    })
    const name = setting?.value
    return typeof name === 'string' && name.trim() ? name.trim() : null
  }),
  sitemapLinks: h(async () =>
    prisma.sharedLink.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: { slug: true, createdAt: true },
    }),
  ),

  // Session required
  profileBasic: h(async (ctx) => {
    const { user } = requireUserCtx(ctx)
    return prisma.profile.findUnique({
      where: { userId: user.id },
      select: { displayName: true, avatarUrl: true },
    })
  }),
  settingsPageData: h(async (ctx) => {
    const { user } = requireUserCtx(ctx)
    const startOfMonth = new Date()
    startOfMonth.setDate(1)
    startOfMonth.setHours(0, 0, 0, 0)
    const [profile, workspaces] = await Promise.all([
      prisma.profile.findUnique({ where: { userId: user.id }, select: { displayName: true, avatarUrl: true } }),
      prisma.workspace.findMany({ where: { ownerId: user.id, deletedAt: null }, select: { id: true } }),
    ])
    const ids = workspaces.map((w) => w.id)
    const postsCount = ids.length
      ? await prisma.content.count({ where: { workspaceId: { in: ids }, deletedAt: null, createdAt: { gte: startOfMonth } } })
      : 0
    return { profile, workspacesUsed: ids.length, postsThisMonth: postsCount }
  }),

  // Workspace-scoped (membership enforced)
  // One round trip for the whole workspace shell (access + workspace + profile + unread).
  workspaceLayout: h(async (ctx, id) => {
    const access = await requireWorkspaceAccessCtx(ctx, id as string, 'viewer')
    const [workspace, profile, unread] = await Promise.all([
      prisma.workspace.findUnique({
        where: { id: id as string },
        select: { id: true, name: true, logoUrl: true, themeColor: true, suspendedAt: true, suspendedByAdmin: true, archivedAt: true, deletedAt: true },
      }),
      prisma.profile.findUnique({
        where: { userId: access.user.id },
        select: { displayName: true, avatarUrl: true },
      }),
      prisma.notification.count({ where: { userId: access.user.id, isRead: false } }),
    ])
    let publishAlerts: { reconnect: { id: string; network: string; handle: string }[]; failedCount: number } | null = null
    if (access.permissions.includes('channels')) {
      const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
      const [reconnect, failedCount] = await Promise.all([
        prisma.socialAccount.findMany({ where: { workspaceId: id as string, status: { not: 'active' } }, select: { id: true, network: true, handle: true } }),
        prisma.publishJob.count({ where: { workspaceId: id as string, status: 'failed', updatedAt: { gte: since } } }),
      ])
      if (reconnect.length || failedCount) publishAlerts = { reconnect, failedCount }
    }
    return { user: access.user, role: access.role, permissions: access.permissions, workspace, profile, unread, publishAlerts }
  }),
  workspaceShell: h(async (ctx, id) => {
    await requireWorkspaceAccessCtx(ctx, id as string, 'viewer')
    return prisma.workspace.findUnique({
      where: { id: id as string },
      select: { id: true, name: true, logoUrl: true, themeColor: true, suspendedAt: true, suspendedByAdmin: true, archivedAt: true, deletedAt: true },
    })
  }),
  workspaceSettingsRow: h(async (ctx, id) => {
    await requireWorkspaceAccessCtx(ctx, id as string, 'viewer')
    return prisma.workspace.findFirst({
      where: { id: id as string, deletedAt: null },
      select: { id: true, name: true, description: true, logoUrl: true, themeColor: true, suspendedAt: true, suspendedByAdmin: true, archivedAt: true, ownerId: true },
    })
  }),
  planningItemSummary: h(async (ctx, id) => {
    await requireWorkspaceAccessCtx(ctx, id as string)
    const items = await prisma.planningItem.findMany({
      where: { workspaceId: id as string, deletedAt: null },
      select: { documentId: true, platform: true, status: true },
    })
    return items.map((i) => ({ document_id: i.documentId, platform: i.platform, status: i.status }))
  }),
  latestStrategyTitle: h(async (ctx, id) => {
    await requireWorkspaceAccessCtx(ctx, id as string)
    const s = await prisma.strategy.findFirst({
      where: { workspaceId: id as string },
      orderBy: { updatedAt: 'desc' },
      select: { title: true },
    })
    return s?.title ?? null
  }),
  strategyStudio: h(async (ctx, id, strategyId) => {
    await requireWorkspaceAccessCtx(ctx, id as string)
    const raw = await prisma.strategy.findFirst({ where: { id: strategyId as string, workspaceId: id as string } })
    return raw ? mapStrategy(raw) : null
  }),
  swotWorkspaceInfo: h(async (ctx, id) => {
    await requireWorkspaceAccessCtx(ctx, id as string)
    const ws = await prisma.workspace.findUnique({ where: { id: id as string }, select: { name: true, ownerId: true } })
    if (!ws) return null
    const owner = await prisma.profile.findUnique({ where: { userId: ws.ownerId }, select: { displayName: true } })
    return { name: ws.name, ownerId: ws.ownerId, ownerDisplayName: owner?.displayName ?? null }
  }),
  activeWorkspace: h(async (ctx, activeId) => {
    const { user } = requireUserCtx(ctx)
    const pick = async (id: string | null) => {
      if (!id) return null
      const owned = await prisma.workspace.findFirst({ where: { id, ownerId: user.id, deletedAt: null } })
      if (owned) return owned
      const member = await prisma.workspaceMember.findFirst({ where: { workspaceId: id, userId: user.id, acceptedAt: { not: null } }, select: { workspaceId: true } })
      return member ? prisma.workspace.findFirst({ where: { id, deletedAt: null } }) : null
    }
    const active = await pick((activeId as string | null) ?? null)
    if (active) return active
    const owned = await prisma.workspace.findFirst({ where: { ownerId: user.id, deletedAt: null }, orderBy: { createdAt: 'asc' } })
    if (owned) return owned
    const m = await prisma.workspaceMember.findFirst({ where: { userId: user.id, acceptedAt: { not: null } }, orderBy: { invitedAt: 'asc' }, select: { workspaceId: true } })
    return m ? prisma.workspace.findFirst({ where: { id: m.workspaceId, deletedAt: null } }) : null
  }),
}
