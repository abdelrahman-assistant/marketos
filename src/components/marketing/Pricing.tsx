'use client'

import Link from 'next/link'
import { Zap, ArrowRight } from 'lucide-react'
import { Reveal } from './Reveal'
import { FadeUp } from './Animate'
import { useI18n } from '@/components/I18nProvider'
import type { SubscriptionSettings } from '@/lib/subscription-settings-defaults'
import { SUBSCRIPTION_SETTINGS_DEFAULTS } from '@/lib/subscription-settings-defaults'
import type { TranslationKey } from '@/lib/i18n/dictionary'

interface PricingProps {
  isLoggedIn?: boolean
  subscriptionSettings?: SubscriptionSettings
  userName?: string
  userEmail?: string
}

interface PlanCardData {
  nameKey: TranslationKey
  priceKey: TranslationKey
  suffixKey?: TranslationKey
  priceNoteKey: TranslationKey
  descKey: TranslationKey
  ctaKey: TranslationKey
  highlight?: boolean
  showSaveBadge?: boolean
}

const FREE_PLAN: PlanCardData = {
  nameKey: 'pricing.free',
  priceKey: 'pricing.freePrice',
  priceNoteKey: 'pricing.freeNote',
  descKey: 'pricing.freePlanDesc',
  ctaKey: 'nav.startFree',
}

const CHANNEL_PLAN: PlanCardData = {
  nameKey: 'pricing.channelName',
  priceKey: 'pricing.channelPrice',
  suffixKey: 'pricing.channelSuffix',
  priceNoteKey: 'pricing.channelNote',
  descKey: 'pricing.channelDesc',
  ctaKey: 'pricing.channelCta',
  highlight: true,
}

function PlanCard({ plan, cta }: { plan: PlanCardData; cta?: React.ReactNode }) {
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
        <span className="text-4xl font-bold tracking-tight text-[var(--color-text-primary)]">{t(plan.priceKey)}</span>
        {plan.suffixKey && <span className="text-sm font-medium text-[var(--color-text-muted)]">{t(plan.suffixKey)}</span>}
      </div>
      <p className="mt-1 text-xs text-[var(--color-text-muted)]">{t(plan.priceNoteKey)}</p>
      {false && (
        <span className="mt-3 inline-flex w-fit items-center rounded-full bg-[var(--color-success)]/10 px-3 py-1 text-xs font-semibold text-[var(--color-success)]">
          {t('pricing.save33')}
        </span>
      )}
      <p className="mt-6 flex-1 border-t border-[var(--color-border)] pt-6 text-base font-medium leading-relaxed text-[var(--color-text-secondary)]">
        {t(plan.descKey)}
      </p>

      {cta ?? (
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
      )}
    </div>
  )
}

export function Pricing(_props: PricingProps = {}) {
  const { t } = useI18n()
  return (
    <section id="pricing" className="mx-auto max-w-5xl scroll-mt-20 px-4 py-20 sm:px-6 sm:py-28">
      <Reveal className="text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-primary)]">{t('pricing.eyebrow')}</p>
        <h2 className="mt-3 text-3xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-4xl">
          {t('pricing.title')}
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-base text-[var(--color-text-secondary)]">
          {t('pricing.subtitle')}
        </p>
      </Reveal>

      <div className="mx-auto mt-14 grid max-w-3xl grid-cols-1 gap-6 pt-3 sm:grid-cols-2">
        <FadeUp className="h-full" y={0} scale={0.97} delay={0}>
          <PlanCard plan={FREE_PLAN} />
        </FadeUp>
        <FadeUp className="h-full" y={0} scale={0.97} delay={120}>
          <PlanCard plan={CHANNEL_PLAN} />
        </FadeUp>
      </div>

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
