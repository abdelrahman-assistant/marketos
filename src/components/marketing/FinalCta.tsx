'use client'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { FadeUp, FadeIn } from './Animate'
import { useI18n } from '@/components/I18nProvider'

export function FinalCta() {
  const { t } = useI18n()
  return (
    <section className="mx-auto max-w-5xl px-4 pb-20 sm:px-6 sm:pb-28">
      <div className="relative overflow-hidden rounded-[var(--radius-xl)] bg-[var(--ph-navy-deep)] p-10 text-center shadow-[var(--shadow-lg)] sm:p-16">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 left-1/2 h-[22rem] w-[36rem] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse,rgba(41,151,255,0.18),transparent_65%)] blur-xl"
        />
        <div
          aria-hidden
          className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[rgba(41,151,255,0.5)] to-transparent"
        />
        <div className="relative">
          <FadeUp>
            <h2 className="mx-auto max-w-2xl text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {t('cta.title')}
            </h2>
          </FadeUp>
          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-white/65">
            {t('cta.subtitle')}
          </p>
          <FadeIn delay={150}>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/register"
                className="inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius-full)] bg-[var(--ph-gold)] px-8 py-3.5 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(0,102,204,0.35)] transition-all duration-200 hover:bg-[var(--ph-gold-light)] hover:shadow-[0_12px_32px_rgba(0,102,204,0.45)] active:translate-y-px sm:w-auto"
              >
                {t('nav.startFree')}
                <ArrowRight className="h-4 w-4 rtl:-scale-x-100" />
              </Link>
              <Link
                href="/login"
                className="inline-flex w-full items-center justify-center rounded-[var(--radius-full)] border border-white/25 px-8 py-3.5 text-sm font-medium text-white/85 transition-all duration-200 hover:border-white/50 hover:bg-white/8 hover:text-white active:translate-y-px sm:w-auto"
              >
                {t('nav.login')}
              </Link>
            </div>
          </FadeIn>
          <p className="mt-4 text-xs text-white/45">{t('cta.microcopy')}</p>
        </div>
      </div>
    </section>
  )
}
