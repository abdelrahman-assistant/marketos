import { prisma } from '@/lib/prisma'
import { createNotification } from '@/lib/notifications/create'
import type { NotificationType } from '@/lib/notifications/create'
import { getUserLang } from '@/lib/i18n/user-lang'

type Localized = { title: string; body: string; en?: { title: string; body: string } }

// Firebase Admin is initialized lazily (not at module import) so a missing
// package or missing env never crashes the importing server action / route.
// Install: npm install firebase-admin + set FIREBASE_* env (see .env.example).
async function getMessagingSafe() {
  try {
    const projectId = process.env.FIREBASE_PROJECT_ID
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL
    const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n')
    if (!projectId || !clientEmail || !privateKey) return null

    const [{ initializeApp, getApps, cert }, { getMessaging }] = await Promise.all([
      import('firebase-admin/app'),
      import('firebase-admin/messaging'),
    ])
    const app = getApps().length
      ? getApps()[0]
      : initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) })
    return getMessaging(app)
  } catch (err) {
    console.error('[FCM] init failed:', err)
    return null
  }
}

export async function sendFcmToUser(
  userId: string,
  localized: Localized,
  data?: Record<string, string>,
  inAppType?: NotificationType,
  inAppLink?: string,
): Promise<void> {
  try {
    if (!userId) return
    // Each recipient gets the language they picked in the app.
    const lang = localized.en ? await getUserLang(userId) : 'ar'
    const notification = lang === 'en' && localized.en ? localized.en : { title: localized.title, body: localized.body }

    if (inAppType) {
      createNotification({
        userId,
        type: inAppType,
        title: notification.title,
        body: notification.body,
        link: inAppLink,
      }).catch(() => {})
    }
    const tokens = await prisma.fcmToken.findMany({
      where: { userId },
      select: { token: true },
    })
    if (!tokens.length) return

    const messaging = await getMessagingSafe()
    if (!messaging) return

    await Promise.allSettled(
      tokens.map(({ token }) =>
        messaging.send({
          token,
          notification,
          ...(data ? { data } : {}),
          android: { priority: 'high' as const },
          webpush: {
            notification: { ...notification, icon: '/icons/icon-192x192.png' },
          },
        }),
      ),
    )
  } catch (err) {
    console.error('[FCM] sendFcmToUser failed:', err)
  }
}

export async function sendFcmToOwner(
  notification: Localized,
  data?: Record<string, string>,
  inAppType?: NotificationType,
  inAppLink?: string,
): Promise<void> {
  try {
    const ownerEmail = process.env.OWNER_EMAIL
    if (!ownerEmail) return

    const owner = await prisma.user.findUnique({
      where: { email: ownerEmail },
      select: { id: true },
    })
    if (!owner) return

    await sendFcmToUser(owner.id, notification, data, inAppType, inAppLink)
  } catch (err) {
    console.error('[FCM] sendFcmToOwner failed:', err)
  }
}

/** Display name for notifications: profile → user → email prefix. Never throws. */
export async function getNotifyName(userId: string): Promise<string> {
  try {
    const [profile, user] = await Promise.all([
      prisma.profile.findUnique({ where: { userId }, select: { displayName: true } }),
      prisma.user.findUnique({ where: { id: userId }, select: { displayName: true, email: true } }),
    ])
    return (
      profile?.displayName || user?.displayName || user?.email?.split('@')[0] || 'مستخدم'
    )
  } catch {
    return 'مستخدم'
  }
}

/** Workspace name for notifications. Never throws. */
export async function getNotifyWorkspaceName(workspaceId: string): Promise<string> {
  try {
    const ws = await prisma.workspace.findUnique({ where: { id: workspaceId }, select: { name: true } })
    return ws?.name || 'مساحة العمل'
  } catch {
    return 'مساحة العمل'
  }
}
