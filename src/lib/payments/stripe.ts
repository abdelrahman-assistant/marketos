import crypto from 'crypto'
import { prisma } from '@/lib/prisma'

const STRIPE_API = 'https://api.stripe.com/v1'
const WEBHOOK_TOLERANCE_SECONDS = 300

interface StripeConfig {
  secretKey: string
  webhookSecret: string
}

async function getStripeConfig(): Promise<StripeConfig> {
  let secretKey = process.env.STRIPE_SECRET_KEY
  let webhookSecret = process.env.STRIPE_WEBHOOK_SECRET

  if (!secretKey || !webhookSecret) {
    const settings = await prisma.systemSetting.findMany({
      where: { key: { in: ['stripe.secret_key', 'stripe.webhook_secret'] } },
      select: { key: true, value: true },
    })
    for (const s of settings) {
      const val = typeof s.value === 'string' ? s.value : null
      if (!val) continue
      if (s.key === 'stripe.secret_key') secretKey = val
      else if (s.key === 'stripe.webhook_secret') webhookSecret = val
    }
  }

  if (!secretKey || !webhookSecret) {
    throw new Error('STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET must be set in env or system_settings')
  }

  return { secretKey, webhookSecret }
}

export async function getStripeWebhookSecret(): Promise<string> {
  return (await getStripeConfig()).webhookSecret
}

export async function createStripeCheckout(opts: {
  planName: string
  billingCycle: 'monthly' | 'annual'
  amountEgp: number
  userEmail?: string
  userName?: string
  successUrl: string
  cancelUrl: string
}): Promise<{ checkoutUrl: string; sessionId: string }> {
  const { secretKey } = await getStripeConfig()

  const params = new URLSearchParams()
  params.set('mode', 'payment')
  params.set('success_url', opts.successUrl)
  params.set('cancel_url', opts.cancelUrl)
  if (opts.userEmail) params.set('customer_email', opts.userEmail)
  params.set('line_items[0][quantity]', '1')
  params.set('line_items[0][price_data][currency]', 'egp')
  params.set('line_items[0][price_data][unit_amount]', String(Math.round(opts.amountEgp * 100)))
  params.set(
    'line_items[0][price_data][product_data][name]',
    `MarketOS ${opts.planName} (${opts.billingCycle === 'annual' ? 'annual' : 'monthly'})`,
  )
  params.set('metadata[plan]', opts.planName)
  params.set('metadata[billing_cycle]', opts.billingCycle)
  params.set('payment_intent_data[metadata][plan]', opts.planName)
  params.set('payment_intent_data[metadata][billing_cycle]', opts.billingCycle)

  const res = await fetch(`${STRIPE_API}/checkout/sessions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secretKey}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  })

  const data = (await res.json()) as { id?: string; url?: string; error?: { message?: string } }
  if (!res.ok || !data.id || !data.url) {
    throw new Error(`Stripe checkout failed (${res.status}): ${data.error?.message || 'no session returned'}`)
  }

  return { checkoutUrl: data.url, sessionId: data.id }
}

export function verifyStripeWebhook(rawBody: string, signatureHeader: string, secret: string): boolean {
  const parts = new Map(
    signatureHeader.split(',').map((kv) => {
      const idx = kv.indexOf('=')
      return [kv.slice(0, idx), kv.slice(idx + 1)] as [string, string]
    }),
  )
  const timestamp = parts.get('t')
  const signature = parts.get('v1')
  if (!timestamp || !signature) return false

  const age = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp))
  if (!Number.isFinite(age) || age > WEBHOOK_TOLERANCE_SECONDS) return false

  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}.${rawBody}`, 'utf8')
    .digest('hex')

  const a = Buffer.from(signature, 'utf8')
  const b = Buffer.from(expected, 'utf8')
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}
