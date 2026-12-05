import { getLang } from '@/components/I18nProvider'

const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']
const EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const AR_DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
const EN_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export interface FmtDateOpts {
  weekday?: 'short' | 'long'
  month?: 'short' | 'long' | 'numeric' | '2-digit'
  day?: 'numeric' | '2-digit'
  year?: 'numeric'
  time?: boolean
  timeZone?: string
}

// Dates are read in the platform's own zone, not the runtime's. The server runs in
// UTC and the browser in the visitor's zone, so reading local fields made a date
// near midnight render as two different days and React reported a hydration
// mismatch (#418).
const APP_TIMEZONE = 'Africa/Cairo'
const WEEKDAY_INDEX: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }
const tzFormatterCache = new Map<string, Intl.DateTimeFormat>()

function tzFormatter(timeZone: string): Intl.DateTimeFormat {
  let f = tzFormatterCache.get(timeZone)
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      weekday: 'short',
    })
    tzFormatterCache.set(timeZone, f)
  }
  return f
}

interface TzParts {
  year: number
  month: number
  day: number
  weekday: number
  hours: number
  minutes: number
}

function tzParts(d: Date, timeZone: string): TzParts {
  const parts = tzFormatter(timeZone).formatToParts(d)
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  return {
    year: Number(get('year')),
    month: Number(get('month')) - 1,
    day: Number(get('day')),
    weekday: WEEKDAY_INDEX[get('weekday')] ?? 0,
    hours: Number(get('hour')) % 24,
    minutes: Number(get('minute')),
  }
}

/**
 * Deterministic localized date formatter (no Intl, so server and client match).
 * Uses the app language (Arabic = Egyptian-style Arabic month names, Latin digits like
 * the rest of the Arabic UI: counts, sizes, relative times and KPIs all use Latin digits).
 */
export function fmtDate(input: string | number | Date | null | undefined, opts: FmtDateOpts = {}, langOverride?: 'ar' | 'en'): string {
  if (input === null || input === undefined || input === '') return ''
  const d = input instanceof Date ? input : new Date(input)
  if (Number.isNaN(d.getTime())) return ''
  const ar = (langOverride ?? getLang()) === 'ar'
  const tz = tzParts(d, opts.timeZone ?? APP_TIMEZONE)
  // Digits stay Latin in Arabic too, so a date never mixes ٣ with 10 KB in one card.
  const dig = (v: string | number) => String(v)
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`)
  const wd = opts.weekday ? (ar ? AR_DAYS : EN_DAYS)[tz.weekday] : ''
  const wdOut = opts.weekday === 'short' && !ar ? wd.slice(0, 3) : wd
  const mFull = (ar ? AR_MONTHS : EN_MONTHS)[tz.month]
  const m = !opts.month ? '' : opts.month === 'long' ? mFull : opts.month === 'short' ? (ar ? mFull : mFull.slice(0, 3)) : opts.month === '2-digit' ? dig(pad(tz.month + 1)) : dig(tz.month + 1)
  const day = opts.day ? dig(opts.day === '2-digit' ? pad(tz.day) : tz.day) : ''
  const year = opts.year ? dig(tz.year) : ''
  let time = ''
  if (opts.time) {
    const h = tz.hours
    const h12 = h % 12 === 0 ? 12 : h % 12
    time = `${dig(h12)}:${dig(pad(tz.minutes))} ${ar ? (h < 12 ? 'ص' : 'م') : h < 12 ? 'AM' : 'PM'}`
  }
  const sep = ar ? '،' : ','
  const dm = ar ? [day, m].filter(Boolean).join(' ') : [m, day].filter(Boolean).join(' ')
  const dateCore = year ? (ar ? [dm, year].filter(Boolean).join(' ') : [dm, year].filter(Boolean).join(day ? ', ' : ' ')) : dm
  return [wdOut, dateCore, time].filter(Boolean).join(`${sep} `)
}
