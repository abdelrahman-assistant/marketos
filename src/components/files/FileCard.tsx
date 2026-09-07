'use client'

import { useEffect, useRef, useState } from 'react'
import { Copy, FileText, ExternalLink, MoreVertical, Share2, Trash2, Video } from 'lucide-react'
import type { UnifiedFileItem } from '@/components/files/FilesLibrary'
import { getFileCategory, getFileCategoryLabel } from '@/lib/cloudinary'
import { formatFileDate, formatFileSize } from '@/lib/files'
import { useI18n } from '@/components/I18nProvider'

interface FileCardProps {
  item: UnifiedFileItem
  canManage: boolean
  deleting?: boolean
  shareUrl: string
  onOpen: (item: UnifiedFileItem) => void
  onCopy: (item: UnifiedFileItem) => void
  onShare: (item: UnifiedFileItem, url: string) => void
  onDelete: (item: UnifiedFileItem) => void
}

function FileThumb({ item }: { item: UnifiedFileItem }) {
  const category = getFileCategory(item.mimeType)

  if (category === 'image') {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={item.url}
        alt={item.filename}
        className="h-full w-full object-cover"
        loading="lazy"
        draggable={false}
      />
    )
  }

  if (category === 'video') {
    return (
      <div className="relative h-full w-full bg-black">
        <video src={item.url} className="h-full w-full object-cover" muted playsInline preload="metadata" />
        <div className="absolute inset-0 flex items-center justify-center bg-black/30">
          <Video className="h-7 w-7 text-white" />
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-full w-full items-center justify-center bg-[var(--color-surface-secondary)]">
      <FileText className={category === 'pdf' ? 'h-10 w-10 text-[var(--color-danger)]' : 'h-10 w-10 text-[var(--color-text-muted)]'} />
    </div>
  )
}

export function FileCard({ item, canManage, deleting, shareUrl, onOpen, onCopy, onShare, onDelete }: FileCardProps) {
  const { t } = useI18n()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const category = getFileCategory(item.mimeType)

  useEffect(() => {
    if (!menuOpen) return
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false)
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', esc)
    }
  }, [menuOpen])

  return (
    <div
      onClick={() => onOpen(item)}
      className="group cursor-pointer rounded-[var(--radius-lg)] border border-[var(--color-border)] overflow-hidden transition-colors hover:border-[var(--color-primary)]/40 hover:bg-[var(--color-surface-secondary)]"
    >
      <div className="h-32 w-full overflow-hidden"><FileThumb item={item} /></div>

      <div className="p-3">
        <p className="truncate text-sm font-medium text-[var(--color-text-primary)]" title={item.filename}>
          {item.filename}
        </p>
        <p className="mt-1 text-xs text-[var(--color-text-muted)]">
          {t(getFileCategoryLabel(category))} · {formatFileSize(item.size)} · {formatFileDate(item.createdAt)}
        </p>
      </div>

      <div className="relative" ref={menuRef}>
        <button
          onClick={(e) => {
            e.stopPropagation()
            setMenuOpen((prev) => !prev)
          }}
          className="absolute top-2 left-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-[var(--color-primary)]"
          aria-label={t('File actions')}
        >
          <MoreVertical className="h-4 w-4" />
        </button>

        {menuOpen && (
          <div
            className="absolute top-10 left-2 z-30 min-w-40 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-1 shadow-[var(--shadow-md)]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => { onOpen(item); setMenuOpen(false) }}
              className="flex w-full items-center gap-2 rounded-[var(--radius-sm)] px-3 py-2 text-right text-sm text-[var(--color-text-primary)] hover:bg-[var(--color-surface-secondary)]"
            >
              <ExternalLink className="h-4 w-4" /> {t('Open')}
            </button>
            <button
              onClick={() => { onCopy(item); setMenuOpen(false) }}
              className="flex w-full items-center gap-2 rounded-[var(--radius-sm)] px-3 py-2 text-right text-sm text-[var(--color-text-primary)] hover:bg-[var(--color-surface-secondary)]"
            >
              <Copy className="h-4 w-4" /> {t('Copy URL')}
            </button>
            <button
              onClick={() => { onShare(item, shareUrl); setMenuOpen(false) }}
              className="flex w-full items-center gap-2 rounded-[var(--radius-sm)] px-3 py-2 text-right text-sm text-[var(--color-text-primary)] hover:bg-[var(--color-surface-secondary)]"
            >
              <Share2 className="h-4 w-4" /> {t('مشاركة الملف')}
            </button>            {canManage && (
              <button
                onClick={() => { onDelete(item); setMenuOpen(false) }}
                disabled={deleting}
                className="flex w-full items-center gap-2 rounded-[var(--radius-sm)] px-3 py-2 text-right text-sm text-[var(--color-danger)] hover:bg-[var(--color-surface-secondary)]"
              >
                <Trash2 className="h-4 w-4" /> {t('Delete')}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}