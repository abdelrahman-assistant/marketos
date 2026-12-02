'use client'

import Image from 'next/image'
import { Languages } from 'lucide-react'
import { useI18n } from '@/components/I18nProvider'

export function ConnectShell({ children }: { children: React.ReactNode }) {
  const { lang, setLang } = useI18n()
  return (
    <div className="relative min-h-screen overflow-hidden bg-[var(--color-page)] text-[var(--color-text-primary)]">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[28rem] bg-[radial-gradient(ellipse_60%_100%_at_50%_0%,color-mix(in_srgb,var(--color-primary)_16%,transparent),transparent)]" />
      <header className="relative mx-auto flex w-full max-w-2xl items-center justify-between px-5 pt-6">
        <div className="flex items-center gap-2.5">
          <Image src="/logo-mark.png" alt="MarketOS" width={32} height={32} className="h-8 w-8 rounded-[10px]" />
          <span className="text-[15px] font-bold tracking-tight">MarketOS</span>
        </div>
        <button
          type="button"
          onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
          className="flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 text-xs font-semibold text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-secondary)]"
        >
          <Languages className="h-4 w-4" />
          {lang === 'ar' ? 'EN' : 'عربي'}
        </button>
      </header>
      <main className="relative mx-auto w-full max-w-2xl px-5 pb-16 pt-8">{children}</main>
    </div>
  )
}
