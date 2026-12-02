import { describe, it, expect } from 'vitest'
import { getHolidaysResolved, getLibraryHolidays } from '@/lib/calendar/holidays-server'
import { getHolidayCountries } from '@/lib/calendar/holidays'

describe('holidays (library + curated)', () => {
  it('uses curated Egypt data in Arabic names for 2026', () => {
    const rows = getHolidaysResolved('EG', 2026, 'ar')
    expect(rows.find((h) => h.startDate === '2026-03-21')?.title).toBe('عيد الفطر (اليوم 2)')
    expect(rows.find((h) => h.startDate === '2026-04-25')?.title).toBe('عيد تحرير سيناء')
  })

  it('keeps English names for English users', () => {
    expect(getHolidaysResolved('SA', 2026, 'en').some((h) => h.title === 'Saudi National Day')).toBe(true)
  })

  it('falls back to the library for countries without curated data', () => {
    const us = getHolidaysResolved('US', 2026, 'en')
    expect(us.some((h) => h.startDate === '2026-07-04')).toBe(true)
    expect(us.every((h) => h.type === 'holiday' && h.allDay)).toBe(true)
    const ma = getHolidaysResolved('MA', 2026, 'ar')
    expect(ma.length).toBeGreaterThan(8)
  })

  it('falls back to the library for years outside the curated range', () => {
    expect(getHolidaysResolved('EG', 2030, 'en').length).toBeGreaterThan(5)
  })

  it('returns [] for an unknown country and never throws', () => {
    expect(getLibraryHolidays('XX', 2026, 'en')).toEqual([])
  })

  it('every selectable country resolves to something for 2026', () => {
    for (const c of getHolidayCountries()) {
      expect(getHolidaysResolved(c.code, 2026, 'en').length, c.code).toBeGreaterThan(0)
    }
  })
})
