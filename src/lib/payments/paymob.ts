import crypto from 'crypto'

const PAYMOB_API = 'https://accept.paymob.com/api'

function getConfig() {
  const apiKey = process.env.PAYMOB_API_KEY
  const hmacSecret = process.env.PAYMOB_HMAC_SECRET
  const integrationId = process.env.PAYMOB_INTEGRATION_ID
  const iframeId = process.env.PAYMOB_IFRAME_ID

  if (!apiKey || !hmacSecret || !integrationId || !iframeId) {
    throw new Error('PAYMOB_API_KEY, PAYMOB_HMAC_SECRET, PAYMOB_INTEGRATION_ID, and PAYMOB_IFRAME_ID must be set')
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
  const config = getConfig()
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
      email: userEmail || 'no-reply@marketos.com',
      floor: 'NA',
      first_name: userName || 'MarketOS',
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

export function verifyWebhookHmac(body: string, receivedHmac: string): boolean {
  const { hmacSecret } = getConfig()
  const calculated = crypto.createHmac('sha512', hmacSecret).update(body).digest('hex')
  return calculated === receivedHmac
}
