'use client'

import { useEffect, useRef, useState } from 'react'
import { MoreHorizontal, ExternalLink, Pencil, Trash2, Eye } from 'lucide-react'
import { contentItemTypeMeta, CONTENT_ITEM_STATUS_META } from '@/lib/content-library'
import { RelativeTime } from '@/components/ui/RelativeTime'
import type { ContentItem } from '@/types'
import { useI18n } from '@/components/I18nProvider'

interface ContentItemCardProps {
  item: ContentItem
  canManage: boolean
  onOpen: (item: ContentItem) => void
  onEdit: (item: ContentItem) => void
  onDelete: (item: ContentItem) => void
}

export function ContentItemCard({ item, canManage, onOpen, onEdit, onDelete }: ContentItemCardProps) {
  const { t } = useI18n()
  const meta = contentItemTypeMeta(item.type)
  const Icon = meta.icon
  const statusMeta = CONTENT_ITEM_STATUS_META[item.status]
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  const isLegacy = item.source === 'legacy_post'

  useEffect(() => {
    if (!menuOpen) return
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [menuOpen])

  return (
    <div className="group flex flex-col rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-sm)] transition-all duration-200 hover:border-[var(--color-primary)]/40 hover:shadow-[var(--shadow-md)]">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-[var(--color-text-muted)]">{t(meta.label)}</span>
              {isLegacy && (
                <span className="rounded-full bg-[var(--color-surface-secondary)] px-2 py-0.5 text-[10px] font-medium text-[var(--color-text-muted)]">
                  {t('منشور حالي')}
                </span>
              )}
            </div>
            <h3 className="truncate text-sm font-semibold text-[var(--color-text-primary)]" title={item.title}>
              {item.title}
            </h3>
          </div>
        </div>

        {canManage && !isLegacy && (
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]"
              aria-label={t('المزيد من الإجراءات')}
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
            {menuOpen && (
              <div className="absolute start-0 top-9 z-30 w-40 overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] py-1 shadow-[var(--shadow-lg)]">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false)
                    onEdit(item)
                  }}
                  className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-sm text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  {t('تعديل')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false)
                    onDelete(item)
                  }}
                  className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-sm text-[var(--color-danger)] transition-colors hover:bg-[var(--color-danger)]/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {t('حذف')}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <p className="mb-4 line-clamp-2 flex-1 text-sm leading-relaxed text-[var(--color-text-secondary)]">
        {item.description || (isLegacy ? t('منشور قائم في نظام Posts.') : t('لا يوجد وصف.'))}
      </p>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-[var(--color-border)] pt-3">
        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${statusMeta.badge}`}>
            {t(statusMeta.label)}
          </span>
          <RelativeTime iso={item.updated_at} className="text-xs text-[var(--color-text-muted)]" />
        </div>
        <button
          type="button"
          onClick={() => onOpen(item)}
          className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-[var(--color-primary)] transition-colors hover:text-[var(--color-primary-hover)]"
        >
          {isLegacy && <ExternalLink className="h-3.5 w-3.5" />}
          {!isLegacy && <Eye className="h-3.5 w-3.5" />}
          {t('فتح')}
        </button>
      </div>
    </div>
  )
}