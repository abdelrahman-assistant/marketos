import crypto from 'crypto'
import { createAdminClient } from '@/lib/supabase/server'
import type { PaymobConfig } from './types'

const PAYMOB_API = 'https://accept.paymob.com/api'

async function getConfig(): Promise<PaymobConfig> {
  let apiKey = process.env.PAYMOB_API_KEY
  let hmacSecret = process.env.PAYMOB_HMAC_SECRET
  let integrationId = process.env.PAYMOB_INTEGRATION_ID
  let iframeId = process.env.PAYMOB_IFRAME_ID

  if (!apiKey || !hmacSecret || !integrationId || !iframeId) {
    const supabase = createAdminClient()
    const { data: settings } = await supabase
      .from('system_settings')
      .select('key, value')
      .in('key', ['paymob.api_key', 'paymob.hmac_secret', 'paymob.integration_id', 'paymob.iframe_id'])

    if (settings) {
      for (const s of settings) {
        const val = s.value as string
        if (!val) continue
        if (s.key === 'paymob.api_key') apiKey = val
        else if (s.key === 'paymob.hmac_secret') hmacSecret = val
        else if (s.key === 'paymob.integration_id') integrationId = val
        else if (s.key === 'paymob.iframe_id') iframeId = val
      }
    }
  }

  if (!apiKey || !hmacSecret || !integrationId || !iframeId) {
    throw new Error('PAYMOB_API_KEY, PAYMOB_HMAC_SECRET, PAYMOB_INTEGRATION_ID, and PAYMOB_IFRAME_ID must be set in env or system_settings')
  }

  return { apiKey, hmacSecret, integrationId: parseInt(integrationId, 10), iframeId }
}

export const PAYMOB_PLANS: Record<string, number> = {
  starter: 30000,
  pro: 60000,
}

async function getAuthToken(apiKey: string): Promise<string> {
  const res = await fetch(`${PAYMOB_API}/auth/tokens`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ api_key: apiKey }),
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Paymob auth failed (${res.status}): ${text}`)
  }

  const data = await res.json()
  if (!data.token) throw new Error('Paymob auth returned no token')
  return data.token
}

async function paymobFetch(url: string, body: Record<string, unknown>): Promise<Record<string, unknown>> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Paymob API error (${res.status}): ${text}`)
  }

  const data = await res.json()
  if (data.error) throw new Error(data.error.message || data.error)
  return data
}

export async function createPaymentIntent(planName: string, userEmail?: string, userName?: string): Promise<{ checkoutUrl: string; paymentId: string }> {
  const config = await getConfig()
  const amountCents = PAYMOB_PLANS[planName]
  if (!amountCents) throw new Error(`Unknown plan: ${planName}`)

  const token = await getAuthToken(config.apiKey)

  const order = await paymobFetch(`${PAYMOB_API}/ecommerce/orders`, {
    auth_token: token,
    delivery_needed: false,
    amount_cents: amountCents,
    currency: 'EGP',
    items: [],
  })

  if (!order.id) throw new Error('Paymob order creation returned no ID')

  const paymentKey = await paymobFetch(`${PAYMOB_API}/acceptance/payments/payment_keys`, {
    auth_token: token,
    amount_cents: amountCents,
    expiration: 3600,
    order_id: order.id,
    billing_data: {
      apartment: 'NA',
      email: userEmail || 'no-reply@marktos.online',
      floor: 'NA',
      first_name: userName || 'PortfolioHub',
      street: 'NA',
      building: 'NA',
      phone_number: 'NA',
      shipping_method: 'PKG',
      postal_code: 'NA',
      city: 'NA',
      country: 'EG',
      last_name: '',
      state: 'NA',
    },
    currency: 'EGP',
    integration_id: config.integrationId,
    lock_order_when_paid: false,
  })

  if (!paymentKey.token) throw new Error('Paymob payment key creation failed')

  const checkoutUrl = `https://accept.paymob.com/api/acceptance/iframes/${config.iframeId}?payment_token=${paymentKey.token}`

  return { checkoutUrl, paymentId: order.id.toString() }
}

export async function verifyWebhookHmac(body: string, receivedHmac: string): Promise<boolean> {
  const config = await getConfig()
  const calculated = crypto.createHmac('sha512', config.hmacSecret).update(body).digest('hex')
  return calculated === receivedHmac
}
