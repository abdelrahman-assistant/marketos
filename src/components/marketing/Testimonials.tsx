'use client'

import { Reveal } from './Reveal'
import { Stagger, StaggerItem } from './Stagger'
import { useI18n } from '@/components/I18nProvider'
import type { TranslationKey } from '@/lib/i18n/dictionary'

const TESTIMONIALS: { quoteKey: TranslationKey; nameKey: TranslationKey; roleKey: TranslationKey; initials: string }[] = [
  { quoteKey: 'testimonials.quote1', nameKey: 'testimonials.name1', roleKey: 'testimonials.role1', initials: 'SD' },
  { quoteKey: 'testimonials.quote2', nameKey: 'testimonials.name2', roleKey: 'testimonials.role2', initials: 'AK' },
  { quoteKey: 'testimonials.quote3', nameKey: 'testimonials.name3', roleKey: 'testimonials.role3', initials: 'MA' },
]

export function Testimonials() {
  const { t } = useI18n()
  return (
    <section className="border-y border-[var(--color-border)] bg-[var(--color-surface)]">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28">
        <Reveal className="text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-primary)]">{t('testimonials.eyebrow')}</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-4xl">
            {t('testimonials.title')}
          </h2>
        </Reveal>

        <Stagger className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-3">
          {TESTIMONIALS.map((item) => (
            <StaggerItem key={item.initials} className="h-full">
              <figure className="relative flex h-full flex-col rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 transition-all duration-200 hover:-translate-y-1 hover:border-[var(--color-primary)]/30 hover:shadow-[var(--shadow-md)]">
                <span
                  aria-hidden
                  className="pointer-events-none absolute right-5 top-3 font-display text-6xl leading-none text-[var(--color-primary)]/10"
                >
                  &ldquo;
                </span>
                <div className="mb-4 flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-accent)]/10 px-2.5 py-1 text-[10px] font-medium text-[var(--color-accent)]">
                    {t('testimonials.demo')}
                  </span>
                  <span className="text-[10px] text-[var(--color-text-muted)]">{t('testimonials.placeholder')}</span>
                </div>
                <blockquote className="flex-1 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                  “{t(item.quoteKey)}”
                </blockquote>
                <figcaption className="mt-6 flex items-center gap-3 border-t border-[var(--color-border)] pt-4">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-primary-light)] text-xs font-semibold text-[var(--color-primary)]">
                    {item.initials}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[var(--color-text-primary)]">{t(item.nameKey)}</p>
                    <p className="text-xs text-[var(--color-text-muted)]">{t(item.roleKey)}</p>
                  </div>
                </figcaption>
              </figure>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  )
}
