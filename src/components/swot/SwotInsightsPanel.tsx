'use client'

import { Sparkles, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import type { SwotCategory } from '@/types'
import { categoryMeta } from './swot-meta'
import { useI18n } from '@/components/I18nProvider'


export interface SwotInsightsPanelProps {
  counts: Record<SwotCategory, number>
  completionPct: number
  ready: boolean
  highPriorityCount: number
  recentlyUpdated: string[]
  onGenerate: () => void
}

export function SwotInsightsPanel({
  counts,
  completionPct,
  ready,
  highPriorityCount,
  recentlyUpdated,
  onGenerate,
}: SwotInsightsPanelProps) {
  const { t } = useI18n()
  const cats: SwotCategory[] = ['strengths', 'weaknesses', 'opportunities', 'threats']

  return (
    <aside className="w-full rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 lg:sticky lg:top-6 lg:w-64 xl:w-72">
      <h2 className="mb-3 text-sm font-semibold text-[var(--color-text-primary)]">{t('Insights')}</h2>

      <div className="mb-4 grid grid-cols-2 gap-2">
        {cats.map((cat) => {
          const meta = categoryMeta[cat]
          return (
            <div key={cat} className="rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] px-3 py-2">
              <p className={`text-lg font-bold ${meta.accent}`}>{counts[cat]}</p>
              <p className="text-[11px] text-[var(--color-text-muted)]">{t(meta.label)}</p>
            </div>
          )
        })}
      </div>

      <div className="mb-4">
        <div className="mb-1 flex items-center justify-between text-xs">
          <span className="text-[var(--color-text-muted)]">{t('Board completion')}</span>
          <span className="font-medium text-[var(--color-text-primary)]">{completionPct}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-[var(--color-surface-secondary)]">
          <div
            className="h-full rounded-full bg-[var(--color-primary)] transition-all duration-300"
            style={{ width: `${completionPct}%` }}
          />
        </div>
        <p className="mt-1 text-[10px] text-[var(--color-text-muted)]">
          {ready ? t('All four boards have cards — ready to generate.') : t('Add at least one card to each board.')}
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <p className="mb-1.5 text-xs font-medium text-[var(--color-text-secondary)]">{t('High priority')}</p>
          {highPriorityCount > 0 ? (
            <p className="text-sm text-[var(--color-text-primary)]">
              {highPriorityCount} {highPriorityCount === 1 ? t('card') : t('cards')}
              <span className="text-[var(--color-danger)]"> ●</span>
            </p>
          ) : (
            <p className="text-sm text-[var(--color-text-muted)]">{t('None yet')}</p>
          )}
        </div>

        <div>
          <p className="mb-1.5 text-xs font-medium text-[var(--color-text-secondary)]">{t('Recently updated')}</p>
          {recentlyUpdated.length > 0 ? (
            <ul className="space-y-1">
              {recentlyUpdated.map((title, i) => (
                <li key={`${title}-${i}`} className="truncate text-sm text-[var(--color-text-primary)]" title={title}>
                  {title}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[var(--color-text-muted)]">{t('Nothing yet')}</p>
          )}
        </div>
      </div>

      <div className="mt-5 border-t border-[var(--color-border)] pt-4">
        <Button
          variant="primary"
          className="w-full"
          disabled={!ready}
          onClick={onGenerate}
        >
          <Sparkles className="h-4 w-4" />
          {t('Generate Brand Strategy')}
        </Button>
        {!ready && (
          <p className="mt-2 flex items-start gap-1 text-[11px] leading-relaxed text-[var(--color-text-muted)]">
            <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0" />
            {t('Add at least one card to each of the four boards to unlock.')}
          </p>
        )}
      </div>
    </aside>
  )
}