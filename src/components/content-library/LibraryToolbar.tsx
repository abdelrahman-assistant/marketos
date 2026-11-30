'use client'

import { ClipboardCheck, Plus, Search } from 'lucide-react'
import { CONTENT_STATUS_LABELS, CONTENT_STATUSES } from '@/lib/content/workflow'
import { useI18n } from '@/components/I18nProvider'


const statuses = ['all', ...CONTENT_STATUSES] as const

interface LibraryToolbarProps {
  search: string
  onSearchChange: (value: string) => void
  status: string
  onStatusChange: (value: string) => void
  onNew: () => void
  canCreate: boolean
  totalCount: number
  reviewCount?: number
}

const selectClass =
  'h-10 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] pl-3 pr-8 text-xs text-[var(--color-text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] cursor-pointer appearance-none'

export function LibraryToolbar({
  search,
  onSearchChange,
  status,
  onStatusChange,
  onNew,
  canCreate,
  totalCount,
  reviewCount = 0,
}: LibraryToolbarProps) {
  const { t } = useI18n()
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">{t('Content')}</h1>
          <p className="text-sm text-[var(--color-text-muted)] mt-0.5">
            {totalCount} {totalCount === 1 ? t('post') : t('posts')}
          </p>
        </div>
        {canCreate && (
          <button
            onClick={onNew}
            className="inline-flex items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-5 py-2.5 text-sm font-medium text-white cursor-pointer hover:bg-[var(--color-primary-hover)] transition-colors"
          >
            <Plus className="h-4 w-4" />
            {t('Create Post')}
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1 sm:flex-none sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-text-muted)]" />
          <input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t('Search by caption...')}
            className="w-full h-10 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] pl-9 pr-3 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent"
          />
        </div>

        {reviewCount > 0 && (
          <button
            type="button"
            onClick={() => onStatusChange(status === 'in_review' ? 'all' : 'in_review')}
            aria-pressed={status === 'in_review'}
            className={`inline-flex h-10 items-center gap-2 rounded-[var(--radius-md)] border px-3 text-xs font-medium cursor-pointer transition-colors ${
              status === 'in_review'
                ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white'
                : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:border-[var(--color-primary)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            <ClipboardCheck className="h-4 w-4" />
            {t('Needs review')}
            <span
              className={`inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
                status === 'in_review' ? 'bg-white/20 text-white' : 'bg-[var(--color-primary)] text-white'
              }`}
            >
              {reviewCount}
            </span>
          </button>
        )}

        <div className="relative">
          <select
            value={status}
            onChange={(e) => onStatusChange(e.target.value)}
            className={selectClass}
            aria-label={t('Filter by status')}
          >
            {statuses.map((s) => (
              <option key={s} value={s}>
                {s === 'all' ? t('All statuses') : t(CONTENT_STATUS_LABELS[s])}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  )
}
