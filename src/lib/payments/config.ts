import { prisma } from '@/lib/prisma'
import { isXpayConfigured } from './xpay'

export type PaymentProviderId = 'xpay' | 'polar' | 'stripe' | 'paymob'

/**
 * Which provider the billing button should use, without the client having to know.
 * Order: XPay > Polar (sandbox or live keys configured) > Stripe > Paymob.
 */
export async function resolvePaymentProvider(): Promise<PaymentProviderId> {
  const rows = await prisma.systemSetting.findMany({
    where: { key: { in: ['polar.access_token', 'stripe.secret_key'] } },
    select: { key: true, value: true },
  })
  const has = (key: string) => rows.some((r) => r.key === key && typeof r.value === 'string' && r.value)

  if (await isXpayConfigured()) return 'xpay'
  if (process.env.POLAR_ACCESS_TOKEN || has('polar.access_token')) return 'polar'
  if (process.env.STRIPE_SECRET_KEY || has('stripe.secret_key')) return 'stripe'
  return 'paymob'
}
