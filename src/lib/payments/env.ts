export type PaymentEnvironment = 'sandbox' | 'live'

/**
 * Where the Polar integration points. Determined by POLAR_API_BASE (or the
 * sandbox default) so money pages can show an explicit Sandbox/Live badge.
 */
export function getPaymentEnvironment(): PaymentEnvironment {
  const base = process.env.POLAR_API_BASE || 'https://sandbox-api.polar.sh/v1'
  return base.toLowerCase().includes('sandbox') ? 'sandbox' : 'live'
}
