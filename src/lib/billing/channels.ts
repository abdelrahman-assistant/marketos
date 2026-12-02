import { prisma } from '@/lib/prisma'

/**
 * PER-CHANNEL BILLING
 *
 * Product model: plans govern limits only. Publishing on a connected channel is
 * unlocked by a paid monthly channel pass (manual renew, one itemized checkout
 * over the workspace's connected channels). Prices are owner-configurable in
 * system_settings:
 *
 *   billing.per_channel_enabled  boolean (default false: rollout switch, gates enforcement)
 *   billing.channel_prices       { default: number, networks?: { [network]: number } } (EGP per channel per month)
 *
 * New channels are paid before they connect: a successful checkout for a
 * network without a connected account records a ChannelPassCredit, and the
 * OAuth connect flow consumes it (sets the account's paidUntil). Without a
 * credit, the connect start route bounces the user to a paywall.
 */

const PRICE_KEY = 'billing.channel_prices'
const ENABLED_KEY = 'billing.per_channel_enabled'

export const CHANNEL_PASS_DAYS = 30

export async function isPerChannelBillingEnabled(): Promise<boolean> {
  const row = await prisma.systemSetting.findUnique({ where: { key: ENABLED_KEY }, select: { value: true } })
  const v = row?.value
  if (typeof v === 'boolean') return v
  if (typeof v === 'string') return v === 'true' || v === '1'
  if (v && typeof v === 'object' && 'enabled' in (v as Record<string, unknown>)) return Boolean((v as Record<string, unknown>).enabled)
  return false
}

export async function getChannelPrices(): Promise<{ default: number; networks: Record<string, number> }> {
  const row = await prisma.systemSetting.findUnique({ where: { key: PRICE_KEY }, select: { value: true } })
  const v = row?.value
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>
    const def = typeof o.default === 'number' && o.default > 0 ? Math.round(o.default) : 0
    const networks: Record<string, number> = {}
    if (o.networks && typeof o.networks === 'object') {
      for (const [k, val] of Object.entries(o.networks as Record<string, unknown>)) {
        if (typeof val === 'number' && val > 0) networks[k] = Math.round(val)
      }
    }
    return { default: def, networks }
  }
  return { default: 0, networks: {} }
}

export function priceForNetwork(prices: { default: number; networks: Record<string, number> }, network: string): number {
  return prices.networks[network] ?? prices.default
}

export interface ChannelBillingRow {
  accountId: string
  network: string
  handle: string
  status: string
  paidUntil: string | null
  paid: boolean
  priceEgp: number
}

export async function listWorkspaceChannelBilling(workspaceId: string): Promise<{ enabled: boolean; pricesKnown: boolean; prices: { default: number; networks: Record<string, number> }; credits: string[]; channels: ChannelBillingRow[] }> {
  const [enabled, prices, accounts, creditRows] = await Promise.all([
    isPerChannelBillingEnabled(),
    getChannelPrices(),
    prisma.socialAccount.findMany({
      where: { workspaceId, status: { not: 'deleted' } },
      select: { id: true, network: true, handle: true, status: true, paidUntil: true },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.channelPassCredit.findMany({ where: { workspaceId, paidUntil: { gt: new Date() } }, select: { network: true } }),
  ])
  const now = new Date()
  return {
    enabled,
    pricesKnown: prices.default > 0 || Object.keys(prices.networks).length > 0,
    prices,
    credits: creditRows.map((c) => c.network),
    channels: accounts.map((a) => ({
      accountId: a.id,
      network: a.network,
      handle: a.handle,
      status: a.status,
      paidUntil: a.paidUntil ? a.paidUntil.toISOString() : null,
      paid: !!a.paidUntil && a.paidUntil > now,
      priceEgp: priceForNetwork(prices, a.network),
    })),
  }
}

/** Worker-side gate. Returns a human-readable block reason or null when allowed. */
export async function channelPublishBlockReason(account: { workspaceId: string; paidUntil: Date | null }): Promise<string | null> {
  if (!(await isPerChannelBillingEnabled())) return null
  const now = new Date()
  if (account.paidUntil && account.paidUntil > now) return null

  return 'This channel has no active channel pass. Renew it from Settings > Billing to keep publishing.'
}

/**
 * Connect-side gate (pay before connect). Returns the paidUntil the new
 * account should start with, or null when connecting this network requires a
 * checkout first. When per-channel billing is off, returns 'unlimited'.
 */
export async function channelConnectPaidUntil(workspaceId: string, network: string): Promise<Date | null | 'unlimited'> {
  if (!(await isPerChannelBillingEnabled())) return 'unlimited'
  const credit = await prisma.channelPassCredit.findUnique({
    where: { workspaceId_network: { workspaceId, network } },
    select: { id: true, paidUntil: true },
  })
  if (!credit || credit.paidUntil <= new Date()) return null
  return credit.paidUntil
}

/** Consume a credit after a successful connect: stamps the account and removes the credit. */
export async function consumeChannelPassCredit(workspaceId: string, network: string): Promise<Date | null> {
  const paidUntil = await channelConnectPaidUntil(workspaceId, network)
  if (!paidUntil || paidUntil === 'unlimited') return null
  await prisma.channelPassCredit.delete({ where: { workspaceId_network: { workspaceId, network } } }).catch(() => {})
  return paidUntil
}

/** Record or extend a credit after a paid checkout for a network with no connected account yet. */
export async function grantChannelPassCredit(workspaceId: string, network: string, months: number): Promise<void> {
  const now = new Date()
  const existing = await prisma.channelPassCredit.findUnique({ where: { workspaceId_network: { workspaceId, network } } })
  const base = existing && existing.paidUntil > now ? existing.paidUntil : now
  const paidUntil = new Date(base.getTime() + months * CHANNEL_PASS_DAYS * 24 * 60 * 60 * 1000)
  await prisma.channelPassCredit.upsert({
    where: { workspaceId_network: { workspaceId, network } },
    create: { workspaceId, network, paidUntil },
    update: { paidUntil },
  })
}
