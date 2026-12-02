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
// After a pass ends, publishing keeps working for this many days while the
// customer is reminded to renew. After grace, publishing stops but nothing is
// ever deleted: tokens, identifiers and content stay stored, and re-payment
// resumes the channel with no action from the customer.
export const CHANNEL_GRACE_DAYS = 5

/**
 * Postiz slot management. Only the LinkedIn Page channel is Postiz-backed
 * (secret blob { postiz: true, integrationId }); every other provider is native.
 * Releasing deletes the channel in Postiz to free its paid slot and parks the
 * MarketOS account as "reconnect": the account, its history and its pass stay,
 * and the customer reconnects (one sign-in) after renewing. Idempotent.
 */
export async function releasePostizSlotIfAny(accountId: string): Promise<void> {
  if (!accountId) return
  try {
    const acc = await prisma.socialAccount.findUnique({ where: { id: accountId }, select: { id: true, network: true, secretEnc: true } })
    if (!acc || acc.network !== 'linkedin_page' || !acc.secretEnc) return
    const { decryptToken, encryptToken } = await import('@/lib/crypto')
    const secret = JSON.parse(decryptToken(acc.secretEnc) || '{}') as { postiz?: boolean; integrationId?: string }
    if (!secret.postiz || !secret.integrationId) return
    const { postizCreds, postizDeleteChannel } = await import('@/lib/publishing/postiz')
    const creds = await postizCreds()
    if (!creds) return
    await postizDeleteChannel(creds, secret.integrationId)
    await prisma.socialAccount.update({ where: { id: acc.id }, data: { secretEnc: encryptToken(JSON.stringify({ postiz: true })), status: 'reconnect' } })
  } catch (e) {
    console.error('[postiz] slot release failed', e instanceof Error ? e.message : e)
  }
}

/** Re-linking needs the customer to sign in again, so there is nothing to do silently. */
export async function relinkPostizSlotIfAny(_accountId: string): Promise<void> { /* customer reconnects from the Connect page */ }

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
  /** Days until the pass ends (negative once expired). */
  daysLeft: number | null
  /** Past paidUntil but still inside the grace window. */
  inGrace: boolean
  /** Past the grace window: publishing is stopped until renewal. */
  expired: boolean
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
    channels: accounts.map((a) => {
      const msLeft = a.paidUntil ? a.paidUntil.getTime() - now.getTime() : null
      const daysLeft = msLeft === null ? null : Math.ceil(msLeft / (24 * 60 * 60 * 1000))
      const paid = !!a.paidUntil && a.paidUntil > now
      const inGrace = !!a.paidUntil && !paid && daysLeft !== null && daysLeft > -CHANNEL_GRACE_DAYS
      const expired = !!a.paidUntil && !paid && !inGrace
      return {
        accountId: a.id,
        network: a.network,
        handle: a.handle,
        status: a.status,
        paidUntil: a.paidUntil ? a.paidUntil.toISOString() : null,
        paid,
        priceEgp: priceForNetwork(prices, a.network),
        daysLeft,
        inGrace,
        expired,
      }
    }),
  }
}

/** Worker-side gate. Returns a human-readable block reason or null when allowed. */
export async function channelPublishBlockReason(account: { id?: string; workspaceId: string; paidUntil: Date | null }): Promise<string | null> {
  if (!(await isPerChannelBillingEnabled())) return null
  const now = new Date()
  if (account.paidUntil && account.paidUntil > now) return null
  // Grace window: keep publishing while the renewal reminder is shown.
  if (account.paidUntil) {
    const graceEnd = new Date(account.paidUntil.getTime() + CHANNEL_GRACE_DAYS * 24 * 60 * 60 * 1000)
    if (graceEnd > now) return null
    await releasePostizSlotIfAny(account.id || '')
  }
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
