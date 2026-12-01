import crypto from 'crypto'
import { prisma } from '@/lib/prisma'

const DEFAULT_POLAR_API = 'https://sandbox-api.polar.sh/v1'
const POLAR_VERSION = '2026-10'
const WEBHOOK_TOLERANCE_SECONDS = 300

interface PolarConfig {
  accessToken: string
  webhookSecret: string
  apiBase: string
}

async function loadSettings(keys: string[]): Promise<Record<string, string>> {
  const rows = await prisma.systemSetting.findMany({
    where: { key: { in: keys } },
    select: { key: true, value: true },
  })
  const out: Record<string, string> = {}
  for (const row of rows) {
    if (typeof row.value === 'string' && row.value) out[row.key] = row.value
  }
  return out
}

export async function getPolarConfig(): Promise<PolarConfig> {
  let accessToken = process.env.POLAR_ACCESS_TOKEN || ''
  let webhookSecret = process.env.POLAR_WEBHOOK_SECRET || ''
  const apiBase = process.env.POLAR_API_BASE || DEFAULT_POLAR_API

  if (!accessToken || !webhookSecret) {
    const settings = await loadSettings(['polar.access_token', 'polar.webhook_secret'])
    accessToken = accessToken || settings['polar.access_token'] || ''
    webhookSecret = webhookSecret || settings['polar.webhook_secret'] || ''
  }

  if (!accessToken || !webhookSecret) {
    throw new Error('POLAR_ACCESS_TOKEN and POLAR_WEBHOOK_SECRET must be set in env or system_settings')
  }

  return { accessToken, webhookSecret, apiBase }
}

export async function getPolarWebhookSecret(): Promise<string> {
  return (await getPolarConfig()).webhookSecret
}

export async function isPolarConfigured(): Promise<boolean> {
  try {
    await getPolarConfig()
    return true
  } catch {
    return false
  }
}

/** Product mapping lives in system_settings: polar.product.<plan>.<cycle>, falling back to polar.product.<cycle>. */
export async function getPolarProductId(planName: string, billingCycle: 'monthly' | 'annual'): Promise<string> {
  const planKey = `polar.product.${planName}.${billingCycle}`
  const genericKey = `polar.product.${billingCycle}`
  const settings = await loadSettings([planKey, genericKey])
  const productId = settings[planKey] || settings[genericKey]
  if (!productId) throw new Error(`No Polar product configured for ${planName} (${billingCycle})`)
  return productId
}

export async function createPolarCheckout(opts: {
  planName: string
  billingCycle: 'monthly' | 'annual'
  userId: string
  userEmail?: string
  successUrl: string
}): Promise<{ checkoutUrl: string; sessionId: string }> {
  const { accessToken, apiBase } = await getPolarConfig()
  const productId = await getPolarProductId(opts.planName, opts.billingCycle)

  const body: Record<string, unknown> = {
    products: [productId],
    external_customer_id: opts.userId,
    success_url: opts.successUrl,
    metadata: { plan: opts.planName, billing_cycle: opts.billingCycle },
  }
  if (opts.userEmail) body.customer_email = opts.userEmail

  const res = await fetch(`${apiBase}/checkouts/`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      'Polar-Version': POLAR_VERSION,
    },
    body: JSON.stringify(body),
  })

  const data = (await res.json().catch(() => null)) as
    | { id?: string; url?: string; detail?: unknown }
    | null

  if (!res.ok || !data?.id || !data?.url) {
    const detail = data?.detail ? JSON.stringify(data.detail).slice(0, 300) : 'no checkout returned'
    throw new Error(`Polar checkout failed (${res.status}): ${detail}`)
  }

  return { checkoutUrl: data.url, sessionId: data.id }
}

function header(headers: Record<string, string | undefined>, name: string): string {
  return headers[name] || headers[name.toLowerCase()] || headers[name.toUpperCase()] || ''
}

/**
 * Polar signs deliveries with the Standard Webhooks scheme:
 * signature = base64(HMAC-SHA256(base64decode(secret without its prefix), "{id}.{timestamp}.{body}")).
 * We accept either the base64-decoded key or the literal secret so a dashboard-issued secret always verifies.
 */
export function verifyPolarWebhook(
  rawBody: string,
  headers: Record<string, string | undefined>,
  secret: string,
): boolean {
  const id = header(headers, 'webhook-id')
  const timestamp = header(headers, 'webhook-timestamp')
  const signatureHeader = header(headers, 'webhook-signature')
  if (!id || !timestamp || !signatureHeader) return false

  const age = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp))
  if (!Number.isFinite(age) || age > WEBHOOK_TOLERANCE_SECONDS) return false

  const content = `${id}.${timestamp}.${rawBody}`
  const provided = signatureHeader
    .split(' ')
    .map((part) => (part.includes(',') ? part.slice(part.indexOf(',') + 1) : part))
    .filter(Boolean)
  if (provided.length === 0) return false

  const keys: Buffer[] = []
  const bare = secret.replace(/^(whsec_|polar_whs_)/, '')
  try {
    const decoded = Buffer.from(bare, 'base64')
    if (decoded.length > 0) keys.push(decoded)
  } catch {
    // ignore: fall through to the literal secret
  }
  keys.push(Buffer.from(secret, 'utf8'))

  for (const key of keys) {
    const expected = crypto.createHmac('sha256', key).update(content, 'utf8').digest('base64')
    for (const candidate of provided) {
      const a = Buffer.from(candidate, 'utf8')
      const b = Buffer.from(expected, 'utf8')
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) return true
    }
  }

  return false
}
