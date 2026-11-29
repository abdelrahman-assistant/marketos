'use client'

import NextImage from 'next/image'
import { useState } from 'react'
import { Trash2, Image, Video, Check, X, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Skeleton'
import { useToast } from '@/components/ui/Toast'
import { deleteMedia, deleteMediaBatch } from '@/lib/actions/media'
import { getMimeCategory } from '@/lib/cloudinary'
import type { MediaItem } from '@/types'
import { useI18n } from '@/components/I18nProvider'


interface MediaGridProps {
  items: MediaItem[]
  workspaceId: string
  loading?: boolean
  error?: string | null
  onRetry?: () => void
  onDeleted?: (id: string) => void
  onDeletedBatch?: (ids: string[]) => void
}

export function MediaGrid({ items, workspaceId, loading, error, onRetry, onDeleted, onDeletedBatch }: MediaGridProps) {
  const { t } = useI18n()
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [deleting, setDeleting] = useState<Set<string>>(new Set())
  const [confirmDelete, setConfirmDelete] = useState(false)
  const { toast } = useToast()

  const toggleSelected = (id: string) => {
    const next = new Set(selected)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setSelected(next)
  }

  const handleDelete = async (id: string) => {
    setDeleting((prev) => new Set(prev).add(id))
    try {
      await deleteMedia(id, workspaceId)
      toast('success', t('Media deleted'))
      onDeleted?.(id)
    } catch {
      toast('error', t('Failed to delete'))
    } finally {
      setDeleting((prev) => { const n = new Set(prev); n.delete(id); return n })
    }
  }

  const handleDeleteSelected = async () => {
    const ids = Array.from(selected)
    try {
      await deleteMediaBatch(ids, workspaceId)
      toast('success', t('{count} media deleted', { count: ids.length }))
      onDeletedBatch?.(ids)
      setSelected(new Set())
      setConfirmDelete(false)
    } catch {
      toast('error', t('Failed to delete selected media'))
    }
  }

  const clearSelection = () => {
    setSelected(new Set())
    setConfirmDelete(false)
  }

  if (loading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="aspect-square rounded-[var(--radius-lg)]" />
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <AlertCircle className="h-8 w-8 text-[var(--color-danger)] mb-3" />
        <p className="text-sm text-[var(--color-danger)] mb-4">{error}</p>
        {onRetry && (
          <Button variant="secondary" onClick={onRetry}>{t('Retry')}</Button>
        )}
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <Image className="h-10 w-10 text-[var(--color-text-muted)] mb-3" />
        <p className="text-sm text-[var(--color-text-muted)]">{t('No media yet. Upload your first file.')}</p>
      </div>
    )
  }

  return (
    <div>
      {selected.size > 0 && (
        <div className="flex items-center gap-3 mb-4 px-1">
          <span className="text-xs text-[var(--color-text-secondary)]">{selected.size} {t('selected')}</span>
          {confirmDelete ? (
            <div className="flex items-center gap-2">
              <Button variant="ghost" onClick={clearSelection}>
                <X className="h-3.5 w-3.5" /> {t('Cancel')}
              </Button>
              <Button variant="danger" onClick={handleDeleteSelected}>
                <Trash2 className="h-3.5 w-3.5" /> {t('Delete')} {selected.size}
              </Button>
            </div>
          ) : (
            <Button variant="danger" onClick={() => setConfirmDelete(true)}>
              <Trash2 className="h-3.5 w-3.5" /> {t('Delete selected')}
            </Button>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
        {items.map((media) => {
          const isSelected = selected.has(media.id)
          const isDeleting = deleting.has(media.id)
          const isImage = getMimeCategory(media.mime_type) === 'image'
          const isVideo = getMimeCategory(media.mime_type) === 'video'

          return (
            <div
              key={media.id}
              onClick={() => toggleSelected(media.id)}
              className={`relative aspect-square rounded-[var(--radius-lg)] overflow-hidden border-2 cursor-pointer group transition-all ${
                isSelected
                  ? 'border-[var(--color-primary)] ring-2 ring-[var(--color-primary)]/30'
                  : 'border-transparent hover:border-[var(--color-border)]'
              }`}
            >
              {isImage ? (
                <NextImage
                  src={media.url}
                  alt={media.alt_text || media.filename}
                  width={600}
                  height={600}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="h-full w-full flex items-center justify-center bg-[var(--color-surface-secondary)]">
                  <Video className="h-8 w-8 text-[var(--color-text-muted)]" />
                </div>
              )}

              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-2">
                <p className="text-xs text-white truncate">{media.filename}</p>
              </div>

              {isSelected && (
                <div className="absolute top-2 right-2 h-5 w-5 rounded-full bg-[var(--color-primary)] flex items-center justify-center">
                  <Check className="h-3 w-3 text-white" />
                </div>
              )}

              <button
                onClick={(e) => { e.stopPropagation(); handleDelete(media.id) }}
                disabled={isDeleting}
                className="absolute top-2 left-2 h-6 w-6 rounded-full bg-black text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-[var(--color-danger)] cursor-pointer"
                title={t('Delete media')}
              >
                {isDeleting ? (
                  <div className="h-3 w-3 rounded-full border border-white border-t-transparent animate-spin" />
                ) : (
                  <Trash2 className="h-3 w-3" />
                )}
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
