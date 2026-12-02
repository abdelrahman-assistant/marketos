import { prisma } from '@/lib/prisma'
import { createNotification } from '@/lib/notifications/create'
import type { NotificationType } from '@/lib/notifications/create'
import { getUserLang } from '@/lib/i18n/user-lang'

type Localized = { title: string; body: string; en?: { title: string; body: string } }

// Firebase Admin is initialized lazily (not at module import) so a missing
// package or missing credentials never crash the importing route. The service
// account lives in system_settings (fcm.service_account), never in env or repo;
// FIREBASE_* env still works as a fallback.
let cachedCred: { projectId: string; clientEmail: string; privateKey: string } | null | undefined

async function loadCredential() {
  if (cachedCred !== undefined) return cachedCred
  try {
    const rows = await prisma.systemSetting.findMany({
      where: { key: { in: ['fcm.service_account', 'fcm.enabled'] } },
      select: { key: true, value: true },
    })
    const enabledRow = rows.find((r) => r.key === 'fcm.enabled')
    if (enabledRow && enabledRow.value === false) return (cachedCred = null)
    const raw = rows.find((r) => r.key === 'fcm.service_account')?.value
    if (typeof raw === 'string' && raw) {
      const j = JSON.parse(raw) as { project_id?: string; client_email?: string; private_key?: string }
      if (j.project_id && j.client_email && j.private_key) {
        return (cachedCred = { projectId: j.project_id, clientEmail: j.client_email, privateKey: j.private_key })
      }
    }
  } catch (err) {
    console.error('[FCM] credential load failed:', err)
  }
  const projectId = process.env.FIREBASE_PROJECT_ID
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n')
  return (cachedCred = projectId && clientEmail && privateKey ? { projectId, clientEmail, privateKey } : null)
}

async function getMessagingSafe() {
  try {
    const cred = await loadCredential()
    if (!cred) return null
    const [{ initializeApp, getApps, cert }, { getMessaging }] = await Promise.all([
      import('firebase-admin/app'),
      import('firebase-admin/messaging'),
    ])
    const app = getApps().length ? getApps()[0] : initializeApp({ credential: cert(cred) })
    return getMessaging(app)
  } catch (err) {
    console.error('[FCM] init failed:', err)
    return null
  }
}

/** Push one notification to every registered browser/phone of a user. Never throws. */
export async function pushToUser(
  userId: string,
  n: { title: string; body: string; ar?: { title: string; body: string } },
  link?: string,
  type?: string,
): Promise<void> {
  try {
    if (!userId) return
    const tokens = await prisma.fcmToken.findMany({ where: { userId }, select: { token: true } })
    if (!tokens.length) return
    const messaging = await getMessagingSafe()
    if (!messaging) return
    const lang = n.ar ? await getUserLang(userId) : 'en'
    const notification = lang === 'ar' && n.ar ? n.ar : { title: n.title, body: n.body }
    const data: Record<string, string> = { link: link || '/', ...(type ? { type } : {}) }
    const results = await Promise.allSettled(
      tokens.map(({ token }) =>
        messaging.send({
          token,
          notification,
          data,
          android: { priority: 'high' as const },
          webpush: { notification: { ...notification, icon: '/icons/icon-192x192.png' }, fcmOptions: { link: link || '/' } },
        }),
      ),
    )
    // Drop tokens FCM says are dead so we stop paying for them on every send.
    const dead: string[] = []
    results.forEach((r, i) => {
      if (r.status === 'rejected') {
        const code = (r.reason as { code?: string })?.code || ''
        if (code.includes('registration-token-not-registered') || code.includes('invalid-registration-token') || code.includes('invalid-argument')) dead.push(tokens[i].token)
        else console.error('[FCM] send failed:', code || r.reason)
      }
    })
    if (dead.length) await prisma.fcmToken.deleteMany({ where: { token: { in: dead } } }).catch(() => {})
  } catch (err) {
    console.error('[FCM] pushToUser failed:', err)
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
      // createNotification also pushes, so the push goes out exactly once.
      await createNotification({ userId, type: inAppType, title: notification.title, body: notification.body, link: inAppLink })
    } else {
      await pushToUser(userId, notification, inAppLink)
    }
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

/** Push + in-app: a plan subscription just became active (webhook paths). Never throws. */
export async function notifySubscriptionActivated(userId: string, planName: string, expiresAt: Date): Promise<void> {
  try {
    const { FCM_MESSAGES } = await import('@/lib/fcm/messages')
    const { formatDateArUTC } = await import('@/lib/format-date')
    await sendFcmToUser(userId, FCM_MESSAGES.SUBSCRIPTION_ACTIVATED(planName, formatDateArUTC(expiresAt)), undefined, 'SUBSCRIPTION_ACTIVATED', '/settings')
  } catch (err) {
    console.error('[FCM] subscription activated notice failed:', err)
  }
}
