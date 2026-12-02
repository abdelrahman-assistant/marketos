import { beforeEach, describe, expect, it, vi } from 'vitest'

const DAY = 24 * 60 * 60 * 1000
type Row = Record<string, unknown>
const settings: Record<string, unknown> = {}
let credits: Row[] = []
let accounts: Row[] = []

vi.mock('@/lib/prisma', () => ({
  prisma: {
    systemSetting: { findUnique: async ({ where }: { where: { key: string } }) => (where.key in settings ? { value: settings[where.key] } : null) },
    channelPassCredit: {
      findUnique: async ({ where }: { where: { workspaceId_network: { workspaceId: string; network: string } } }) =>
        credits.find((c) => c.workspaceId === where.workspaceId_network.workspaceId && c.network === where.workspaceId_network.network) ?? null,
      delete: async ({ where }: { where: { workspaceId_network: { workspaceId: string; network: string } } }) => {
        credits = credits.filter((c) => !(c.workspaceId === where.workspaceId_network.workspaceId && c.network === where.workspaceId_network.network))
      },
      upsert: async ({ where, create, update }: { where: { workspaceId_network: { workspaceId: string; network: string } }; create: Row; update: Row }) => {
        const i = credits.findIndex((c) => c.workspaceId === where.workspaceId_network.workspaceId && c.network === where.workspaceId_network.network)
        if (i >= 0) credits[i] = { ...credits[i], ...update }
        else credits.push(create)
      },
    },
    socialAccount: { findUnique: async ({ where }: { where: { id: string } }) => accounts.find((a) => a.id === where.id) ?? null },
  },
}))

const ch = await import('@/lib/billing/channels')

beforeEach(() => {
  for (const k of Object.keys(settings)) delete settings[k]
  credits = []
  accounts = []
})

describe('channelPublishBlockReason', () => {
  const ws = 'w1'
  it('allows everything while per-channel billing is off', async () => {
    expect(await ch.channelPublishBlockReason({ workspaceId: ws, paidUntil: null })).toBeNull()
  })
  it('allows a paid pass, blocks one that was never paid', async () => {
    settings['billing.per_channel_enabled'] = true
    expect(await ch.channelPublishBlockReason({ workspaceId: ws, paidUntil: new Date(Date.now() + 3 * DAY) })).toBeNull()
    expect(await ch.channelPublishBlockReason({ workspaceId: ws, paidUntil: null })).toMatch(/no active channel pass/)
  })
  it('keeps publishing through the grace window, stops after it', async () => {
    settings['billing.per_channel_enabled'] = true
    const inGrace = new Date(Date.now() - (ch.CHANNEL_GRACE_DAYS - 1) * DAY)
    expect(await ch.channelPublishBlockReason({ workspaceId: ws, paidUntil: inGrace })).toBeNull()
    const lapsed = new Date(Date.now() - (ch.CHANNEL_GRACE_DAYS + 1) * DAY)
    expect(await ch.channelPublishBlockReason({ id: 'a1', workspaceId: ws, paidUntil: lapsed })).toMatch(/Renew/)
  })
})

describe('pay-before-connect credits', () => {
  it('billing off: connect is unlimited and nothing is consumed', async () => {
    expect(await ch.channelConnectPaidUntil('w1', 'telegram')).toBe('unlimited')
    expect(await ch.consumeChannelPassCredit('w1', 'telegram')).toBeNull()
  })
  it('needs a credit when billing is on, then consumes it exactly once', async () => {
    settings['billing.per_channel_enabled'] = true
    expect(await ch.channelConnectPaidUntil('w1', 'linkedin_page')).toBeNull()
    await ch.grantChannelPassCredit('w1', 'linkedin_page', 1)
    const first = await ch.consumeChannelPassCredit('w1', 'linkedin_page')
    expect(first).toBeInstanceOf(Date)
    expect((first as Date).getTime()).toBeGreaterThan(Date.now() + 29 * DAY)
    expect(await ch.consumeChannelPassCredit('w1', 'linkedin_page')).toBeNull()
  })
  it('an expired credit does not unlock connecting', async () => {
    settings['billing.per_channel_enabled'] = true
    credits.push({ workspaceId: 'w1', network: 'discord', paidUntil: new Date(Date.now() - DAY) })
    expect(await ch.channelConnectPaidUntil('w1', 'discord')).toBeNull()
  })
  it('credits are per workspace and per network', async () => {
    settings['billing.per_channel_enabled'] = true
    await ch.grantChannelPassCredit('w1', 'telegram', 1)
    expect(await ch.channelConnectPaidUntil('w2', 'telegram')).toBeNull()
    expect(await ch.channelConnectPaidUntil('w1', 'discord')).toBeNull()
    expect(await ch.channelConnectPaidUntil('w1', 'telegram')).toBeInstanceOf(Date)
  })
  it('paying again before connecting extends the credit, not replaces it', async () => {
    settings['billing.per_channel_enabled'] = true
    await ch.grantChannelPassCredit('w1', 'x', 1)
    await ch.grantChannelPassCredit('w1', 'x', 2)
    const until = (await ch.channelConnectPaidUntil('w1', 'x')) as Date
    expect(until.getTime()).toBeGreaterThan(Date.now() + 89 * DAY)
  })
})

describe('prices', () => {
  it('uses the per-network price, else the default, and ignores junk values', async () => {
    settings['billing.channel_prices'] = { default: 200, networks: { linkedin_page: 300, x: -5, telegram: 'abc' } }
    const p = await ch.getChannelPrices()
    expect(ch.priceForNetwork(p, 'linkedin_page')).toBe(300)
    expect(ch.priceForNetwork(p, 'x')).toBe(200)
    expect(ch.priceForNetwork(p, 'telegram')).toBe(200)
    expect(ch.priceForNetwork(p, 'discord')).toBe(200)
  })
  it('no prices configured: zero default (sheet stays hidden)', async () => {
    const p = await ch.getChannelPrices()
    expect(p.default).toBe(0)
  })
})

describe('releasePostizSlotIfAny', () => {
  it('ignores empty ids and native accounts', async () => {
    await ch.releasePostizSlotIfAny('')
    accounts.push({ id: 'a1', network: 'telegram', secretEnc: null })
    await expect(ch.releasePostizSlotIfAny('a1')).resolves.toBeUndefined()
  })
})
