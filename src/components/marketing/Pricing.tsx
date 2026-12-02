'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Zap, ArrowRight } from 'lucide-react'
import { Reveal } from './Reveal'
import { FadeUp } from './Animate'
import { useI18n } from '@/components/I18nProvider'
import { SubscribeWhatsAppButton } from '@/components/SubscribeWhatsAppButton'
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
      {plan.showSaveBadge && (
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

export function Pricing({
  isLoggedIn = false,
  subscriptionSettings,
  userName,
  userEmail,
}: PricingProps = {}) {
  const { t } = useI18n()
  const [cycle, setCycle] = useState<'monthly' | 'annual'>('monthly')
  const settings = subscriptionSettings ?? SUBSCRIPTION_SETTINGS_DEFAULTS
  const proPlan: PlanCardData = {
    nameKey: 'pricing.pro',
    priceKey: cycle === 'monthly' ? 'pricing.proMonthlyPrice' : 'pricing.proYearlyPrice',
    suffixKey: cycle === 'monthly' ? 'pricing.perMonth' : 'pricing.billedAnnually',
    priceNoteKey: cycle === 'monthly' ? 'pricing.proNote' : 'pricing.proYearlyNote',
    descKey: 'pricing.proPlanDesc',
    ctaKey: 'pricing.goPro',
    highlight: true,
    showSaveBadge: cycle === 'annual',
  }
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
        <div className="mt-8 inline-flex items-center gap-1 rounded-[var(--radius-full)] border border-[var(--color-border)] bg-[var(--color-surface)] p-1" role="group">
          <button
            type="button"
            onClick={() => setCycle('monthly')}
            aria-pressed={cycle === 'monthly'}
            className={`cursor-pointer rounded-[var(--radius-full)] px-5 py-2 text-sm font-medium transition-all ${cycle === 'monthly' ? 'bg-[var(--color-primary)] text-white shadow-[var(--shadow-sm)]' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'}`}
          >
            {t('pricing.monthly')}
          </button>
          <button
            type="button"
            onClick={() => setCycle('annual')}
            aria-pressed={cycle === 'annual'}
            className={`flex cursor-pointer items-center gap-2 rounded-[var(--radius-full)] px-5 py-2 text-sm font-medium transition-all ${cycle === 'annual' ? 'bg-[var(--color-primary)] text-white shadow-[var(--shadow-sm)]' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'}`}
          >
            {t('pricing.annual')}
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${cycle === 'annual' ? 'bg-white/20 text-white' : 'bg-[var(--color-success)]/10 text-[var(--color-success)]'}`}>
              {t('pricing.save33')}
            </span>
          </button>
        </div>
      </Reveal>

      <div className="mx-auto mt-14 grid max-w-3xl grid-cols-1 gap-6 pt-3 sm:grid-cols-2">
        <FadeUp className="h-full" y={0} scale={0.97} delay={0}>
          <PlanCard plan={FREE_PLAN} />
        </FadeUp>
        <FadeUp className="h-full" y={0} scale={0.97} delay={120}>
          <PlanCard
            plan={proPlan}
            cta={
              <div className="mt-8" dir="rtl">
                <SubscribeWhatsAppButton
                  billingCycle={cycle}
                  isLoggedIn={isLoggedIn}
                  whatsappNumber={settings.whatsappNumber}
                  monthlyPrice={settings.monthlyPrice}
                  annualPrice={settings.annualPrice}
                  annualSavings={settings.annualSavings}
                  userName={userName}
                  userEmail={userEmail}
                  label={t('اشترك دلوقتي على واتساب ←')}
                />
                <p className="mt-3 text-center text-xs text-[var(--color-text-muted)]">
                  {t('هنتواصل معاك خلال 24 ساعة لتفعيل اشتراكك')}
                </p>
              </div>
            }
          />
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
