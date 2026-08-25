'use client'

import { useState, useEffect, useCallback } from 'react'
import { MediaUpload } from '@/components/MediaUpload'
import { MediaGrid } from '@/components/MediaGrid'
import { getMedia } from '@/lib/actions/media'
import type { MediaItem } from '@/types'
import { useI18n } from '@/components/I18nProvider'

interface MediaPageClientProps {
  workspaceId: string
}

export function MediaPageClient({ workspaceId }: MediaPageClientProps) {
  const { t } = useI18n()
  const [items, setItems] = useState<MediaItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchMedia = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await getMedia(workspaceId)
      setItems(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to load media'))
    } finally {
      setLoading(false)
    }
  }, [workspaceId])

  useEffect(() => {
    fetchMedia()
  }, [fetchMedia])

  const handleUploaded = (media: MediaItem) => {
    setItems((prev) => [media, ...prev])
  }

  const handleDeleted = (id: string) => {
    setItems((prev) => prev.filter((m) => m.id !== id))
  }

  const handleDeletedBatch = (ids: string[]) => {
    const idSet = new Set(ids)
    setItems((prev) => prev.filter((m) => !idSet.has(m.id)))
  }

  return (
    <div className="space-y-6">
      <MediaUpload workspaceId={workspaceId} onUploaded={handleUploaded} />
      <MediaGrid
        items={items}
        workspaceId={workspaceId}
        loading={loading}
        error={error}
        onRetry={fetchMedia}
        onDeleted={handleDeleted}
        onDeletedBatch={handleDeletedBatch}
      />
    </div>
  )
}
