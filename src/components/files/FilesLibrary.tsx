'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FolderOpen, Search } from 'lucide-react'
import { FileCard } from '@/components/files/FileCard'
import { FilePreviewDrawer } from '@/components/files/FilePreviewDrawer'
import { MediaUpload } from '@/components/MediaUpload'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState } from '@/components/ui/EmptyState'
import { Input } from '@/components/ui/Input'
import { Skeleton } from '@/components/ui/Skeleton'
import { useToast } from '@/components/ui/Toast'
import { deleteMediaSafe, getMedia } from '@/lib/actions/media'
import { must, mustAsync } from '@/lib/action-result'
import { getMediaFiles, type MediaFileItem } from '@/lib/actions/mediaFile'
import { getFileCategory, type FileCategory } from '@/lib/cloudinary'
import { useI18n } from '@/components/I18nProvider'
import type { MediaItem } from '@/types'

type FileFilter = FileCategory | 'all'

const FILTERS: { key: FileFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'image', label: 'Images' },
  { key: 'pdf', label: 'PDFs' },
  { key: 'document', label: 'Documents' },
  { key: 'video', label: 'Videos' },
]

/** Unified view-model over Cloudinary (Media) and local (MediaFile) items. */
export interface UnifiedFileItem {
  id: string
  filename: string
  url: string
  mimeType: string
  size: number
  createdAt: string
  source: 'cloudinary' | 'local'
  shareToken?: string
}

function toCloudinaryItem(m: MediaItem): UnifiedFileItem {
  return {
    id: m.id,
    filename: m.filename,
    url: m.url,
    mimeType: m.mime_type,
    size: m.size_bytes,
    createdAt: m.created_at,
    source: 'cloudinary',
  }
}

function toLocalItem(f: MediaFileItem): UnifiedFileItem {
  return {
    id: f.id,
    filename: f.filename,
    url: f.publicUrl,
    mimeType: f.mimeType,
    size: f.size,
    createdAt: new Date(f.createdAt).toISOString(),
    source: 'local',
    shareToken: f.shareToken,
  }
}

interface FilesLibraryProps {
  workspaceId: string
  canManage: boolean
  userId: string
  initialCloudinary?: MediaItem[]
  initialLocal?: MediaFileItem[]
}

export function FilesLibrary({ workspaceId, canManage, userId, initialCloudinary, initialLocal }: FilesLibraryProps) {
  const { t } = useI18n()
  const { toast } = useToast()

  const firstFetchDone = useRef(false)
  const hasInitial = initialCloudinary !== undefined && initialLocal !== undefined
  const [cloudinaryItems, setCloudinaryItems] = useState<MediaItem[]>(initialCloudinary ?? [])
  const [localItems, setLocalItems] = useState<MediaFileItem[]>(initialLocal ?? [])
  const [loading, setLoading] = useState(!hasInitial)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<FileFilter>('all')
  const [preview, setPreview] = useState<MediaItem | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<UnifiedFileItem | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const dropzoneRef = useRef<HTMLDivElement | null>(null)

  const items = useMemo<UnifiedFileItem[]>(
    () =>
      [...cloudinaryItems.map(toCloudinaryItem), ...localItems.filter((f) => !cloudinaryItems.some((m) => m.url === f.publicUrl)).map(toLocalItem)].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      ),
    [cloudinaryItems, localItems],
  )

  const fetchFiles = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [cloudinary, local] = await Promise.all([mustAsync(getMedia(workspaceId)), mustAsync(getMediaFiles(userId))])
      setCloudinaryItems(cloudinary)
      setLocalItems(local)
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to load media'))
    } finally {
      setLoading(false)
    }
  }, [workspaceId, userId, t])

   
  useEffect(() => {
    // Data-fetch effect: load files on mount.
    // Server already sent the data with the page: skip the first client fetch.
    if (hasInitial && !firstFetchDone.current) {
      firstFetchDone.current = true
      // Silent refresh (no skeleton) in case the page came from the router cache.
      Promise.all([mustAsync(getMedia(workspaceId)), mustAsync(getMediaFiles(userId))])
        .then(([c, l]) => { setCloudinaryItems(c); setLocalItems(l) })
        .catch(() => {})
      return
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchFiles()
  }, [fetchFiles, hasInitial])

  const handleUploaded = useCallback((media: MediaItem) => {
    setCloudinaryItems((prev) => [media, ...prev])
  }, [])

  const shareUrlFor = useCallback((item: UnifiedFileItem): string => {
    if (item.source !== 'local') return item.url
    const path = `/share/file/${item.shareToken}`
    // This runs during render, including on the server, where `window` does not exist and the
    // whole page used to fail and fall back to client rendering. The value is only read when
    // someone copies the link, so a relative path on the server is harmless.
    return typeof window === 'undefined' ? path : `${window.location.origin}${path}`
  }, [])

  const handleCopy = useCallback(
    async (item: UnifiedFileItem) => {
      try {
        await navigator.clipboard.writeText(item.url)
        setCopied(true)
        toast('success', t('URL copied'))
        setTimeout(() => setCopied(false), 1600)
      } catch {
        toast('error', t('Failed to copy URL'))
      }
    },
    [toast, t],
  )

  const handleShare = useCallback(
    async (_item: UnifiedFileItem, url: string) => {
      try {
        await navigator.clipboard.writeText(url)
        toast('success', t('تم نسخ رابط المشاركة'))
      } catch {
        toast('error', t('Failed to copy URL'))
      }
    },
    [toast, t],
  )

  const handleOpen = useCallback((item: UnifiedFileItem) => {
    if (item.source === 'cloudinary') {
      const raw = cloudinaryItems.find((m) => m.id === item.id)
      if (raw) setPreview(raw)
    } else {
      window.open(item.url, '_blank', 'noopener,noreferrer')
    }
  }, [cloudinaryItems])

  const handleDelete = useCallback(
    async (item: UnifiedFileItem) => {
      setDeleting(item.id)
      try {
        if (item.source === 'local') {
          const res = await fetch(`/api/upload?id=${item.id}`, { method: 'DELETE' })
          if (!res.ok) {
            toast('error', t('Failed to delete file'))
          } else {
            setLocalItems((prev) => prev.filter((f) => f.id !== item.id))
            toast('success', t('File deleted'))
          }
          return
        }

        const outcome = must(await deleteMediaSafe(item.id, workspaceId))
        if (!outcome.deleted) {
          toast('error', t('Failed to delete file'))
        } else {
          setCloudinaryItems((prev) => prev.filter((m) => m.id !== item.id))
          // The upload flow stores a local-file twin with the same URL; it is hidden
          // behind the library row. Remove it too, otherwise it appears once the
          // library row is gone and the user has to delete a second time.
          const twins = localItems.filter((f) => f.publicUrl === item.url)
          if (twins.length > 0) {
            const twinIds = new Set(twins.map((f) => f.id))
            if (!outcome.preserved) {
              await Promise.all(
                twins.map((f) => fetch(`/api/upload?id=${f.id}`, { method: 'DELETE' }).catch(() => null)),
              )
            }
            setLocalItems((prev) => prev.filter((f) => !twinIds.has(f.id)))
          }
          setPreview((cur) => (cur?.id === item.id ? null : cur))
          if (outcome.preserved) {
            toast('info', t('File removed from library. It stays in storage because posts still reference it.'))
          } else {
            toast('success', t('File deleted'))
          }
        }
      } catch {
        toast('error', t('Failed to delete file'))
      } finally {
        setDeleting(null)
        setConfirmDelete(null)
      }
    },
    [workspaceId, localItems, toast, t],
  )

  const visible = items.filter((item) => {
    if (filter !== 'all' && getFileCategory(item.mimeType) !== filter) return false
    if (query.trim() && !item.filename.toLowerCase().includes(query.trim().toLowerCase())) return false
    return true
  })

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">{t('Files')}</h1>
        <p className="mt-0.5 text-sm text-[var(--color-text-muted)]">
          {items.length} {items.length === 1 ? t('file') : t('files')}
        </p>
      </div>

      <MediaUpload
        workspaceId={workspaceId}
        onUploaded={handleUploaded}
        allowFiles
        compact={items.length > 0}
        dropzoneRef={dropzoneRef}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('Search files...')}
            className="pl-9 pr-3"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                filter === f.key
                  ? 'bg-[var(--color-primary)] text-white'
                  : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] hover:bg-[var(--color-border)]'
              }`}
            >
              {t(f.label)}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-44 rounded-[var(--radius-lg)]" />
          ))}
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center py-16">
          <p className="mb-4 text-sm text-[var(--color-danger)]">{error}</p>
          <Button variant="secondary" onClick={fetchFiles}>{t('Retry')}</Button>
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title={t('No files yet')}
          description={t('Upload your first file to use it in your work and content. Drag a file into the box above, or click it to choose one.')}
        />
      ) : visible.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16">
          <Search className="mb-3 h-8 w-8 text-[var(--color-text-muted)]" />
          <p className="text-sm text-[var(--color-text-muted)]">{t('No files match your search')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {visible.map((item) => (
            <FileCard
              key={`${item.source}-${item.id}`}
              item={item}
              canManage={canManage}
              deleting={deleting === item.id}
              shareUrl={shareUrlFor(item)}
              onOpen={handleOpen}
              onCopy={handleCopy}
              onShare={handleShare}
              onDelete={setConfirmDelete}
            />
          ))}
        </div>
      )}

      {preview && (
        <FilePreviewDrawer
          item={preview}
          canManage={canManage}
          copied={copied}
          onClose={() => setPreview(null)}
          onCopy={(media) => handleCopy(toCloudinaryItem(media))}
          onDelete={(media) => setConfirmDelete(toCloudinaryItem(media))}
        />
      )}

      <ConfirmDialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => confirmDelete && handleDelete(confirmDelete)}
        title={t('Delete file')}
        message={t('This file will be removed from the library. If it is still used in posts or portfolio content, it will be kept in storage so existing links keep working.')}
        confirmLabel={t('Delete')}
        loading={deleting !== null}
      />
    </div>
  )
}