'use client'

import { Check, Minus, Sparkles } from 'lucide-react'
import { Reveal } from './Reveal'
import { useI18n } from '@/components/I18nProvider'
import { usePlatformName } from '@/components/PlatformProvider'
import type { TranslationKey } from '@/lib/i18n/dictionary'

type Row = { leftKey: TranslationKey; rightKey: TranslationKey }

const ROWS: Row[] = [
  { leftKey: 'vs.docsWriting', rightKey: 'vs.strategyPlanningContent' },
  { leftKey: 'vs.notionOrg', rightKey: 'vs.tasksFilesCalendar' },
  { leftKey: 'vs.canvaDesign', rightKey: 'vs.proPortfolio' },
  { leftKey: 'vs.whatsappClients', rightKey: 'vs.shareViaLink' },
  { leftKey: 'vs.linkPerThing', rightKey: 'vs.oneLogin' },
]

export function ComparisonTable() {
  const { t } = useI18n()
  const platformName = usePlatformName()
  return (
    <section id="comparison" className="mx-auto max-w-5xl px-4 py-20 sm:px-6 sm:py-28">
      <Reveal className="text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-primary)]">{t('vs.eyebrow')}</p>
        <h2 className="mt-3 text-3xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-4xl">
          {t('vs.title')}
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-base text-[var(--color-text-secondary)]">
          {t('vs.subtitle')}
        </p>
      </Reveal>

      <Reveal delay={150}>
        <div className="mt-14 overflow-x-auto rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)]">
          <div className="min-w-[600px]">
            <div className="grid grid-cols-2 border-b border-[var(--color-border)]">
              <div className="px-6 py-4 text-sm font-semibold text-[var(--color-text-muted)]">
                {t('vs.scatteredTools')}
              </div>
              <div className="flex items-center justify-center gap-1.5 bg-[var(--color-primary)]/5 px-6 py-4 text-sm font-semibold text-[var(--color-primary)]">
                <Sparkles className="h-4 w-4" />
                {platformName}
              </div>
            </div>

            {ROWS.map((row) => (
              <div
                key={row.leftKey}
                className="group grid grid-cols-2 transition-colors hover:bg-[var(--color-primary)]/[0.04]"
              >
                <div className="flex items-center gap-3 px-6 py-3.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] transition-colors group-hover:border-[var(--color-danger)]/30 group-hover:text-[var(--color-danger)]">
                    <Minus className="h-3 w-3" />
                  </span>
                  <p className="text-sm font-medium text-[var(--color-text-secondary)]">{t(row.leftKey)}</p>
                </div>
                <div className="flex items-center gap-3 bg-[var(--color-primary)]/5 px-6 py-3.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)] text-white shadow-[0_0_0_3px_rgba(0,102,204,0.12)]">
                    <Check className="h-3 w-3" />
                  </span>
                  <p className="text-sm font-medium text-[var(--color-text-primary)]">{t(row.rightKey)}</p>
                </div>
              </div>
            ))}

            <div className="border-t border-[var(--color-border)] bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-primary-hover)] px-6 py-4 text-center shadow-[var(--shadow-md)]">
              <p className="text-sm font-medium text-white">{t('vs.footer')}</p>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  )
}
