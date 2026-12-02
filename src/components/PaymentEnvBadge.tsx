'use client'

import { useI18n } from '@/components/I18nProvider'

/**
 * Explicit Sandbox/Live marker for pages that touch money. Rendered whenever
 * the payments provider is not in live mode so test charges are never
 * mistaken for real revenue.
 */
export function PaymentEnvBadge({ env }: { env: 'sandbox' | 'live' }) {
  const { t } = useI18n()
  if (env === 'live') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-500">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
        {t('Live payments')}
      </span>
    )
  }
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-semibold text-amber-600 dark:text-amber-400"
      title={t('Payments run in the Polar sandbox - no real money moves')}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
      {t('Sandbox mode')}
    </span>
  )
}
