import type { CalendarEvent, CalendarEventType } from './types'
import EG2026 from './data/holidays/EG/2026.json'
import EG2027 from './data/holidays/EG/2027.json'
import SA2026 from './data/holidays/SA/2026.json'
import SA2027 from './data/holidays/SA/2027.json'
import AE2026 from './data/holidays/AE/2026.json'
import AE2027 from './data/holidays/AE/2027.json'
import QA2026 from './data/holidays/QA/2026.json'
import QA2027 from './data/holidays/QA/2027.json'
import KW2026 from './data/holidays/KW/2026.json'
import KW2027 from './data/holidays/KW/2027.json'
import BH2026 from './data/holidays/BH/2026.json'
import BH2027 from './data/holidays/BH/2027.json'
import OM2026 from './data/holidays/OM/2026.json'
import OM2027 from './data/holidays/OM/2027.json'

export interface HolidayCountry {
  code: string
  name: string
  flag: string
}

export const HOLIDAY_COUNTRIES: HolidayCountry[] = [
  { code: 'EG', name: 'Egypt', flag: '🇪🇬' },
  { code: 'SA', name: 'Saudi Arabia', flag: '🇸🇦' },
  { code: 'AE', name: 'United Arab Emirates', flag: '🇦🇪' },
  { code: 'QA', name: 'Qatar', flag: '🇶🇦' },
  { code: 'KW', name: 'Kuwait', flag: '🇰🇼' },
  { code: 'BH', name: 'Bahrain', flag: '🇧🇭' },
  { code: 'OM', name: 'Oman', flag: '🇴🇲' },
]

function flagOf(code: string): string {
  return code.toUpperCase().replace(/./g, (c) => String.fromCodePoint(127397 + c.charCodeAt(0)))
}

// Countries served by the date-holidays library (server side, any year).
// Curated Gulf/Egypt data above stays authoritative where we have it, because
// it carries the multi-day Eid breaks the library does not model.
const LIB_COUNTRY_CODES: [string, string][] = [
  ['MA', 'Morocco'], ['DZ', 'Algeria'], ['TN', 'Tunisia'], ['LY', 'Libya'], ['SD', 'Sudan'],
  ['TR', 'Türkiye'], ['US', 'United States'], ['GB', 'United Kingdom'], ['CA', 'Canada'], ['AU', 'Australia'],
  ['DE', 'Germany'], ['FR', 'France'], ['ES', 'Spain'], ['IT', 'Italy'], ['NL', 'Netherlands'], ['SE', 'Sweden'],
  ['IN', 'India'], ['PK', 'Pakistan'], ['BD', 'Bangladesh'], ['ID', 'Indonesia'], ['MY', 'Malaysia'], ['SG', 'Singapore'],
  ['NG', 'Nigeria'], ['ZA', 'South Africa'], ['KE', 'Kenya'], ['BR', 'Brazil'], ['MX', 'Mexico'], ['JP', 'Japan'], ['KR', 'South Korea'],
]

export const LIB_HOLIDAY_COUNTRIES: HolidayCountry[] = LIB_COUNTRY_CODES.map(([code, name]) => ({ code, name, flag: flagOf(code) }))

export interface HolidayDatum {
  name: string
  date: string
  description?: string
}

// Static registry (no dynamic imports) — datasets are checked into the repo
// under src/lib/calendar/data/holidays/{COUNTRY}/{YEAR}.json.
const data: Record<string, Partial<Record<number, HolidayDatum[]>>> = {
  EG: { 2026: EG2026, 2027: EG2027 },
  SA: { 2026: SA2026, 2027: SA2027 },
  AE: { 2026: AE2026, 2027: AE2027 },
  QA: { 2026: QA2026, 2027: QA2027 },
  KW: { 2026: KW2026, 2027: KW2027 },
  BH: { 2026: BH2026, 2027: BH2027 },
  OM: { 2026: OM2026, 2027: OM2027 },
}

export function getHolidayCountries(): HolidayCountry[] {
  return [...HOLIDAY_COUNTRIES, ...LIB_HOLIDAY_COUNTRIES]
}

export function getHolidayCountry(code: string): HolidayCountry | undefined {
  return getHolidayCountries().find((c) => c.code === code)
}

/** Curated holiday rows for a country/year. Empty when unsupported. */
export function getHolidayData(countryCode: string, year: number): HolidayDatum[] {
  return data[countryCode]?.[year] ?? []
}

/** Normalized holiday events for a country/year (global, not workspace-scoped). */
export function getHolidays(countryCode: string, year: number): CalendarEvent[] {
  const rows = getHolidayData(countryCode, year)
  const cc = countryCode.toLowerCase()
  return rows.map((h) => ({
    id: `${cc}-${h.date}-${h.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    type: 'holiday' as CalendarEventType,
    title: h.name,
    startDate: h.date,
    endDate: null,
    allDay: true,
    color: '#f59e0b',
    sourceId: null,
    sourceTable: null,
    assignee: null,
    description: h.description ?? null,
  }))
}
