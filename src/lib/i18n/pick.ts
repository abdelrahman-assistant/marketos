import type { Lang } from './dictionary'

/** Pick the correct message variant for the active language. */
export function pick(lang: Lang, en: string, ar: string): string {
  return lang === 'ar' ? ar : en
}
