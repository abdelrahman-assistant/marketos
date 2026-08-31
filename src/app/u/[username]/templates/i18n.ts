export type Lang = 'ar' | 'en'
export type Theme = 'light' | 'dark'

export interface LStringLike {
  ar?: string
  en?: string
}

export function pick(lang: Lang, value?: LStringLike | string | null): string {
  if (value && typeof value === 'object') {
    const en = String(value.en ?? '')
    const ar = String(value.ar ?? '')
    if (lang === 'en' && en) return en
    return ar || en
  }
  return String(value ?? '')
}

export function pickArr(lang: Lang, value?: { ar?: string[]; en?: string[] } | string[] | null): string[] {
  if (!value) return []
  if (Array.isArray(value)) return value.map(String)
  const en = (value.en ?? []).map(String).filter(Boolean)
  const ar = (value.ar ?? []).map(String).filter(Boolean)
  if (lang === 'en' && en.length) return en
  return ar.length ? ar : en
}
