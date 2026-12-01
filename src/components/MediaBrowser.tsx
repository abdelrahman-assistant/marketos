'use client'

import NextImage from 'next/image'
import { useState, useEffect, useCallback } from 'react'
import { Image as ImageIcon, Video, Check, X, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { getMedia } from '@/lib/actions/media'
import { must } from '@/lib/action-result'
import { getMimeCategory } from '@/lib/cloudinary'
import type { MediaItem } from '@/types'
import { useI18n } from '@/components/I18nProvider'


interface MediaBrowserProps {
  workspaceId: string
  selectedUrls: string[]
  onAttach: (urls: string[]) => void
  onClose: () => void
}

export function MediaBrowser({ workspaceId, selectedUrls, onAttach, onClose }: MediaBrowserProps) {
  const { t } = useI18n()
  const [items, setItems] = useState<MediaItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<Set<string>>(new Set(selectedUrls))

  const fetchMedia = useCallback(async () => {
    try {
      const data = must(await getMedia(workspaceId))
      setItems(data)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to load media'))
    } finally {
      setLoading(false)
    }
  }, [workspaceId, t])

   
  useEffect(() => {
    // Data-fetch effect: load media on mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchMedia()
  }, [fetchMedia])

  const toggleUrl = (url: string) => {
    const next = new Set(selected)
    if (next.has(url)) next.delete(url)
    else next.add(url)
    setSelected(next)
  }

  const handleAttach = () => {
    onAttach(Array.from(selected))
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[var(--color-surface)] rounded-[var(--radius-xl)] shadow-[var(--shadow-xl)] w-full max-w-2xl max-h-[80vh] flex flex-col m-4"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--color-border)]">
          <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">{t('Media Library')}</h2>
          <button
            onClick={onClose}
            className="cursor-pointer text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="h-5 w-5 rounded-full border-2 border-[var(--color-primary)] border-t-transparent animate-spin" />
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-12">
              <AlertCircle className="h-6 w-6 text-[var(--color-danger)] mb-2" />
              <p className="text-xs text-[var(--color-danger)]">{error}</p>
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <ImageIcon className="h-8 w-8 text-[var(--color-text-muted)] mb-2" aria-hidden="true" />
              <p className="text-xs text-[var(--color-text-muted)]">{t('No media yet.')}</p>
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
              {items.map((media) => {
                const isSelected = selected.has(media.url)
                const isImage = getMimeCategory(media.mime_type) === 'image'

                return (
                  <div
                    key={media.id}
                    onClick={() => toggleUrl(media.url)}
                    className={`relative aspect-square rounded-[var(--radius-md)] overflow-hidden border-2 cursor-pointer transition-all ${
                      isSelected
                        ? 'border-[var(--color-primary)] ring-2 ring-[var(--color-primary)]/30'
                        : 'border-transparent hover:border-[var(--color-border)]'
                    }`}
                  >
                    {isImage ? (
                      <NextImage
                        src={media.url}
                        alt={media.filename}
                        width={600}
                        height={600}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center bg-[var(--color-surface-secondary)]">
                        <Video className="h-6 w-6 text-[var(--color-text-muted)]" />
                      </div>
                    )}

                    {isSelected && (
                      <div className="absolute top-1.5 right-1.5 h-5 w-5 rounded-full bg-[var(--color-primary)] flex items-center justify-center">
                        <Check className="h-3 w-3 text-white" />
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between px-6 py-4 border-t border-[var(--color-border)]">
          <span className="text-xs text-[var(--color-text-muted)]">{selected.size} {t('selected')}</span>
          <div className="flex items-center gap-2">
            <Button variant="ghost" onClick={onClose}>{t('Cancel')}</Button>
            <Button variant="primary" onClick={handleAttach} disabled={selected.size === 0}>
              {t('Attach selected')}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
