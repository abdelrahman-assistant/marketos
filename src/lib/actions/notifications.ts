'use server'

import { revalidatePath } from 'next/cache'
import type { Notification as DbNotification } from '@prisma/client'
import { rpc } from '@/lib/api-client'
import { safe, type ActionResult } from '@/lib/action-result'

type NotificationDto = Omit<DbNotification, 'createdAt'> & { createdAt: string }

export async function getNotifications(): Promise<ActionResult<NotificationDto[]>> {
  return safe(() => rpc<NotificationDto[]>('notifications', 'getNotifications'))
}

export async function getUnreadCount(): Promise<ActionResult<number>> {
  return safe(() => rpc<number>('notifications', 'getUnreadCount'))
}

export async function markAsRead(notificationId: string): Promise<ActionResult<null>> {
  return safe(async () => {
    await rpc('notifications', 'markAsRead', notificationId)
    revalidatePath('/', 'layout')
    return null
  })
}

export async function markAllAsRead(): Promise<ActionResult<null>> {
  return safe(async () => {
    await rpc('notifications', 'markAllAsRead')
    revalidatePath('/', 'layout')
    return null
  })
}
