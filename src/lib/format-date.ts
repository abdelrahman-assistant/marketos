const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩'

function toArDigits(value: string | number): string {
  return String(value).replace(/[0-9]/g, (d) => AR_DIGITS[Number(d)])
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`
}

/**
 * Deterministic Arabic date formatter (UTC-based, no Intl).
 *
 * `toLocaleDateString('ar-EG')` must NOT be used in render output:
 * Node (SSR) and browsers ship different ICU data and run in different
 * timezones (server UTC vs device timezone), so the strings differ and
 * React throws a hydration mismatch ("A tree hydrated but some attributes
 * of the server rendered HTML didn't match...").
 *
 * This helper uses only UTC getters + manual Arabic-Indic digits, so it
 * renders byte-identical output on server and client.
 */
export function formatDateArUTC(iso: string | Date | null | undefined): string {
  if (!iso) return '—'
  const d = iso instanceof Date ? iso : new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return toArDigits(`${pad2(d.getUTCDate())}/${pad2(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`)
}

/** Arabic-Indic digits to Latin digits (for English text that embeds an Arabic-formatted date). */
export function latinDigits(value: string): string {
  return value.replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)))
}

/** UTC date in the active UI language (Arabic digits for ar, Latin for en). */
export function formatDateUTC(iso: string | Date | null | undefined, lang: 'ar' | 'en'): string {
  const v = formatDateArUTC(iso)
  return lang === 'en' ? latinDigits(v) : v
}
