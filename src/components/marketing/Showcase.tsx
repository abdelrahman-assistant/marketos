'use client'

import { Check } from 'lucide-react'
import { Reveal } from './Reveal'
import { StrategyMock, PlanningMock, StudioMock, CalendarMock, WorkspaceMock } from './mockups'
import { useI18n } from '@/components/I18nProvider'
import type { TranslationKey } from '@/lib/i18n/dictionary'

interface ShowcaseItem {
  id: string
  eyebrowKey: TranslationKey
  titleKey: TranslationKey
  descKey: TranslationKey
  pointKeys: [TranslationKey, TranslationKey, TranslationKey]
  mock: React.ReactNode
  reverse?: boolean
}

const ITEMS: ShowcaseItem[] = [
  {
    id: 'strategy-showcase',
    eyebrowKey: 'showcase.strategyEyebrow',
    titleKey: 'showcase.strategyItemTitle',
    descKey: 'showcase.strategyItemDesc',
    pointKeys: ['showcase.strategyPoint1', 'showcase.strategyPoint2', 'showcase.strategyPoint3'],
    mock: <StrategyMock tall />,
  },
  {
    id: 'planning-showcase',
    eyebrowKey: 'showcase.planningEyebrow',
    titleKey: 'showcase.planningItemTitle',
    descKey: 'showcase.planningItemDesc',
    pointKeys: ['showcase.planningPoint1', 'showcase.planningPoint2', 'showcase.planningPoint3'],
    mock: <PlanningMock />,
    reverse: true,
  },
  {
    id: 'content-showcase',
    eyebrowKey: 'showcase.contentEyebrow',
    titleKey: 'showcase.contentItemTitle',
    descKey: 'showcase.contentItemDesc',
    pointKeys: ['showcase.contentPoint1', 'showcase.contentPoint2', 'showcase.contentPoint3'],
    mock: <StudioMock tall />,
  },
  {
    id: 'calendar-showcase',
    eyebrowKey: 'showcase.calendarEyebrow',
    titleKey: 'showcase.calendarItemTitle',
    descKey: 'showcase.calendarItemDesc',
    pointKeys: ['showcase.calendarPoint1', 'showcase.calendarPoint2', 'showcase.calendarPoint3'],
    mock: <CalendarMock />,
    reverse: true,
  },
  {
    id: 'workspace-showcase',
    eyebrowKey: 'showcase.workspaceEyebrow',
    titleKey: 'showcase.workspaceItemTitle',
    descKey: 'showcase.workspaceItemDesc',
    pointKeys: ['showcase.workspacePoint1', 'showcase.workspacePoint2', 'showcase.workspacePoint3'],
    mock: <WorkspaceMock />,
  },
]

export function Showcase() {
  const { t } = useI18n()
  return (
    <section id="showcase" className="border-y border-[var(--color-border)] bg-[var(--color-surface)]">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28">
        <Reveal className="text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-primary)]">{t('showcase.eyebrow')}</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-4xl">
            {t('showcase.title')}
          </h2>
        </Reveal>

        <div className="mt-16 space-y-20 sm:space-y-28">
          {ITEMS.map((item) => (
            <Reveal key={item.id}>
              <div
                id={item.id}
                className={`grid scroll-mt-24 grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-16 ${
                  item.reverse ? 'lg:[&>*:first-child]:order-2' : ''
                }`}
              >
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-primary)]/20 bg-[var(--color-primary)]/5 px-3 py-1 text-xs font-medium text-[var(--color-primary)]">
                    {t(item.eyebrowKey)}
                  </span>
                  <h3 className="mt-4 text-2xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-3xl">
                    {t(item.titleKey)}
                  </h3>
                  <p className="mt-4 text-base leading-relaxed text-[var(--color-text-secondary)]">
                    {t(item.descKey)}
                  </p>
                  <ul className="mt-6 space-y-3">
                    {item.pointKeys.map((pointKey) => (
                      <li key={pointKey} className="flex items-start gap-3">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)]/10">
                          <Check className="h-3 w-3 text-[var(--color-primary)]" />
                        </span>
                        <span className="text-sm text-[var(--color-text-secondary)]">{t(pointKey)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="relative min-w-0">
                  <div
                    aria-hidden
                    className="absolute -inset-4 -z-10 rounded-[var(--radius-xl)] border border-[var(--color-primary)]/10 bg-gradient-to-br from-[var(--color-primary)]/[0.07] via-transparent to-transparent"
                  />
                  {item.mock}
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
