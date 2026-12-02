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
 * During a workspace owner's active trial, publishing stays open so the trial
 * shows the full product.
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

export async function listWorkspaceChannelBilling(workspaceId: string): Promise<{ enabled: boolean; pricesKnown: boolean; channels: ChannelBillingRow[] }> {
  const [enabled, prices, accounts] = await Promise.all([
    isPerChannelBillingEnabled(),
    getChannelPrices(),
    prisma.socialAccount.findMany({
      where: { workspaceId, status: { not: 'deleted' } },
      select: { id: true, network: true, handle: true, status: true, paidUntil: true },
      orderBy: { createdAt: 'asc' },
    }),
  ])
  const now = new Date()
  return {
    enabled,
    pricesKnown: prices.default > 0 || Object.keys(prices.networks).length > 0,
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

  // A workspace in trial keeps full publishing so the trial shows the product.
  const ws = await prisma.workspace.findUnique({ where: { id: account.workspaceId }, select: { ownerId: true } })
  if (ws) {
    const trial = await prisma.subscription.findFirst({
      where: { userId: ws.ownerId, status: 'trial', trialEndsAt: { gt: now } },
      select: { id: true },
    })
    if (trial) return null
  }
  return 'This channel has no active channel pass. Renew it from Settings > Billing to keep publishing.'
}
