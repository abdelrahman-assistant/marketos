/** Timezone helpers for scheduling. The editor shows wall-clock times in the zone the member picks. */
export const COMMON_ZONES: Array<[string, string]> = [
  ['Africa/Cairo', 'القاهرة'],
  ['Asia/Riyadh', 'الرياض'],
  ['Asia/Dubai', 'دبي'],
  ['Asia/Kuwait', 'الكويت'],
  ['Asia/Amman', 'عمّان'],
  ['Asia/Beirut', 'بيروت'],
  ['Asia/Baghdad', 'بغداد'],
  ['Africa/Casablanca', 'الدار البيضاء'],
  ['Europe/Istanbul', 'إستنبول'],
  ['Europe/London', 'لندن'],
  ['Europe/Paris', 'باريس'],
  ['America/New_York', 'نيويورك'],
  ['America/Los_Angeles', 'لوس أنجلوس'],
  ['UTC', 'UTC'],
]

export function browserZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Cairo'
  } catch {
    return 'Africa/Cairo'
  }
}

function offsetMinutes(tz: string, at: Date): number {
  try {
    const dtf = new Intl.DateTimeFormat('en-US', {
      timeZone: tz, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
    })
    const p: Record<string, string> = {}
    for (const x of dtf.formatToParts(at)) p[x.type] = x.value
    const asUtc = Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), Number(p.hour) % 24, Number(p.minute), Number(p.second))
    return (asUtc - at.getTime()) / 60000
  } catch {
    return 0
  }
}

/** Wall clock in a zone -> UTC ISO. Null when the date is not usable. */
export function zonedToIso(dateStr: string, timeStr: string, tz: string): string | null {
  const [y, m, d] = String(dateStr).split('-').map(Number)
  const [hh, mm] = String(timeStr || '09:00').split(':').map(Number)
  if (!y || !m || !d) return null
  const wall = Date.UTC(y, m - 1, d, Number.isFinite(hh) ? hh : 9, Number.isFinite(mm) ? mm : 0)
  let guess = wall
  for (let i = 0; i < 3; i++) {
    const next = wall - offsetMinutes(tz, new Date(guess)) * 60000
    if (next === guess) break
    guess = next
  }
  const out = new Date(guess)
  return Number.isNaN(out.getTime()) ? null : out.toISOString()
}

/** Split a UTC instant into the date and time inputs for a zone. */
export function partsInZone(iso: string, tz: string): { date: string; time: string } {
  const at = new Date(iso)
  if (Number.isNaN(at.getTime())) return { date: '', time: '' }
  try {
    const dtf = new Intl.DateTimeFormat('en-CA', { timeZone: tz, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
    const p: Record<string, string> = {}
    for (const x of dtf.formatToParts(at)) p[x.type] = x.value
    return { date: `${p.year}-${p.month}-${p.day}`, time: `${String(Number(p.hour) % 24).padStart(2, '0')}:${p.minute}` }
  } catch {
    return { date: iso.slice(0, 10), time: iso.slice(11, 16) }
  }
}

/** Readable "Fri 5 Dec, 9:00 AM" in the chosen zone. */
export function formatInZone(iso: string, tz: string, lang: string): string {
  const at = new Date(iso)
  if (Number.isNaN(at.getTime())) return ''
  try {
    return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', {
      timeZone: tz, weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
    }).format(at)
  } catch {
    return at.toISOString().slice(0, 16).replace('T', ' ')
  }
}

/** The zone name to show next to a time, e.g. "Africa/Cairo" -> "Cairo". */
export function zoneShort(tz: string): string {
  return tz.split('/').pop()?.replace(/_/g, ' ') ?? tz
}
