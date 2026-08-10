/** Start of today in local time (past protection boundary — today is allowed). */
export function startOfToday(): Date {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return today
}

/** True when the given ISO date is strictly before today (local time). */
export function isPastDate(dateIso: string): boolean {
  const d = new Date(dateIso)
  if (Number.isNaN(d.getTime())) return true
  return d.getTime() < startOfToday().getTime()
}

/** Past-date protection: today and future dates are valid reschedule targets. */
export function validateRescheduleDate(dateIso: string): boolean {
  return !isPastDate(dateIso)
}

/** Throws for any date that is strictly in the past. Used by server actions. */
export function assertNotPast(dateIso: string, label = 'date'): void {
  if (isPastDate(dateIso)) {
    throw new Error(`Cannot move to a past ${label}`)
  }
}
