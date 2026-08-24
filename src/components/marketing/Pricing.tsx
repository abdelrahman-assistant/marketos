'use client'

import Link from 'next/link'
import { Check, Zap, ArrowRight } from 'lucide-react'
import { Reveal } from './Reveal'
import { Stagger, StaggerItem } from './Stagger'
import { useI18n } from '@/components/I18nProvider'
import type { TranslationKey } from '@/lib/i18n/dictionary'

interface PlanCardData {
  nameKey: TranslationKey
  priceLabel: string
  priceNoteKey: TranslationKey
  limitRows: { labelKey: TranslationKey; value: string }[]
  features: TranslationKey[]
  ctaKey: TranslationKey
  highlight?: boolean
}

const FREE_PLAN: PlanCardData = {
  nameKey: 'pricing.free',
  priceLabel: 'EGP 0',
  priceNoteKey: 'pricing.freeNote',
  limitRows: [
    { labelKey: 'pricing.workspaces', value: '1' },
    { labelKey: 'pricing.postsPerMonth', value: '30' },
  ],
  features: [
    'compare.strategy',
    'compare.planning',
    'pricing.postStudio',
    'compare.calendar',
    'pricing.mediaLibrary',
    'pricing.shareLinks',
    'pricing.manualPublishing',
  ],
  ctaKey: 'nav.startFree',
}

const PRO_PLAN: PlanCardData = {
  nameKey: 'pricing.pro',
  priceLabel: '300 EGP',
  priceNoteKey: 'pricing.proNote',
  limitRows: [
    { labelKey: 'pricing.workspaces', value: '5' },
    { labelKey: 'pricing.postsPerMonth', value: 'unlimited' },
  ],
  features: [
    'compare.strategy',
    'compare.planning',
    'pricing.postStudio',
    'compare.calendar',
    'pricing.mediaLibrary',
    'pricing.shareLinks',
    'pricing.scheduledPublishing',
    'pricing.prioritySupport',
  ],
  ctaKey: 'pricing.goPro',
  highlight: true,
}

function PlanCard({ plan }: { plan: PlanCardData }) {
  const { t } = useI18n()
  return (
    <div
      className={`relative flex h-full flex-col rounded-[var(--radius-lg)] p-6 transition-shadow duration-300 sm:p-8 ${
        plan.highlight
          ? 'border-2 border-[var(--color-primary)] bg-[var(--color-surface)] shadow-[0_16px_40px_rgba(0,102,204,0.14)] sm:-translate-y-1'
          : 'border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)] hover:shadow-[var(--shadow-md)]'
      }`}
    >
      {plan.highlight && (
        <>
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-8 -top-px h-px bg-gradient-to-r from-transparent via-[var(--color-primary)] to-transparent"
          />
          <span className="absolute -top-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-primary-hover)] px-3 py-1 text-xs font-medium text-white shadow-[var(--shadow-md)]">
            <Zap className="h-3 w-3" />
            {t('pricing.mostPopular')}
          </span>
        </>
      )}
      <h3 className="text-lg font-bold capitalize text-[var(--color-text-primary)]">{t(plan.nameKey)}</h3>
      <div className="mt-3 flex items-baseline gap-1.5">
        <span className="text-4xl font-bold tracking-tight text-[var(--color-text-primary)]">{plan.priceLabel}</span>
        {plan.highlight && <span className="text-sm font-medium text-[var(--color-text-muted)]">{t('pricing.perMonth')}</span>}
      </div>
      <p className="mt-1 text-xs text-[var(--color-text-muted)]">{t(plan.priceNoteKey)}</p>

      <ul className="mt-6 flex-1 space-y-2.5">
        {plan.limitRows.map((row) => (
          <li key={row.labelKey} className="flex items-center gap-2.5 text-sm">
            <Check className="h-4 w-4 shrink-0 text-[var(--color-primary)]" />
            <span className="text-[var(--color-text-secondary)]">
              {t(row.labelKey)}:{' '}
              <span className="font-medium text-[var(--color-text-primary)]">
                {row.value === 'unlimited' ? t('pricing.unlimited') : row.value}
              </span>
            </span>
          </li>
        ))}
        <li className="border-t border-[var(--color-border)] pt-2.5" />
        {plan.features.map((feature) => (
          <li key={feature} className="flex items-center gap-2.5 text-sm">
            <Check className="h-4 w-4 shrink-0 text-[var(--color-success)]" />
            <span className="text-[var(--color-text-secondary)]">{t(feature)}</span>
          </li>
        ))}
      </ul>

      <Link
        href="/register"
        className={`mt-8 inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius-md)] px-6 py-3 text-sm font-medium transition-all active:translate-y-px ${
          plan.highlight
            ? 'bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-primary-hover)] text-white shadow-[0_8px_24px_rgba(0,102,204,0.25)] hover:shadow-[0_12px_32px_rgba(0,102,204,0.35)]'
            : 'border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:border-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
        }`}
      >
        {t(plan.ctaKey)}
        <ArrowRight className="h-4 w-4 rtl:-scale-x-100" />
      </Link>
    </div>
  )
}

export function Pricing() {
  const { t } = useI18n()
  return (
    <section id="pricing" className="mx-auto max-w-5xl px-4 py-20 sm:px-6 sm:py-28">
      <Reveal className="text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-primary)]">{t('pricing.eyebrow')}</p>
        <h2 className="mt-3 text-3xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-4xl">
          {t('pricing.title')}
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-base text-[var(--color-text-secondary)]">
          {t('pricing.subtitle')}
        </p>
      </Reveal>

      <Stagger className="mx-auto mt-14 grid max-w-3xl grid-cols-1 gap-6 pt-3 sm:grid-cols-2">
        <StaggerItem className="h-full">
          <PlanCard plan={FREE_PLAN} />
        </StaggerItem>
        <StaggerItem className="h-full">
          <PlanCard plan={PRO_PLAN} />
        </StaggerItem>
      </Stagger>

      <Reveal delay={250}>
        <p className="mt-8 text-center text-xs text-[var(--color-text-muted)]">
          {t('pricing.customLine')}{' '}
          <a href="mailto:hello@marktos.online" className="font-medium text-[var(--color-primary)] hover:underline">
            {t('pricing.contactUs')}
          </a>
          .
        </p>
      </Reveal>
    </section>
  )
}
