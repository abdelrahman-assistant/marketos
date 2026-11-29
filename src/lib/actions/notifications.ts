'use server'

import { revalidatePath } from 'next/cache'
import type { Notification as DbNotification } from '@prisma/client'
import { rpc } from '@/lib/api-client'

type NotificationDto = Omit<DbNotification, 'createdAt'> & { createdAt: string }

export async function getNotifications() {
  return rpc<NotificationDto[]>('notifications', 'getNotifications')
}

export async function getUnreadCount() {
  return rpc<number>('notifications', 'getUnreadCount')
}

export async function markAsRead(notificationId: string) {
  await rpc('notifications', 'markAsRead', notificationId)
  revalidatePath('/', 'layout')
}

export async function markAllAsRead() {
  await rpc('notifications', 'markAllAsRead')
  revalidatePath('/', 'layout')
}
