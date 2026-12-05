import crypto from 'crypto'
import { prisma } from '@/lib/prisma'

/**
 * XPAY ADAPTER (xpay.app, Egyptian gateway)
 *
 * Contract: https://docs.xpay.app/en
 * Auth:      `Authorization: Bearer <secret key>` against https://api.xpay.app
 * Checkout:  POST /checkout/sessions with inline priceData (minor units) and an
 *            afterCompletion redirect; the response `url` hosts the payment page.
 * Webhooks:  XPay-Signature header `t=<ts>,v1=<hex>`; HMAC-SHA256 of `${t}.${rawBody}`
 *            with the endpoint's `whsec_` secret. Fulfil on `paymentStatus: "paid"`
 *            (checkout.session.completed, or async_payment_succeeded for Fawry).
 *
 * The platform owner manages everything from Admin -> Settings -> XPay:
 * test and live key pairs, a mode switch, and an enable toggle. All values live
 * in system_settings, are redacted from API responses, and never touch env/repo.
 */

const XPAY_API = 'https://api.xpay.app'
const WEBHOOK_TOLERANCE_SECONDS = 300

export type XpayMode = 'test' | 'live'

const SETTING_KEYS = [
  'xpay.enabled',
  'xpay.mode',
  'xpay.test_public_key',
  'xpay.test_secret_key',
  'xpay.live_public_key',
  'xpay.live_secret_key',
  'xpay.test_webhook_secret',
  'xpay.test_webhook_endpoint_id',
  'xpay.live_webhook_secret',
  'xpay.live_webhook_endpoint_id',
]

async function readSettings(): Promise<Record<string, unknown>> {
  const rows = await prisma.systemSetting.findMany({
    where: { key: { in: SETTING_KEYS } },
    select: { key: true, value: true },
  })
  const out: Record<string, unknown> = {}
  for (const row of rows) out[row.key] = row.value
  return out
}

function asString(v: unknown): string {
  return typeof v === 'string' ? v : ''
}

function asEnabled(v: unknown, fallback: boolean): boolean {
  if (typeof v === 'boolean') return v
  if (v && typeof v === 'object' && 'enabled' in (v as Record<string, unknown>)) {
    return Boolean((v as Record<string, unknown>).enabled)
  }
  if (typeof v === 'string') return v !== 'false' && v !== '0'
  return fallback
}

export interface XpaySettings {
  enabled: boolean
  mode: XpayMode
  testPublicKey: string
  testSecretKey: string
  livePublicKey: string
  liveSecretKey: string
  webhookSecret: string
  webhookEndpointId: string
  activeSecretKey: string
  activePublicKey: string
}

export async function getXpaySettings(): Promise<XpaySettings> {
  const s = await readSettings()
  const mode: XpayMode = asString(s['xpay.mode']) === 'live' ? 'live' : 'test'
  const testSecretKey = asString(s['xpay.test_secret_key'])
  const liveSecretKey = asString(s['xpay.live_secret_key'])
  const activeSecretKey = mode === 'live' ? liveSecretKey : testSecretKey
  return {
    enabled: asEnabled(s['xpay.enabled'], false),
    mode,
    testPublicKey: asString(s['xpay.test_public_key']),
    testSecretKey,
    livePublicKey: asString(s['xpay.live_public_key']),
    liveSecretKey,
    webhookSecret: asString(s[`xpay.${mode}_webhook_secret`]),
    webhookEndpointId: asString(s[`xpay.${mode}_webhook_endpoint_id`]),
    activeSecretKey,
    activePublicKey: mode === 'live' ? asString(s['xpay.live_public_key']) : asString(s['xpay.test_public_key']),
  }
}

export async function getXpayConfig(): Promise<{ secretKey: string; publicKey: string; mode: XpayMode; webhookSecret: string; webhookEndpointId: string }> {
  if (process.env.XPAY_SECRET_KEY) {
    const secretKey = process.env.XPAY_SECRET_KEY
    const s = await getXpaySettings()
    return {
      secretKey,
      publicKey: process.env.XPAY_PUBLIC_KEY || s.activePublicKey,
      mode: secretKey.startsWith('sk_live') ? 'live' : 'test',
      webhookSecret: s.webhookSecret,
      webhookEndpointId: s.webhookEndpointId,
    }
  }
  const s = await getXpaySettings()
  if (!s.enabled) throw new Error('XPay is disabled (Admin -> Settings -> XPay)')
  if (!s.activeSecretKey) throw new Error(`XPay ${s.mode} secret key is not configured`)
  return {
    secretKey: s.activeSecretKey,
    publicKey: s.activePublicKey,
    mode: s.mode,
    webhookSecret: s.webhookSecret,
    webhookEndpointId: s.webhookEndpointId,
  }
}

export async function isXpayConfigured(): Promise<boolean> {
  try {
    await getXpayConfig()
    return true
  } catch {
    return false
  }
}

async function xpayFetch(path: string, init: RequestInit): Promise<{ ok: boolean; status: number; data: Record<string, unknown> | null }> {
  const { secretKey } = await getXpayConfig()
  const res = await fetch(`${XPAY_API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${secretKey}`,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  })
  const data = (await res.json().catch(() => null)) as Record<string, unknown> | null
  return { ok: res.ok, status: res.status, data }
}

/**
 * Register our webhook endpoint with XPay (once per mode) and store the
 * signing secret. The secret is only returned at creation, so it goes straight
 * into system_settings; if the endpoint already exists we skip the call.
 */
async function ensureXpayWebhook(endpointUrl: string): Promise<void> {
  const cfg = await getXpayConfig()
  if (cfg.webhookSecret && cfg.webhookEndpointId) {
    await ensureInvoiceWebhookEvents(cfg.webhookEndpointId)
    return
  }
  const { ok, status, data } = await xpayFetch('/webhook-endpoints', {
    method: 'POST',
    body: JSON.stringify({
      url: endpointUrl,
      description: 'MarketOS payments',
      enabledEvents: ['*'],
    }),
  })
  const id = typeof data?.id === 'string' ? data.id : ''
  const secret = typeof data?.signingSecret === 'string' ? data.signingSecret : typeof data?.secret === 'string' ? data.secret : ''
  if (!ok || !id || !secret) {
    // Not fatal for checkout creation: the owner can create the endpoint in the
    // XPay dashboard and paste the whsec_ into the settings page instead.
    console.warn(`[xpay] webhook endpoint auto-registration failed (${status}): ${JSON.stringify(data).slice(0, 200)}`)
    return
  }
  await prisma.systemSetting.createMany({
    data: [
      { key: `xpay.${cfg.mode}_webhook_secret`, value: secret, type: 'string', description: `XPay ${cfg.mode} webhook signing secret (whsec_)` },
      { key: `xpay.${cfg.mode}_webhook_endpoint_id`, value: id, type: 'string', description: `XPay ${cfg.mode} webhook endpoint id` },
    ],
    skipDuplicates: true,
  })
}

/**
 * MarketOS dark-UI identity for the hosted checkout page. Matches globals.css:
 * primary #0066cc brand blue, dark surfaces, Inter. Logo, business name and
 * favicon are dashboard-only (XPay Settings -> Branding), not per-session.
 */
const XPAY_BRANDING = {
  colorMode: 'dark',
  borderStyle: 'rounded',
  spacing: 'normal',
  inputSize: 'medium',
  inputStyle: 'outlined',
  formLayout: 'spacious',
  fontFamily: 'Inter, sans-serif',
  colors: {
    primary: '#0066cc',
    primaryForeground: '#ffffff',
    background: '#0e0e10',
    foreground: '#f5f5f7',
    muted: '#1f1f23',
    mutedForeground: '#a1a1a6',
    accent: '#2997ff',
    accentForeground: '#ffffff',
    border: '#333336',
    input: '#333336',
    ring: '#2997ff',
    destructive: '#F87171',
  },
}

export async function createXpayCheckout(opts: {
  planName: string
  billingCycle: 'monthly' | 'annual'
  amountEgp: number
  userId: string
  userEmail?: string
  successUrl: string
  webhookUrl: string
}): Promise<{ checkoutUrl: string; sessionId: string }> {
  await ensureXpayWebhook(opts.webhookUrl)

  const body: Record<string, unknown> = {
    afterCompletion: { type: 'redirect', redirect: { url: opts.successUrl } },
    brandingSettings: XPAY_BRANDING,
    lineItems: [
      {
        priceData: {
          currency: 'EGP',
          unitAmount: Math.round(opts.amountEgp * 100),
          productData: {
            name: `MarketOS ${opts.planName} (${opts.billingCycle === 'annual' ? 'annual' : 'monthly'})`,
            externalId: `marketos_${opts.planName}`,
          },
        },
        quantity: 1,
      },
    ],
    metadata: {
      plan: opts.planName,
      billing_cycle: opts.billingCycle,
      user_id: opts.userId,
    },
  }
  body.externalCustomerId = opts.userId
  if (opts.userEmail) body.customerDetails = { email: opts.userEmail }

  const { ok, status, data } = await xpayFetch('/checkout/sessions', { method: 'POST', body: JSON.stringify(body) })
  const id = typeof data?.id === 'string' ? data.id : ''
  const url = typeof data?.url === 'string' ? data.url : ''
  if (!ok || !id || !url) {
    throw new Error(`XPay checkout failed (${status}): ${JSON.stringify(data).slice(0, 300)}`)
  }
  return { checkoutUrl: url, sessionId: id }
}

/**
 * Itemized per-channel renewal checkout: one line item per connected channel,
 * 30 days each, manual renew. Fulfilled by the webhook branch keyed on
 * metadata.kind === 'channel_renew'.
 */
export async function createXpayChannelCheckout(opts: {
  workspaceName: string
  items: { accountId?: string; network: string; handle?: string; priceEgp: number }[]
  userId: string
  userEmail?: string
  workspaceId: string
  successUrl: string
  webhookUrl: string
}): Promise<{ checkoutUrl: string; sessionId: string; totalEgp: number }> {
  await ensureXpayWebhook(opts.webhookUrl)

  const lineItems = opts.items.map((it) => ({
    priceData: {
      currency: 'EGP',
      unitAmount: Math.round(it.priceEgp * 100),
      productData: {
        name: it.handle ? `${it.network} @${it.handle} - 30 days (${opts.workspaceName})` : `${it.network} channel - 30 days (${opts.workspaceName})`,
        externalId: it.accountId ? `channel_${it.accountId}` : `channel_new_${it.network}`,
      },
    },
    quantity: 1,
  }))
  const totalEgp = opts.items.reduce((sum, it) => sum + it.priceEgp, 0)

  const body: Record<string, unknown> = {
    afterCompletion: { type: 'redirect', redirect: { url: opts.successUrl } },
    brandingSettings: XPAY_BRANDING,
    lineItems,
    metadata: {
      kind: 'channel_renew',
      workspace_id: opts.workspaceId,
      user_id: opts.userId,
      channel_count: String(opts.items.length),
    },
  }
  body.externalCustomerId = opts.userId
  if (opts.userEmail) body.customerDetails = { email: opts.userEmail }

  const { ok, status, data } = await xpayFetch('/checkout/sessions', { method: 'POST', body: JSON.stringify(body) })
  const id = typeof data?.id === 'string' ? data.id : ''
  const url = typeof data?.url === 'string' ? data.url : ''
  if (!ok || !id || !url) {
    throw new Error(`XPay channel checkout failed (${status}): ${JSON.stringify(data).slice(0, 300)}`)
  }
  return { checkoutUrl: url, sessionId: id, totalEgp }
}

/**
 * Invoice-based renewal (XPay Invoices).
 * Docs: https://docs.xpay.app/en/integrate/invoices
 *
 * A subscription renewal is a real invoice, not a checkout session: the server
 * creates a draft for a saved customer, finalizes and sends it, the customer
 * pays on hostedInvoiceUrl, and the `invoice.paid` webhook extends the period.
 * Invoices are what make refunds, credit notes and a payment record possible.
 */
let invoiceWebhookEventsEnsured = false

async function ensureInvoiceWebhookEvents(endpointId: string): Promise<void> {
  if (invoiceWebhookEventsEnsured) return
  const { ok, status, data } = await xpayFetch(`/webhook-endpoints/${endpointId}`, {
    method: 'PATCH',
    body: JSON.stringify({ enabledEvents: ['*'] }),
  })
  if (!ok) {
    console.warn(`[xpay] could not widen webhook events (${status}): ${JSON.stringify(data).slice(0, 200)}`)
    return
  }
  invoiceWebhookEventsEnsured = true
}

export async function ensureXpayCustomer(opts: {
  userId: string
  email?: string | null
  name?: string | null
}): Promise<string> {
  const search = async (): Promise<string> => {
    const res = await xpayFetch(`/customers?limit=10&search=${encodeURIComponent(opts.userId)}`, { method: 'GET' })
    const list = Array.isArray(res.data?.data) ? (res.data?.data as Record<string, unknown>[]) : []
    const hit = list.find((c) => c.externalId === opts.userId)
    return hit && typeof hit.id === 'string' ? hit.id : ''
  }

  const existing = await search()
  if (existing) return existing

  const created = await xpayFetch('/customers', {
    method: 'POST',
    body: JSON.stringify({
      name: opts.name || null,
      email: opts.email || null,
      externalId: opts.userId,
      locale: 'ar',
      currency: 'EGP',
    }),
  })
  const id = typeof created.data?.id === 'string' ? created.data.id : ''
  if (id) return id

  // A duplicate externalId comes back as a 4xx; search once more before giving up.
  const retry = await search()
  if (retry) return retry
  throw new Error(`XPay customer failed (${created.status}): ${JSON.stringify(created.data).slice(0, 300)}`)
}

export async function createXpayInvoice(opts: {
  userId: string
  userEmail?: string | null
  userName?: string | null
  description: string
  amountEgp: number
  subscriptionId: string
  billingCycle: 'monthly' | 'annual'
  daysUntilDue?: number
  webhookUrl: string
}): Promise<{ invoiceId: string; hostedInvoiceUrl: string; number: string | null; status: string }> {
  await ensureXpayWebhook(opts.webhookUrl)
  const cfg = await getXpayConfig()
  if (cfg.webhookEndpointId) await ensureInvoiceWebhookEvents(cfg.webhookEndpointId)

  const customerId = await ensureXpayCustomer({
    userId: opts.userId,
    email: opts.userEmail,
    name: opts.userName,
  })

  const body: Record<string, unknown> = {
    customerId,
    daysUntilDue: opts.daysUntilDue ?? 7,
    lines: [
      {
        description: opts.description,
        quantity: 1,
        unitAmount: Math.round(opts.amountEgp * 100),
      },
    ],
    metadata: {
      kind: 'subscription_renewal',
      subscription_id: opts.subscriptionId,
      user_id: opts.userId,
      billing_cycle: opts.billingCycle,
    },
  }
  if (opts.userEmail) body.delivery = { channels: ['email'] }

  const draft = await xpayFetch('/invoices', { method: 'POST', body: JSON.stringify(body) })
  const invoiceId = typeof draft.data?.id === 'string' ? draft.data.id : ''
  if (!invoiceId) throw new Error(`XPay invoice failed (${draft.status}): ${JSON.stringify(draft.data).slice(0, 300)}`)

  // Sending finalizes first, so one call issues the number and the pay link.
  const sent = await xpayFetch(`/invoices/${invoiceId}/send`, { method: 'POST', body: JSON.stringify({}) })
  const invoice = (sent.ok ? sent.data : draft.data) || {}
  const hostedInvoiceUrl = typeof invoice.hostedInvoiceUrl === 'string' ? invoice.hostedInvoiceUrl : ''
  const number = typeof invoice.number === 'string' ? invoice.number : null
  const status = typeof invoice.status === 'string' ? invoice.status : 'open'
  if (!hostedInvoiceUrl) {
    throw new Error(`XPay invoice ${invoiceId} has no pay link (send ${sent.status}): ${JSON.stringify(sent.data).slice(0, 200)}`)
  }
  return { invoiceId, hostedInvoiceUrl, number, status }
}

function pickString(obj: unknown, keys: string[]): string {
  if (!obj || typeof obj !== 'object') return ''
  const rec = obj as Record<string, unknown>
  for (const k of keys) {
    const v = rec[k]
    if (typeof v === 'string' && v) return v
  }
  return ''
}

/**
 * Find the payment intent a payment can be refunded against. Newer payments
 * store it; older ones are resolved from the invoice or checkout session.
 */
export async function resolveXpayPaymentIntentId(opts: {
  orderId?: string | null
  metadata?: Record<string, unknown>
}): Promise<string> {
  const meta = opts.metadata || {}
  const stored = pickString(meta, ['xpay_payment_intent_id', 'payment_intent_id'])
  if (stored) return stored

  const orderId = opts.orderId || ''
  if (orderId.startsWith('pi_')) return orderId

  if (orderId.startsWith('in_')) {
    const inv = await xpayFetch(`/invoices/${orderId}`, { method: 'GET' })
    const payments = Array.isArray(inv.data?.payments) ? (inv.data?.payments as Record<string, unknown>[]) : []
    for (const p of [...payments].reverse()) {
      // Invoice Payment carries the intent inside a nested `payment` object.
      const id =
        pickString(p, ['paymentIntentId', 'payment_intent_id']) ||
        pickString(p.payment, ['paymentIntentId', 'payment_intent_id']) ||
        pickString(p.paymentIntent, ['id'])
      if (id) return id
    }
  }

  if (orderId.startsWith('cs_')) {
    const session = await xpayFetch(`/checkout/sessions/${orderId}`, { method: 'GET' })
    const id = pickString(session.data?.paymentIntent, ['id']) || pickString(session.data, ['paymentIntentId'])
    if (id) return id
  }

  return ''
}

export async function createXpayRefund(opts: {
  paymentIntentId: string
  amountEgp?: number
  reason?: string
  metadata?: Record<string, unknown>
}): Promise<{ refundId: string; amountEgp: number; status: string }> {
  const body: Record<string, unknown> = { paymentIntentId: opts.paymentIntentId }
  if (typeof opts.amountEgp === 'number' && opts.amountEgp > 0) body.amount = Math.round(opts.amountEgp * 100)
  if (opts.reason) body.reason = opts.reason
  if (opts.metadata) body.metadata = opts.metadata

  const { ok, status, data } = await xpayFetch('/refunds', { method: 'POST', body: JSON.stringify(body) })
  const refundId = pickString(data, ['id'])
  if (!ok || !refundId) throw new Error(`XPay refund failed (${status}): ${JSON.stringify(data).slice(0, 300)}`)
  const amountMinor = typeof data?.amount === 'number' ? data.amount : null
  return {
    refundId,
    amountEgp: amountMinor != null ? Math.round(amountMinor / 100) : opts.amountEgp ?? 0,
    status: pickString(data, ['status']) || 'pending',
  }
}

/**
 * XPay-Signature: `t=<unix>,v1=<hex hmac-sha256 of "${t}.${rawBody}" with whsec_>`.
 */
export function verifyXpayWebhook(rawBody: string, headers: Record<string, string | undefined>, secret: string): boolean {
  const header = headers['xpay-signature'] || headers['XPay-Signature'] || headers['XPAY-SIGNATURE'] || ''
  if (!header || !secret) return false
  const parts = Object.fromEntries(header.split(',').map((kv) => kv.split('='))) as Record<string, string>
  const timestamp = parts.t
  const signature = parts.v1
  if (!timestamp || !signature) return false

  const age = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp))
  if (!Number.isFinite(age) || age > WEBHOOK_TOLERANCE_SECONDS) return false

  const expected = crypto.createHmac('sha256', secret).update(`${timestamp}.${rawBody}`, 'utf8').digest('hex')
  const a = Buffer.from(signature, 'utf8')
  const b = Buffer.from(expected, 'utf8')
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}
