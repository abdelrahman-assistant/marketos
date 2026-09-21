'use server'

import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { revalidatePath } from 'next/cache'

// Get notifications for current user (latest 20)
export async function getNotifications() {
  const user = await getCurrentUser()
  if (!user) return []

  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
    take: 20,
  })
  
  return notifications.map(n => ({
    ...n,
    createdAt: n.createdAt.toISOString()
  }))
}

// Get unread count
export async function getUnreadCount() {
  const user = await getCurrentUser()
  if (!user) return 0

  return prisma.notification.count({
    where: { userId: user.id, isRead: false },
  })
}

// Mark one as read
export async function markAsRead(notificationId: string) {
  const user = await getCurrentUser()
  if (!user) return

  await prisma.notification.updateMany({
    where: { id: notificationId, userId: user.id },
    data: { isRead: true },
  })
  
  // Fire and forget revalidate
  revalidatePath('/', 'layout')
}

// Mark all as read
export async function markAllAsRead() {
  const user = await getCurrentUser()
  if (!user) return

  await prisma.notification.updateMany({
    where: { userId: user.id, isRead: false },
    data: { isRead: true },
  })
  
  revalidatePath('/', 'layout')
}
