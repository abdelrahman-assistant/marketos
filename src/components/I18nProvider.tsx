'use client'

import { createContext, useCallback, useContext, useEffect, useRef, useSyncExternalStore, type ReactNode } from 'react'
import { dictionaries, type Lang, type TranslationKey } from '@/lib/i18n/dictionary'
import { lookupPhrase } from '@/lib/i18n/phrases'
import { setUserLanguage } from '@/lib/actions/prefs'
import { arToEn } from '@/lib/i18n/arabic-source'

const STORAGE_KEY = 'marketos-lang'

// Client-side language cache. Null until the first client read, which takes
// the language the inline head script already synced from localStorage. The
// server never reads this: SSR renders with the per-request initialLang (the
// lang cookie) via getServerSnapshot, so server components and client
// components render the same language and hydration matches.
let currentLang: Lang | null = null
const listeners = new Set<() => void>()

function readStoredLang(): Lang {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'ar'
  } catch {
    return 'ar'
  }
}

function subscribe(callback: () => void) {
  listeners.add(callback)
  return () => listeners.delete(callback)
}

function getSnapshot(): Lang {
  if (currentLang === null) currentLang = readStoredLang()
  return currentLang
}

function applyDocumentLang(lang: Lang) {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
    // Mirror to a cookie so server actions / server components can read the
    // active language and localize their own messages.
    document.cookie = `${STORAGE_KEY}=${lang}; path=/; max-age=31536000; samesite=lax`
  }
}

function setExternalLang(lang: Lang) {
  currentLang = lang
  applyDocumentLang(lang)
  try {
    window.localStorage.setItem(STORAGE_KEY, lang)
  } catch {
    // storage unavailable — keep in-memory only
  }
  listeners.forEach((listener) => listener())
}

interface I18nContextValue {
  lang: Lang
  dir: 'ltr' | 'rtl'
  t: (input: string, vars?: Record<string, string | number>) => string
  setLang: (lang: Lang) => void
}

const I18nContext = createContext<I18nContextValue | null>(null)

export function I18nProvider({ initialLang = 'ar', children }: { initialLang?: Lang; children: ReactNode }) {
  // SSR and the hydration render must use the language the server rendered
  // (the lang cookie), not the persisted client default.
  // The provider mounts once at the root, so the initial value is stable.
  const initialRef = useRef(initialLang)
  const getServerSnapshot = useCallback((): Lang => initialRef.current, [])
  const lang = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  useEffect(() => {
    let stored: string | null = null
    try {
      stored = window.localStorage.getItem(STORAGE_KEY)
    } catch {
      stored = null
    }
    const initial = stored === 'en' ? 'en' : 'ar'
    if (initial !== initialRef.current || currentLang !== initial) setExternalLang(initial)
    else applyDocumentLang(initial)
    // Tell the server once per tab which language this user uses (emails, push).
    try {
      if (!window.sessionStorage.getItem('marketos-lang-synced:' + initial)) {
        void setUserLanguage(initial).then((ok) => {
          if (ok) window.sessionStorage.setItem('marketos-lang-synced:' + initial, '1')
        })
      }
    } catch {
      // ignore
    }
  }, [])

  const setLang = useCallback((next: Lang) => {
    setExternalLang(next)
    void setUserLanguage(next)
  }, [])

  const t = useCallback(
    (input: string, vars?: Record<string, string | number>) => {
      // 1) Named dictionary keys (landing/auth pages) take precedence.
      let out: string = dictionaries[lang][input as TranslationKey] ?? input
      if (out === input && lang === 'en' && /[\u0600-\u06FF]/.test(input)) {
        // 3) Arabic-source strings shown in English mode.
        out = arToEn[input] ?? input
      }
      if (out === input && lang === 'ar') {
        // 2) English-source phrase map for the dashboard/admin.
        out = lookupPhrase(input) ?? input
      }
      if (vars) {
        for (const [name, value] of Object.entries(vars)) {
          out = out.replaceAll(`{${name}}`, String(value))
        }
      }
      return out
    },
    [lang],
  )

  return (
    <I18nContext.Provider value={{ lang, dir: lang === 'ar' ? 'rtl' : 'ltr', t, setLang }}>
      {children}
    </I18nContext.Provider>
  )
}

export function getLang(): Lang {
  return currentLang ?? (typeof window !== 'undefined' ? readStoredLang() : 'ar')
}

export function useI18n() {
  const ctx = useContext(I18nContext)
  if (ctx) return ctx
  // Boundaries like app/error.tsx render without the root layout (and its
  // provider) when the layout itself failed. Fall back to a non-reactive
  // translator so the boundary still renders instead of crashing.
  const lang = getLang()
  return {
    lang,
    dir: (lang === 'ar' ? 'rtl' : 'ltr') as 'rtl' | 'ltr',
    t: (input: string, vars?: Record<string, string | number>) => {
      let out = tStatic(input)
      if (vars) {
        for (const [name, value] of Object.entries(vars)) {
          out = out.replaceAll(`{${name}}`, String(value))
        }
      }
      return out
    },
    setLang: () => {},
  }
}

/**
 * Non-hook translation for module-scope callbacks (e.g. dynamic() loading
 * placeholders) where hooks are not allowed. Reads the current language
 * directly; not reactive — fine for transient loading UI.
 */
export function tStatic(input: string): string {
  const langNow = getLang()
  if (langNow !== 'ar') return /[\u0600-\u06FF]/.test(input) ? arToEn[input] ?? input : input
  const keyed = dictionaries.ar[input as TranslationKey]
  return keyed ?? lookupPhrase(input) ?? input
}
