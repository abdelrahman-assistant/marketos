import { beforeEach, describe, expect, it, vi } from 'vitest'

const sent: { token: string; notification: { title: string; body: string }; data: Record<string, string> }[] = []
let tokens: { token: string }[] = []
let lang = 'ar'
let failTokens = new Set<string>()
const deleted: string[][] = []
const inApp: Record<string, unknown>[] = []
let settings: { key: string; value: unknown }[] = []

vi.mock('@/lib/prisma', () => ({
  prisma: {
    notification: { create: async ({ data }: { data: Record<string, unknown> }) => { inApp.push(data) } },
    fcmToken: {
      findMany: async () => tokens,
      deleteMany: async ({ where }: { where: { token: { in: string[] } } }) => { deleted.push(where.token.in) },
    },
    user: { findUnique: async () => ({ language: lang }) },
    systemSetting: { findMany: async () => settings },
  },
}))
vi.mock('firebase-admin/app', () => ({ initializeApp: () => ({}), getApps: () => [], cert: (c: unknown) => c }))
vi.mock('firebase-admin/messaging', () => ({
  getMessaging: () => ({
    send: async (m: { token: string; notification: { title: string; body: string }; data: Record<string, string> }) => {
      if (failTokens.has(m.token)) throw Object.assign(new Error('dead'), { code: 'messaging/registration-token-not-registered' })
      sent.push(m)
      return 'id'
    },
  }),
}))

const SA = JSON.stringify({ project_id: 'p', client_email: 'x@p.iam.gserviceaccount.com', private_key: 'k' })

beforeEach(() => {
  sent.length = 0; inApp.length = 0; deleted.length = 0
  tokens = [{ token: 't1' }]; lang = 'ar'; failTokens = new Set()
  settings = [{ key: 'fcm.service_account', value: SA }]
  vi.resetModules()
})

describe('FCM push', () => {
  it('createNotification writes the in-app row and pushes once, in the user language', async () => {
    const { createNotification } = await import('@/lib/notifications/create')
    await createNotification({ userId: 'u', type: 'PUBLISH_FAILED', title: 'Failed', body: 'b', link: '/x', ar: { title: 'فشل', body: 'ب' } })
    expect(inApp).toHaveLength(1)
    expect(sent).toHaveLength(1)
    expect(sent[0].notification.title).toBe('فشل')
    expect(sent[0].data.link).toBe('/x')
    expect(sent[0].data.type).toBe('PUBLISH_FAILED')
  })

  it('English users get the English copy', async () => {
    lang = 'en'
    const { createNotification } = await import('@/lib/notifications/create')
    await createNotification({ userId: 'u', type: 'PUBLISH_SUCCEEDED', title: 'Published', body: 'b', ar: { title: 'تم', body: 'ب' } })
    expect(sent[0].notification.title).toBe('Published')
  })

  it('sendFcmToUser with an in-app type pushes exactly once (no double send)', async () => {
    const { sendFcmToUser } = await import('@/lib/fcm/send')
    await sendFcmToUser('u', { title: 'ع', body: 'ب', en: { title: 'T', body: 'B' } }, undefined, 'TASK_ASSIGNED', '/t')
    expect(inApp).toHaveLength(1)
    expect(sent).toHaveLength(1)
  })

  it('push=false writes only the in-app row', async () => {
    const { createNotification } = await import('@/lib/notifications/create')
    await createNotification({ userId: 'u', type: 'TASK_UPDATED', title: 'a', body: 'b', push: false })
    expect(inApp).toHaveLength(1)
    expect(sent).toHaveLength(0)
  })

  it('removes tokens FCM reports as dead and keeps sending to live ones', async () => {
    tokens = [{ token: 'dead' }, { token: 'live' }]
    failTokens = new Set(['dead'])
    const { pushToUser } = await import('@/lib/fcm/send')
    await pushToUser('u', { title: 'a', body: 'b' })
    expect(sent.map((m) => m.token)).toEqual(['live'])
    expect(deleted).toEqual([['dead']])
  })

  it('does nothing when the user has no tokens or FCM is switched off', async () => {
    const { pushToUser } = await import('@/lib/fcm/send')
    tokens = []
    await pushToUser('u', { title: 'a', body: 'b' })
    expect(sent).toHaveLength(0)
    vi.resetModules()
    tokens = [{ token: 't1' }]
    settings = [{ key: 'fcm.service_account', value: SA }, { key: 'fcm.enabled', value: false }]
    const m2 = await import('@/lib/fcm/send')
    await m2.pushToUser('u', { title: 'a', body: 'b' })
    expect(sent).toHaveLength(0)
  })
})
