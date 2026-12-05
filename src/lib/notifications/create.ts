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
  | 'PUBLISH_SUCCEEDED'
  | 'CHANNEL_PASS_ACTIVATED'
  | 'CHANNEL_CLIENT_CONNECTED'
  | 'TRIAL_ENDING'
  | 'RENEWAL_PAST_DUE'
  | 'RENEWAL_REMINDER'

export async function createNotification({
  userId,
  type,
  title,
  body,
  link,
  ar,
  push = true,
}: {
  userId: string
  type: NotificationType
  title: string
  body: string
  link?: string
  /** Arabic copy for the push (the in-app row keeps the source text; the bell translates it). */
  ar?: { title: string; body: string }
  /** Also send a phone/browser push. Defaults to true. */
  push?: boolean
}) {
  try {
    await db.notification.create({
      data: { userId, type, title, body, link },
    })
    if (push) {
      const { pushToUser } = await import('@/lib/fcm/send')
      await pushToUser(userId, { title, body, ar }, link, type)
    }
  } catch (err) {
    console.error('[Notifications] createNotification failed:', err)
  }
}
