import { prisma as db } from '@/lib/prisma'

export type NotificationType =
  | 'NEW_USER_REGISTERED'
  | 'SUBSCRIPTION_ACTIVATED'
  | 'SUBSCRIPTION_EXPIRING_5'
  | 'SUBSCRIPTION_EXPIRING_3'
  | 'SUBSCRIPTION_EXPIRED'
  | 'SUBSCRIPTION_RENEWED'
  | 'TASK_ASSIGNED'
  | 'TASK_UPDATED'
  | 'TASK_COMPLETED'
  | 'CONTENT_SENT_FOR_REVIEW'
  | 'CONTENT_APPROVED'
  | 'CONTENT_CHANGES_REQUESTED'
  | 'CONTENT_ASSIGNED'
  | 'PUBLISH_FAILED'
  | 'ACCOUNT_RECONNECT'
  | 'CHANNEL_EXPIRY'
  | 'CLIENT_APPROVAL'

export async function createNotification({
  userId,
  type,
  title,
  body,
  link,
}: {
  userId: string
  type: NotificationType
  title: string
  body: string
  link?: string
}) {
  try {
    await db.notification.create({
      data: { userId, type, title, body, link },
    })
  } catch (err) {
    console.error('[Notifications] createNotification failed:', err)
  }
}
