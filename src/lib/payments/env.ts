import { prisma } from '@/lib/prisma'

export type PaymentEnvironment = 'sandbox' | 'live'

/**
 * Where the active payments integration points, so money pages can show an
 * explicit Sandbox/Live badge. XPay (test keys) wins when configured, then the
 * Polar base URL (sandbox default).
 */
export async function getPaymentEnvironment(): Promise<PaymentEnvironment> {
  try {
    const row = await prisma.systemSetting.findFirst({
      where: { key: 'xpay.secret_key' },
      select: { value: true },
    })
    if (typeof row?.value === 'string' && row.value) {
      return row.value.startsWith('sk_live') ? 'live' : 'sandbox'
    }
  } catch {
    // fall through to the env-based check
  }
  if (process.env.XPAY_SECRET_KEY) {
    return process.env.XPAY_SECRET_KEY.startsWith('sk_live') ? 'live' : 'sandbox'
  }
  const base = process.env.POLAR_API_BASE || 'https://sandbox-api.polar.sh/v1'
  return base.toLowerCase().includes('sandbox') ? 'sandbox' : 'live'
}
