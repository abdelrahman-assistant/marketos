import { prisma } from '@/lib/prisma'
import { getXpaySettings } from './xpay'

export type PaymentEnvironment = 'sandbox' | 'live'

/**
 * Where the active payments integration points, so money pages can show an
 * explicit Sandbox/Live badge. XPay wins when enabled with a key for its
 * current mode; otherwise the Polar base URL (sandbox default).
 */
export async function getPaymentEnvironment(): Promise<PaymentEnvironment> {
  if (process.env.XPAY_SECRET_KEY) {
    return process.env.XPAY_SECRET_KEY.startsWith('sk_live') ? 'live' : 'sandbox'
  }
  try {
    const xpay = await getXpaySettings()
    if (xpay.enabled && xpay.activeSecretKey) {
      return xpay.mode === 'live' ? 'live' : 'sandbox'
    }
  } catch {
    // fall through to the env-based check
  }
  try {
    const row = await prisma.systemSetting.findFirst({ where: { key: 'polar.access_token' }, select: { key: true } })
    void row
  } catch {
    // ignore
  }
  const base = process.env.POLAR_API_BASE || 'https://sandbox-api.polar.sh/v1'
  return base.toLowerCase().includes('sandbox') ? 'sandbox' : 'live'
}
