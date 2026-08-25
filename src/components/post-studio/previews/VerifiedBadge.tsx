'use client'

import { useI18n } from '@/components/I18nProvider'
interface VerifiedBadgeProps {
  className?: string
  fill?: string
}

export function VerifiedBadge({
  className = 'h-3.5 w-3.5',
  fill = '#3897F0',
}: VerifiedBadgeProps) {
  const { t } = useI18n()
  return (
    <svg viewBox="0 0 24 24" className={className} fill={fill} aria-label={t('Verified account')}>
      <path d="M12 1.5l2.5 2.5 3.5-.5 1 3.4 3.2 1.5-.7 3.6 2.4 2.6-2.4 2.6.7 3.6-3.2 1.5-1 3.4-3.5-.5L12 24l-2.5-2.5-3.5.5-1-3.4-3.2-1.5.7-3.6L.1 10.8l2.4-2.6-.7-3.6 3.2-1.5 1-3.4 3.5.5L12 1.5z" />
    </svg>
  )
}
