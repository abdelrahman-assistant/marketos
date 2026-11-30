'use client'

import { useI18n } from '@/components/I18nProvider'

/** Translated text for server components (re-renders when the language changes). */
export function Tx({ s, vars }: { s: string; vars?: Record<string, string | number> }) {
  const { t } = useI18n()
  return <>{t(s, vars)}</>
}
