import { prisma } from '@/lib/prisma'
import type { ApiCtx } from '../context'
import type { Handler } from '../rpc'

export const notificationHandlers: Record<string, Handler> = {
  async getNotifications(ctx: ApiCtx | null) {
    if (!ctx) return []
    const notifications = await prisma.notification.findMany({
      where: { userId: ctx.user.id },
      orderBy: { createdAt: 'desc' },
      take: 20,
    })
    return notifications.map((n) => ({ ...n, createdAt: n.createdAt.toISOString() }))
  },
  async getUnreadCount(ctx: ApiCtx | null) {
    if (!ctx) return 0
    return prisma.notification.count({ where: { userId: ctx.user.id, isRead: false } })
  },
  async markAsRead(ctx: ApiCtx | null, id: unknown) {
    if (!ctx) return null
    await prisma.notification.updateMany({
      where: { id: id as string, userId: ctx.user.id },
      data: { isRead: true },
    })
    return null
  },
  async markAllAsRead(ctx: ApiCtx | null) {
    if (!ctx) return null
    await prisma.notification.updateMany({
      where: { userId: ctx.user.id, isRead: false },
      data: { isRead: true },
    })
    return null
  },
}
