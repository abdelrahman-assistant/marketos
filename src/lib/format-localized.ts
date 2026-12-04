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
  // Digits stay Latin in Arabic too, so a date never mixes ٣ with 10 KB in one card.
  const dig = (v: string | number) => String(v)
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`)
  const wd = opts.weekday ? (ar ? AR_DAYS : EN_DAYS)[d.getDay()] : ''
  const wdOut = opts.weekday === 'short' && !ar ? wd.slice(0, 3) : wd
  const mFull = (ar ? AR_MONTHS : EN_MONTHS)[d.getMonth()]
  const m = !opts.month ? '' : opts.month === 'long' ? mFull : opts.month === 'short' ? (ar ? mFull : mFull.slice(0, 3)) : opts.month === '2-digit' ? dig(pad(d.getMonth() + 1)) : dig(d.getMonth() + 1)
  const day = opts.day ? dig(opts.day === '2-digit' ? pad(d.getDate()) : d.getDate()) : ''
  const year = opts.year ? dig(d.getFullYear()) : ''
  let time = ''
  if (opts.time) {
    const h = d.getHours()
    const h12 = h % 12 === 0 ? 12 : h % 12
    time = `${dig(h12)}:${dig(pad(d.getMinutes()))} ${ar ? (h < 12 ? 'ص' : 'م') : h < 12 ? 'AM' : 'PM'}`
  }
  const sep = ar ? '،' : ','
  const dm = ar ? [day, m].filter(Boolean).join(' ') : [m, day].filter(Boolean).join(' ')
  const dateCore = year ? (ar ? [dm, year].filter(Boolean).join(' ') : [dm, year].filter(Boolean).join(day ? ', ' : ' ')) : dm
  return [wdOut, dateCore, time].filter(Boolean).join(`${sep} `)
}
