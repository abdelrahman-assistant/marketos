'use client'

import { Languages } from 'lucide-react'
import { useI18n } from '@/components/I18nProvider'
import type { Lang } from '@/lib/i18n/dictionary'

export function LanguageToggle({ dark = false }: { dark?: boolean }) {
  const { lang, setLang, t } = useI18n()
  const next: Lang = lang === 'en' ? 'ar' : 'en'

  return (
    <button
      type="button"
      onClick={() => setLang(next)}
      aria-label={t('lang.switch')}
      title={next === 'ar' ? 'العربية' : 'English'}
      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--radius-full)] px-2.5 py-1.5 text-xs font-semibold transition-colors ${
        dark
          ? 'text-white/70 hover:bg-white/8 hover:text-white'
          : 'border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
      }`}
    >
      <Languages className="h-4 w-4" />
      {lang === 'en' ? 'عربي' : 'EN'}
    </button>
  )
}
