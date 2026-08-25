'use client'

import Link from 'next/link'
import { useEffect } from 'react'
import { Zap } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useI18n } from '@/components/I18nProvider'


interface UpgradeModalProps {
  title?: string
  description?: string
  onClose: () => void
}

export function UpgradeModal({
  title = 'Upgrade to Pro',
  description = 'You have reached the maximum number of workspaces included in the Free plan. Upgrade to Pro to manage up to 5 workspaces.',
  onClose,
}: UpgradeModalProps) {
  const { t } = useI18n()
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t(title)}
    >
      <div
        className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-[var(--radius-md)] shadow-xl w-full max-w-sm p-6 text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto w-12 h-12 rounded-full bg-[var(--color-primary)]/10 flex items-center justify-center mb-4">
          <Zap className="h-6 w-6 text-[var(--color-primary)]" />
        </div>
        <h2 className="text-lg font-bold text-[var(--color-text-primary)] mb-2">
          {t(title)}
        </h2>
        <p className="text-sm text-[var(--color-text-muted)] mb-6 leading-relaxed">
          {t(description)}
        </p>
        <div className="flex items-center gap-3">
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            {t('Cancel')}
          </Button>
          <Link href="/plans" className="flex-1">
            <Button variant="primary" className="w-full">
              {t('Upgrade')}
            </Button>
          </Link>
        </div>
      </div>
    </div>
  )
}
