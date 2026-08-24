'use client'

import { createContext, useCallback, useContext, useEffect, useSyncExternalStore, type ReactNode } from 'react'
import { dictionaries, type Lang, type TranslationKey } from '@/lib/i18n/dictionary'

const STORAGE_KEY = 'portfoliohub-lang'

let currentLang: Lang = 'en'
const listeners = new Set<() => void>()

function subscribe(callback: () => void) {
  listeners.add(callback)
  return () => listeners.delete(callback)
}

function getSnapshot(): Lang {
  return currentLang
}

function getServerSnapshot(): Lang {
  return 'en'
}

function setExternalLang(lang: Lang) {
  if (currentLang === lang) return
  currentLang = lang
  applyDocumentLang(lang)
  try {
    window.localStorage.setItem(STORAGE_KEY, lang)
  } catch {
    // storage unavailable — keep in-memory only
  }
  listeners.forEach((listener) => listener())
}

function applyDocumentLang(lang: Lang) {
  document.documentElement.lang = lang
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
}

interface I18nContextValue {
  lang: Lang
  dir: 'ltr' | 'rtl'
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string
  setLang: (lang: Lang) => void
}

const I18nContext = createContext<I18nContextValue | null>(null)

export function I18nProvider({ children }: { children: ReactNode }) {
  const lang = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  useEffect(() => {
    let stored: string | null = null
    try {
      stored = window.localStorage.getItem(STORAGE_KEY)
    } catch {
      stored = null
    }
    if (stored === 'ar' || stored === 'en') {
      setExternalLang(stored)
    }
  }, [])

  const setLang = useCallback((next: Lang) => {
    setExternalLang(next)
  }, [])

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) => {
      let str: string = dictionaries[lang][key] ?? dictionaries.en[key] ?? key
      if (vars) {
        for (const [name, value] of Object.entries(vars)) {
          str = str.replaceAll(`{${name}}`, String(value))
        }
      }
      return str
    },
    [lang],
  )

  return (
    <I18nContext.Provider value={{ lang, dir: lang === 'ar' ? 'rtl' : 'ltr', t, setLang }}>
      {children}
    </I18nContext.Provider>
  )
}

export function useI18n() {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used within I18nProvider')
  return ctx
}
