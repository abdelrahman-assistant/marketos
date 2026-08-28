import { prisma } from '@/lib/prisma'

export interface FcmNotificationPayload {
  userId: string
  title: string
  body?: string
  data?: Record<string, string>
}

/**
 * Server-side helper that dispatches a Web Push notification to a user's
 * registered FCM tokens. Mirrors the old `createNotification()` contract:
 * failures are logged, never thrown, so callers (publishing queue, cron
 * reminders) can ignore delivery errors. Delivery uses the legacy FCM server
 * key endpoint; configure FIREBASE_SERVER_KEY to enable sends.
 */
export async function sendFcmNotification(payload: FcmNotificationPayload): Promise<void> {
  try {
    const tokens = await prisma.fcmToken.findMany({
      where: { userId: payload.userId },
      select: { token: true },
    })
    if (tokens.length === 0) return

    const serverKey = process.env.FIREBASE_SERVER_KEY
    if (!serverKey) {
      console.warn('[fcm] FIREBASE_SERVER_KEY not configured; skipping push')
      return
    }

    await Promise.all(
      tokens.map((t) =>
        fetch('https://fcm.googleapis.com/fcm/send', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `key=${serverKey}`,
          },
          body: JSON.stringify({
            to: t.token,
            notification: { title: payload.title, body: payload.body ?? '' },
            data: payload.data ?? {},
          }),
        }).catch((err) => console.error('[fcm] send failed:', err)),
      ),
    )
  } catch (err) {
    console.error('sendFcmNotification error:', err)
  }
}
