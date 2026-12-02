import { beforeEach, describe, expect, it, vi } from 'vitest'

const DAY = 24 * 60 * 60 * 1000
type Row = Record<string, unknown>

let accounts: Row[] = []
let notifications: Row[] = []
let billingEnabled = true
const releasedSlots: string[] = []
const sentEmails: { to: string; props: Row }[] = []

function matchWhen(value: unknown, cond: Record<string, Date> | Date | undefined): boolean {
  if (!cond) return true
  const v = value instanceof Date ? value : null
  if (cond instanceof Date) return v?.getTime() === cond.getTime()
  if (!v) return false
  if (cond.gt && !(v > cond.gt)) return false
  if (cond.gte && !(v >= cond.gte)) return false
  if (cond.lt && !(v < cond.lt)) return false
  if (cond.lte && !(v <= cond.lte)) return false
  return true
}

vi.mock('@/lib/prisma', () => ({
  prisma: {
    socialAccount: {
      findMany: async ({ where }: { where: { status?: string; network?: string; paidUntil?: Record<string, Date> } }) =>
        accounts.filter(
          (a) =>
            (!where.status || a.status === where.status) &&
            (!where.network || a.network === where.network) &&
            matchWhen(a.paidUntil, where.paidUntil),
        ),
    },
    workspace: {
      findUnique: async ({ where }: { where: { id: string } }) => ({ id: where.id, ownerId: 'owner1', name: 'Test WS' }),
    },
    user: {
      findUnique: async ({ where }: { where: { id: string } }) => (where.id === 'owner1' ? { id: 'owner1', email: 'owner@example.com' } : null),
    },
    notification: {
      findFirst: async ({ where }: { where: { userId: string; type: string; link?: string; body: unknown; createdAt?: Record<string, Date> } }) =>
        notifications.find((n) => {
          if (n.userId !== where.userId || n.type !== where.type) return false
          if (where.link && n.link !== where.link) return false
          if (typeof where.body === 'string' && n.body !== where.body) return false
          if (where.body && typeof where.body === 'object' && 'startsWith' in (where.body as Row)) {
            const prefix = String((where.body as { startsWith: string }).startsWith)
            if (!String(n.body).startsWith(prefix)) return false
          }
          if (!matchWhen(n.createdAt, where.createdAt)) return false
          return true
        }) ?? null,
    },
  },
}))

vi.mock('@/lib/notifications/create', () => ({
  createNotification: async (n: Row) => {
    notifications.push({ ...n, createdAt: new Date() })
  },
}))

vi.mock('@/lib/resend/send', () => ({
  sendChannelExpiryEmail: async (to: string, props: Row) => {
    sentEmails.push({ to, props })
  },
}))

vi.mock('@/lib/billing/channels', () => ({
  isPerChannelBillingEnabled: async () => billingEnabled,
  CHANNEL_GRACE_DAYS: 5,
  releasePostizSlotIfAny: async (id: string) => {
    releasedSlots.push(id)
  },
}))

// Heavy publishing imports pulled in by worker.ts module load.
vi.mock('@/lib/publishing', () => ({ getPublisher: vi.fn(), PublishError: class PublishError extends Error {} }))
vi.mock('@/lib/publishing/bluesky', () => ({ blueskyPublisher: {} }))
vi.mock('@/lib/crypto', () => ({ decryptToken: () => null, encryptToken: () => '' }))

const { sweepChannelExpiry } = await import('@/lib/publishing/worker')

beforeEach(() => {
  accounts = []
  notifications = []
  billingEnabled = true
  releasedSlots.length = 0
  sentEmails.length = 0
})

const ACC = { id: 'a1', userId: 'u1', workspaceId: 'w1', network: 'bluesky', handle: '@test.bsky.social', status: 'active' }

describe('sweepChannelExpiry', () => {
  it('does nothing while per-channel billing is off', async () => {
    billingEnabled = false
    accounts.push({ ...ACC, paidUntil: new Date(Date.now() + 3 * DAY) })
    await sweepChannelExpiry()
    expect(sentEmails).toHaveLength(0)
    expect(notifications).toHaveLength(0)
  })

  it('emails the owner once when a pass ends within 5 days, and not again on the next run', async () => {
    accounts.push({ ...ACC, paidUntil: new Date(Date.now() + 3 * DAY) })
    await sweepChannelExpiry()
    expect(sentEmails).toHaveLength(1)
    expect(sentEmails[0].to).toBe('owner@example.com')
    expect(sentEmails[0].props.stage).toBe('five')
    expect(notifications).toHaveLength(1)
    await sweepChannelExpiry()
    expect(sentEmails).toHaveLength(1)
    expect(notifications).toHaveLength(1)
  })

  it('uses the last-day stage when the pass ends tomorrow', async () => {
    accounts.push({ ...ACC, paidUntil: new Date(Date.now() + 12 * 60 * 60 * 1000) })
    await sweepChannelExpiry()
    expect(sentEmails[0]?.props.stage).toBe('one')
  })

  it('sends the grace-stage email with remaining grace days for an expired pass still in grace', async () => {
    accounts.push({ ...ACC, paidUntil: new Date(Date.now() - 2 * DAY) })
    await sweepChannelExpiry()
    expect(sentEmails).toHaveLength(1)
    expect(sentEmails[0].props.stage).toBe('grace')
    expect(sentEmails[0].props.graceDays).toBeGreaterThanOrEqual(1)
    expect(String(sentEmails[0].props.url)).toContain('/workspace/w1/connect')
  })

  it('stops emailing once the pass is past the grace window', async () => {
    accounts.push({ ...ACC, paidUntil: new Date(Date.now() - 6 * DAY) })
    await sweepChannelExpiry()
    expect(sentEmails).toHaveLength(0)
    expect(notifications).toHaveLength(0)
  })

  it('releases the Postiz slot of a LinkedIn Page channel past grace', async () => {
    accounts.push({ ...ACC, id: 'lp1', network: 'linkedin_page', paidUntil: new Date(Date.now() - 6 * DAY) })
    await sweepChannelExpiry()
    expect(releasedSlots).toEqual(['lp1'])
  })

  it('keeps the Postiz slot while the channel is still in grace', async () => {
    accounts.push({ ...ACC, id: 'lp2', network: 'linkedin_page', paidUntil: new Date(Date.now() - 2 * DAY) })
    await sweepChannelExpiry()
    expect(releasedSlots).toHaveLength(0)
  })

  it('ignores accounts with no pass date at all', async () => {
    accounts.push({ ...ACC, paidUntil: null })
    await sweepChannelExpiry()
    expect(sentEmails).toHaveLength(0)
  })
})
