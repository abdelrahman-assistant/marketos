'use client'

import { Fragment } from 'react'
import {
  Target,
  ClipboardList,
  PenSquare,
  CalendarDays,
  Rocket,
  TrendingUp,
  ArrowRight,
  ArrowDown,
} from 'lucide-react'
import { Reveal } from './Reveal'
import { Stagger, StaggerItem } from './Stagger'
import { useI18n } from '@/components/I18nProvider'

const PIPELINE = [
  { id: 'strategy', labelKey: 'pipeline.strategyLabel', descKey: 'pipeline.strategyDesc', icon: Target },
  { id: 'planning', labelKey: 'pipeline.planningLabel', descKey: 'pipeline.planningDesc', icon: ClipboardList },
  { id: 'content', labelKey: 'pipeline.contentLabel', descKey: 'pipeline.contentDesc', icon: PenSquare },
  { id: 'calendar', labelKey: 'pipeline.calendarLabel', descKey: 'pipeline.calendarDesc', icon: CalendarDays },
  { id: 'publishing', labelKey: 'pipeline.publishingLabel', descKey: 'pipeline.publishingDesc', icon: Rocket },
  { id: 'analytics', labelKey: 'pipeline.analyticsLabel', descKey: 'pipeline.analyticsDesc', icon: TrendingUp },
] as const

export function Pipeline() {
  const { t } = useI18n()

  return (
    <section className="border-y border-[var(--color-border)] bg-[var(--color-surface)]">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28">
        <Reveal className="text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-primary)]">
            {t('pipeline.eyebrow')}
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-4xl">
            {t('pipeline.title')}
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-base text-[var(--color-text-secondary)]">
            {t('pipeline.subtitle')}
          </p>
        </Reveal>

        <Stagger className="mt-14 flex flex-col items-stretch gap-3 lg:flex-row lg:items-stretch lg:gap-0">
          {PIPELINE.map((step, i) => (
            <Fragment key={step.id}>
              <StaggerItem className="z-10 flex flex-1 flex-col">
                <a
                  href={`#module-${step.id}`}
                  className="group relative flex h-full flex-1 flex-col items-start gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 transition-all duration-200 hover:-translate-y-1 hover:border-[var(--color-primary)]/40 hover:shadow-[var(--shadow-md)]"
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-primary)]/10 text-[var(--color-primary)] transition-colors group-hover:bg-[var(--color-primary)] group-hover:text-white">
                      <step.icon className="h-5 w-5" />
                    </span>
                    <span className="font-display text-xs font-semibold tracking-widest text-[var(--color-text-muted)]/70 transition-colors group-hover:text-[var(--color-primary)]">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[var(--color-text-primary)]">{t(step.labelKey)}</p>
                    <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">{t(step.descKey)}</p>
                  </div>
                </a>
              </StaggerItem>
              {i < PIPELINE.length - 1 && (
                <div aria-hidden className="relative hidden w-9 shrink-0 items-center justify-center self-center lg:flex">
                  <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-[var(--color-border)]" />
                  <ArrowRight className="relative h-4 w-4 bg-[var(--color-surface)] text-[var(--color-text-muted)] rtl:-scale-x-100" />
                </div>
              )}
              {i < PIPELINE.length - 1 && (
                <div className="flex shrink-0 items-center justify-center self-center py-1 text-[var(--color-text-muted)] lg:hidden">
                  <ArrowDown className="h-4 w-4" />
                </div>
              )}
            </Fragment>
          ))}
        </Stagger>
      </div>
    </section>
  )
}
