/**
 * Refund policy, as the owner set it:
 *   - within 7 days of the payment: refund the unused remainder of the period,
 *     prorated by days (paid for 30 days, used 5, refund the other 25);
 *   - after 7 days: no refund at all.
 * The window is counted from the moment the payment completed, and the period
 * is the subscription's own period, so a 30-day month prorates over 30 days.
 */
export const REFUND_WINDOW_DAYS = 7

const DAY_MS = 24 * 60 * 60 * 1000

export interface RefundPolicyInput {
  /** When the payment completed (falls back to when it was created). */
  paidAt: Date
  /** Amount actually paid, in EGP. */
  amountEgp: number
  /** Period the payment bought. Defaults to 30 days from the payment date. */
  periodStart?: Date | null
  periodEnd?: Date | null
  /** Already refunded against this payment, in EGP. */
  alreadyRefundedEgp?: number
  now?: Date
}

export interface RefundPolicyResult {
  /** Whether any refund is allowed at all. */
  eligible: boolean
  /** Most that may be refunded now, in EGP (0 when not eligible). */
  maxRefundEgp: number
  /** Days since the payment completed. */
  daysSincePayment: number
  /** Days of the paid period that are still unused. */
  daysLeft: number
  /** Length of the paid period in days. */
  periodDays: number
  reason: 'ok' | 'window_closed' | 'nothing_left' | 'period_elapsed'
}

export function computeRefundPolicy(input: RefundPolicyInput): RefundPolicyResult {
  const now = input.now ?? new Date()
  const already = Math.max(0, Math.round(input.alreadyRefundedEgp ?? 0))
  const paid = Math.max(0, Math.round(input.amountEgp))
  const daysSincePayment = Math.max(0, Math.floor((now.getTime() - input.paidAt.getTime()) / DAY_MS))

  const periodStart = input.periodStart ?? input.paidAt
  const periodEnd = input.periodEnd ?? new Date(periodStart.getTime() + 30 * DAY_MS)
  const periodDays = Math.max(1, Math.round((periodEnd.getTime() - periodStart.getTime()) / DAY_MS))

  const elapsed = Math.max(0, Math.ceil((now.getTime() - input.paidAt.getTime()) / DAY_MS))
  const daysLeft = Math.max(0, Math.min(periodDays, periodDays - elapsed))

  if (daysSincePayment > REFUND_WINDOW_DAYS) {
    return { eligible: false, maxRefundEgp: 0, daysSincePayment, daysLeft, periodDays, reason: 'window_closed' }
  }
  if (daysLeft <= 0) {
    return { eligible: false, maxRefundEgp: 0, daysSincePayment, daysLeft, periodDays, reason: 'period_elapsed' }
  }

  const prorated = Math.round((paid * daysLeft) / periodDays)
  const maxRefundEgp = Math.max(0, Math.min(prorated, paid - already))
  if (maxRefundEgp <= 0) {
    return { eligible: false, maxRefundEgp: 0, daysSincePayment, daysLeft, periodDays, reason: 'nothing_left' }
  }
  return { eligible: true, maxRefundEgp, daysSincePayment, daysLeft, periodDays, reason: 'ok' }
}
