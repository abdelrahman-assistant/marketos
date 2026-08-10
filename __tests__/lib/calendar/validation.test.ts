import { describe, it, expect } from 'vitest'
import { isPastDate, validateRescheduleDate, assertNotPast } from '@/lib/calendar/validation'

function atMidnight(d: Date) {
  const copy = new Date(d)
  copy.setHours(0, 0, 0, 0)
  return copy
}

describe('Past-Date Validation', () => {
  const today = atMidnight(new Date())

  it('allows today as a valid destination', () => {
    expect(validateRescheduleDate(today.toISOString())).toBe(true)
  })

  it('allows future dates', () => {
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)
    expect(validateRescheduleDate(tomorrow.toISOString())).toBe(true)
  })

  it('rejects past dates', () => {
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)
    expect(validateRescheduleDate(yesterday.toISOString())).toBe(false)
  })

  it('isPastDate returns true for dates before today', () => {
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)
    expect(isPastDate(yesterday.toISOString())).toBe(true)
  })

  it('isPastDate returns false for today and future', () => {
    expect(isPastDate(today.toISOString())).toBe(false)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)
    expect(isPastDate(tomorrow.toISOString())).toBe(false)
  })

  it('isPastDate handles invalid dates defensively', () => {
    expect(isPastDate('not-a-date')).toBe(true)
  })

  it('assertNotPast throws for past dates and passes otherwise', () => {
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)
    expect(() => assertNotPast(yesterday.toISOString(), 'planned date')).toThrow(/past planned date/)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)
    expect(() => assertNotPast(tomorrow.toISOString(), 'due date')).not.toThrow()
  })
})
