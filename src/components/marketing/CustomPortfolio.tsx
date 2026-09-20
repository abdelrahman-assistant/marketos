'use client'

import { ArrowRight, Palette, BadgeCheck, Share2 } from 'lucide-react'
import { Reveal } from './Reveal'
import { FadeUp } from './Animate'
import { useI18n } from '@/components/I18nProvider'
import type { TranslationKey } from '@/lib/i18n/dictionary'

const FEATURES: { icon: React.ElementType; textKey: TranslationKey }[] = [
  { icon: Palette, textKey: 'customPortfolio.f1' },
  { icon: BadgeCheck, textKey: 'customPortfolio.f2' },
  { icon: Share2, textKey: 'customPortfolio.f3' },
]

export function CustomPortfolio() {
  const { t } = useI18n()
  return (
    <section className="w-full bg-[var(--ph-navy-deep)]">
      <div className="mx-auto max-w-5xl px-4 py-20 sm:px-6 sm:py-28">
      <Reveal>
        <div className="relative overflow-hidden p-10 text-center sm:p-16">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-24 left-1/2 h-[22rem] w-[36rem] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse,rgba(41,151,255,0.18),transparent_65%)] blur-xl"
          />
          <div
            aria-hidden
            className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[rgba(41,151,255,0.5)] to-transparent"
          />
          <div className="relative">
            <span className="inline-flex items-center rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-white/85">
              {t('customPortfolio.badge')}
            </span>
            <h2 className="mx-auto mt-4 max-w-2xl text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {t('customPortfolio.title')}
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-white/65">
              {t('customPortfolio.subtitle')}
            </p>
            <ul className="mx-auto mt-8 grid max-w-3xl grid-cols-1 gap-4 text-start sm:grid-cols-3">
              {FEATURES.map((feature, i) => (
                <li
                  key={feature.textKey}
                  className="rounded-[var(--radius-md)] border border-white/10 bg-white/5 p-4"
                >
                  <FadeUp className="flex items-start gap-3" y={16} delay={i * 100}>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-white/10 text-white">
                      <feature.icon className="h-4 w-4" />
                    </span>
                    <span className="text-sm leading-relaxed text-white/75">{t(feature.textKey)}</span>
                  </FadeUp>
                </li>
              ))}
            </ul>
            <div className="mt-8">
              <a
                href="https://portholiohub.pages.dev/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius-full)] bg-[var(--ph-gold)] px-8 py-3.5 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(0,102,204,0.35)] transition-all duration-200 hover:bg-[var(--ph-gold-light)] hover:shadow-[0_12px_32px_rgba(0,102,204,0.45)] active:translate-y-px sm:w-auto"
              >
                {t('customPortfolio.cta')}
                <ArrowRight className="h-4 w-4 rtl:-scale-x-100" />
              </a>
            </div>
            <p className="mt-4 text-xs text-white/45">{t('customPortfolio.microcopy')}</p>
          </div>
        </div>
      </Reveal>
      </div>
    </section>
  )
}
