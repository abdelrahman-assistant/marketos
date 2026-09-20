'use client'

import Link from 'next/link'
import { ArrowRight, Play } from 'lucide-react'
import { Reveal } from './Reveal'
import { FadeUp } from './Animate'
import { useI18n } from '@/components/I18nProvider'

export function Hero() {
  const { t } = useI18n()

  return (
    <section
      className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-[var(--color-page)]"
      style={{
        backgroundImage: "url('/hero.jpeg')",
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      }}
    >
      <div
        aria-hidden
        className="absolute inset-0 bg-[linear-gradient(to_right,var(--color-primary)_0.06_1px,transparent_1px),linear-gradient(to_bottom,var(--color-primary)_0.06_1px,transparent_1px)] opacity-[0.05] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,black,transparent)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 right-[-10%] h-[34rem] w-[34rem] rounded-full bg-[radial-gradient(circle,var(--color-primary)_0.14,transparent_65%)] opacity-60 blur-2xl"
      />
      {/* Dark overlay */}
      <div aria-hidden className="absolute inset-0 bg-black/85" />
      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 py-16 text-center sm:px-6 sm:py-20">
        <div className="flex flex-col items-center [text-shadow:0_2px_12px_rgb(0_0_0_/_0.6)]">
          <FadeUp y={-10} delay={0}>
            <div className="inline-flex items-center gap-2 rounded-[var(--radius-full)] border border-[var(--color-primary)]/25 bg-[var(--color-primary-light)] px-3.5 py-1.5 text-xs font-medium tracking-wide text-[var(--color-primary)]">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--color-primary)] opacity-60" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[var(--color-primary)]" />
              </span>
              {t('hero.badge')}
            </div>
          </FadeUp>

          <FadeUp y={20} delay={100}>
            <h1 className="mt-6 font-display text-4xl font-semibold leading-[1.08] tracking-tight text-[var(--color-text-primary)] sm:text-5xl lg:text-6xl xl:text-[4.25rem]">
              {t('hero.title1')}
              <br />
              <span className="text-[var(--color-primary)]">{t('hero.title2')}</span>
            </h1>
          </FadeUp>

          <Reveal delay={120}>
            <div aria-hidden className="mt-5 h-1 w-12 rounded-full bg-[var(--color-primary)]" />
          </Reveal>

          <FadeUp delay={200}>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[var(--color-text-secondary)] sm:text-lg">
              {t('hero.subheadline')}
            </p>
          </FadeUp>

          <FadeUp delay={300}>
            <div className="mt-8 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
              <Link
                href="/register"
                className="inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius-full)] bg-[var(--color-primary)] px-8 py-3.5 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(0,102,204,0.25)] transition-all duration-200 hover:bg-[var(--color-primary-hover)] hover:shadow-[0_12px_32px_rgba(0,102,204,0.35)] active:translate-y-px sm:w-auto"
              >
                {t('nav.startFree')}
                <ArrowRight className="h-4 w-4 rtl:-scale-x-100" />
              </Link>
              <a
                href="#showcase"
                className="inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius-full)] border border-[var(--color-border)] bg-[var(--color-surface)] px-8 py-3.5 text-sm font-medium text-[var(--color-text-primary)] transition-all duration-200 hover:border-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] active:translate-y-px sm:w-auto"
              >
                <Play className="h-4 w-4 rtl:-scale-x-100" />
                {t('hero.watchDemo')}
              </a>
            </div>
          </FadeUp>
        </div>
      </div>
    </section>
  )
}

export function TrustBar() {
  const { t } = useI18n()
  const items = [
    t('trust.freelancers'),
    t('trust.marketingTeams'),
    t('trust.agencies'),
    t('trust.socialSpecialists'),
  ]

  return (
    <section className="border-b border-[var(--color-border)] bg-[var(--color-surface)]">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-4 px-4 py-6 sm:flex-row sm:justify-center sm:gap-8 sm:px-6">
        <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
          {t('trust.builtFor')}
        </span>
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 sm:gap-x-8">
          {items.map((item, i) => (
            <span key={item} className="flex items-center gap-6 sm:gap-8">
              {i > 0 && <span aria-hidden className="hidden h-3.5 w-px bg-[var(--color-border)] sm:block" />}
              <span className="text-sm font-medium text-[var(--color-text-secondary)]">{item}</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}
