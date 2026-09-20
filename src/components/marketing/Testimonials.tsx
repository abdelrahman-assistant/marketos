'use client'

import { Reveal } from './Reveal'
import { useI18n } from '@/components/I18nProvider'

export function Testimonials() {
  const { t } = useI18n()
  return (
    <section className="border-y border-[var(--color-border)] bg-[var(--color-surface)]">
      <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 sm:py-20">
        <Reveal className="text-center">
          <p className="text-xl font-bold leading-relaxed text-[var(--color-text-primary)] sm:text-2xl">
            {t('socialProof.line')}
          </p>
        </Reveal>
      </div>
    </section>
  )
}
