import Holidays from 'date-holidays'
import type { CalendarEvent, CalendarEventType } from './types'
import { getHolidayData, getHolidays } from './holidays'

type Lang = 'ar' | 'en'

const AR_NAMES: Record<string, string> = {
  'Armed Forces Day': 'عيد القوات المسلحة',
  'Bahrain National Day': 'اليوم الوطني البحريني',
  'Commemoration Day': 'يوم الشهيد',
  'Coptic Christmas': 'عيد الميلاد المجيد',
  'Day of Arafah': 'يوم عرفة',
  'Eid al-Adha': 'عيد الأضحى',
  'Eid al-Fitr': 'عيد الفطر',
  'Founding Day': 'يوم التأسيس',
  'Islamic New Year': 'رأس السنة الهجرية',
  'Kuwait Liberation Day': 'يوم التحرير الكويتي',
  'Kuwait National Day': 'اليوم الوطني الكويتي',
  'Labour Day': 'عيد العمال',
  'National Day': 'اليوم الوطني',
  'National Sports Day': 'اليوم الرياضي الوطني',
  "New Year's Day": 'رأس السنة الميلادية',
  'Oman National Day': 'اليوم الوطني العماني',
  "Prophet's Birthday (Mawlid al-Nabi)": 'المولد النبوي الشريف',
  'Qatar National Day': 'اليوم الوطني القطري',
  'Renaissance Day': 'يوم النهضة',
  'Revolution Day': 'عيد ثورة 30 يونيو',
  'Revolution Day 1952': 'عيد ثورة 23 يوليو',
  'Saudi National Day': 'اليوم الوطني السعودي',
  'Sinai Liberation Day': 'عيد تحرير سيناء',
  'Victory Day': 'عيد النصر',
}

/** "Eid al-Fitr (day 2)" -> "عيد الفطر (اليوم 2)". Falls back to the English name. */
function arabicName(name: string): string {
  const m = name.match(/^(.*) \(day (\d)\)$/)
  const base = m ? m[1] : name
  const ar = AR_NAMES[base]
  if (!ar) return name
  return m ? `${ar} (اليوم ${m[2]})` : ar
}

const cache = new Map<string, CalendarEvent[]>()

function slug(s: string) {
  return s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-')
}

/** Public holidays from the date-holidays library, named in the user's language. Never throws. */
export function getLibraryHolidays(countryCode: string, year: number, lang: Lang): CalendarEvent[] {
  const key = `${countryCode}|${year}|${lang}`
  const hit = cache.get(key)
  if (hit) return hit
  let out: CalendarEvent[] = []
  try {
    const hd = new Holidays(countryCode.toUpperCase(), { languages: [lang] })
    const seen = new Set<string>()
    out = hd
      .getHolidays(year)
      .filter((h) => h.type === 'public')
      .flatMap((h) => {
        const date = h.date.slice(0, 10)
        const id = `lib-${countryCode.toLowerCase()}-${date}-${slug(h.name)}`
        if (seen.has(id)) return []
        seen.add(id)
        return [{
          id,
          type: 'holiday' as CalendarEventType,
          title: h.name,
          startDate: date,
          endDate: null,
          allDay: true,
          color: '#f59e0b',
          sourceId: null,
          sourceTable: null,
          assignee: null,
          description: null,
        }]
      })
  } catch (err) {
    console.error('[holidays] library failed for', countryCode, year, err)
  }
  cache.set(key, out)
  return out
}

/**
 * Holidays for any country and year. Curated data (Egypt and the Gulf, 2026-27)
 * wins where it exists; everything else comes from the library, no AI involved.
 */
export function getHolidaysResolved(countryCode: string, year: number, lang: Lang): CalendarEvent[] {
  if (getHolidayData(countryCode, year).length) {
    const rows = getHolidays(countryCode, year)
    return lang === 'ar' ? rows.map((h) => ({ ...h, title: arabicName(h.title) })) : rows
  }
  return getLibraryHolidays(countryCode, year, lang)
}
