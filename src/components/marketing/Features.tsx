'use client'

import { LayoutTemplate, Briefcase, Link2 } from 'lucide-react'
import { Reveal } from './Reveal'
import { Stagger, StaggerItem } from './Stagger'
import { useI18n } from '@/components/I18nProvider'
import type { TranslationKey } from '@/lib/i18n/dictionary'

const PILLARS: {
  id: string
  icon: React.ElementType
  num: string
  titleKey: TranslationKey
  descKey: TranslationKey
}[] = [
  {
    id: 'pillar-portfolio',
    icon: LayoutTemplate,
    num: '01',
    titleKey: 'pillars.portfolioTitle',
    descKey: 'pillars.portfolioDesc',
  },
  {
    id: 'pillar-workspace',
    icon: Briefcase,
    num: '02',
    titleKey: 'pillars.workspaceTitle',
    descKey: 'pillars.workspaceDesc',
  },
  {
    id: 'pillar-sharing',
    icon: Link2,
    num: '03',
    titleKey: 'pillars.sharingTitle',
    descKey: 'pillars.sharingDesc',
  },
]

export function Features() {
  const { t } = useI18n()
  return (
    <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6 sm:py-28">
      <Reveal className="mx-auto max-w-2xl text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-primary)]">
          {t('features.eyebrow')}
        </p>
        <h2 className="mt-3 text-3xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-4xl">
          {t('features.title')}
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-base text-[var(--color-text-secondary)]">
          {t('features.subtitle')}
        </p>
      </Reveal>

      <Stagger className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-3">
        {PILLARS.map((pillar) => (
          <StaggerItem key={pillar.id} className="h-full">
            <article
              id={pillar.id}
              className="group flex h-full scroll-mt-24 flex-col rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 transition-all duration-200 hover:-translate-y-1 hover:border-[var(--color-primary)]/30 hover:shadow-[var(--shadow-md)]"
            >
              <div className="flex items-start justify-between">
                <span className="flex h-12 w-12 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)]/10 text-[var(--color-primary)] transition-colors group-hover:bg-[var(--color-primary)] group-hover:text-white">
                  <pillar.icon className="h-6 w-6" />
                </span>
                <span className="font-display text-sm font-semibold tracking-widest text-[var(--color-text-muted)]/70 transition-colors group-hover:text-[var(--color-primary)]">
                  {pillar.num}
                </span>
              </div>
              <h3 className="mt-6 text-xl font-bold tracking-tight text-[var(--color-text-primary)]">
                {t(pillar.titleKey)}
              </h3>
              <p className="mt-3 text-base leading-relaxed text-[var(--color-text-secondary)]">
                {t(pillar.descKey)}
              </p>
            </article>
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  )
}
