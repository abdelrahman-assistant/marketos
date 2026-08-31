import { toLString, toLStringArray, pickLString, pickLStringArray, LANGS, type Lang, type LString } from '@/lib/portfolio'

export { toLString, toLStringArray, pickLString, pickLStringArray, LANGS }
export type { Lang, LString }

export const DEFAULT_LANG: Lang = 'ar'

export function emptyLString(): LString {
  return { ar: '', en: '' }
}
