'use client'

import { useEffect, useCallback } from 'react'
import { X, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import type { SwotCategory } from '@/types'
import { categoryMeta } from './swot-meta'
import { useI18n } from '@/components/I18nProvider'


export interface SwotGenerateDialogProps {
  open: boolean
  onClose: () => void
  counts: Record<SwotCategory, number>
  generating: boolean
  onConfirm: () => void
}

export function SwotGenerateDialog({
  open,
  onClose,
  counts,
  generating,
  onConfirm,
}: SwotGenerateDialogProps) {
  const { t } = useI18n()
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    },
    [onClose],
  )

  useEffect(() => {
    if (open) {
      document.addEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'hidden'
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = ''
    }
  }, [open, handleKeyDown])

  if (!open) return null

  const cats: SwotCategory[] = ['strengths', 'weaknesses', 'opportunities', 'threats']
  const total = cats.reduce((sum, cat) => sum + counts[cat], 0)

  return (
    <>
      <div className="fixed inset-0 z-50 bg-black/30" onClick={onClose} aria-hidden />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div
          className="w-full max-w-md rounded-[var(--radius-lg)] bg-[var(--color-surface)] shadow-[var(--shadow-lg)]"
          role="dialog"
          aria-modal="true"
          aria-label={t('Generate brand strategy')}
        >
          <div className="flex items-center justify-between border-b border-[var(--color-border)] px-6 py-4">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
                <Sparkles className="h-[18px] w-[18px]" />
              </div>
              <h2 className="text-base font-semibold text-[var(--color-text-primary)]">
                {t('Generate Brand Strategy')}
              </h2>
            </div>
            <button
              onClick={onClose}
              className="cursor-pointer rounded-[var(--radius-sm)] p-1.5 text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
              aria-label={t('Close')}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="px-6 py-5">
            <p className="mb-4 text-sm leading-relaxed text-[var(--color-text-secondary)]">
              PortfolioHub will build a Strategy document from these {total} {t('SWOT cards. You can review and edit it in the Strategy module before continuing to Planning.')}
            </p>

            <div className="mb-5 grid grid-cols-2 gap-2">
              {cats.map((cat) => {
                const meta = categoryMeta[cat]
                return (
                  <div
                    key={cat}
                    className="flex items-center justify-between rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] px-3 py-2"
                  >
                    <span className="text-xs text-[var(--color-text-secondary)]">{t(meta.label)}</span>
                    <span className={`text-sm font-bold ${meta.accent}`}>{counts[cat]}</span>
                  </div>
                )}
              )}
            </div>

            <p className="mb-5 rounded-[var(--radius-md)] bg-[var(--color-primary)]/5 px-3 py-2 text-xs leading-relaxed text-[var(--color-text-muted)]">
              {t('Total')} {total} {total === 1 ? t('card') : t('cards')} {t('will be summarized into a new strategy document in your Strategy module.')}
            </p>

            <div className="flex items-center justify-end gap-3">
              <Button variant="ghost" onClick={onClose} disabled={generating}>
                {t('Cancel')}
              </Button>
              <Button variant="primary" onClick={onConfirm} loading={generating}>
                {t('Generate')}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}