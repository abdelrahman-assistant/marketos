import { describe, it, expect } from 'vitest'
import {
  HOLIDAY_COUNTRIES,
  getHolidayData,
  getHolidayCountry,
  getHolidays,
} from '@/lib/calendar/holidays'

describe('Holiday System', () => {
  it('supports all configured Gulf countries', () => {
    for (const code of ['EG', 'SA', 'AE', 'QA', 'KW', 'BH', 'OM']) {
      expect(HOLIDAY_COUNTRIES.some((c) => c.code === code)).toBe(true)
    }
  })

  it('every country has a name and flag', () => {
    for (const c of HOLIDAY_COUNTRIES) {
      expect(c.name.length).toBeGreaterThan(0)
      expect(c.flag.length).toBeGreaterThan(0)
    }
  })

  it('returns holidays for Egypt 2026', () => {
    const holidays = getHolidays('EG', 2026)
    expect(holidays.length).toBeGreaterThan(0)
    expect(holidays.every((h) => h.type === 'holiday')).toBe(true)
  })

  it('returns holidays for Egypt 2027', () => {
    expect(getHolidays('EG', 2027).length).toBeGreaterThan(0)
  })

  it('supports all countries for both 2026 and 2027', () => {
    for (const c of HOLIDAY_COUNTRIES) {
      expect(getHolidayData(c.code, 2026).length).toBeGreaterThan(0)
      expect(getHolidayData(c.code, 2027).length).toBeGreaterThan(0)
    }
  })

  it('returns empty array for unsupported country', () => {
    expect(getHolidays('XX', 2026)).toEqual([])
    expect(getHolidayData('XX', 2026)).toEqual([])
  })

  it('holiday events have the correct structure', () => {
    const holidays = getHolidays('EG', 2026)
    const first = holidays[0]
    expect(first.id).toBeDefined()
    expect(first.title).toBeDefined()
    expect(first.startDate).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(first.type).toBe('holiday')
    expect(first.assignee).toBeNull()
    expect(first.sourceTable).toBeNull()
    expect(first.allDay).toBe(true)
  })

  it('holiday ids are unique within a year', () => {
    const ids = getHolidays('SA', 2026).map((h) => h.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('getHolidayCountry resolves known and unknown codes', () => {
    expect(getHolidayCountry('EG')?.flag).toBe('🇪🇬')
    expect(getHolidayCountry('XX')).toBeUndefined()
  })
})
