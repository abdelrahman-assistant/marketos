'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { FolderOpen, Search, Upload } from 'lucide-react'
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

interface FilesLibraryProps {
  workspaceId: string
  canManage: boolean
}

export function FilesLibrary({ workspaceId, canManage }: FilesLibraryProps) {
  const { t } = useI18n()
  const { toast } = useToast()

  const [items, setItems] = useState<MediaItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<FileFilter>('all')
  const [preview, setPreview] = useState<MediaItem | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<MediaItem | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const dropzoneRef = useRef<HTMLDivElement | null>(null)

  const fetchFiles = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setItems(await getMedia(workspaceId))
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to load media'))
    } finally {
      setLoading(false)
    }
  }, [workspaceId, t])

  useEffect(() => {
    fetchFiles()
  }, [fetchFiles])

  const handleUploaded = useCallback((media: MediaItem) => {
    setItems((prev) => [media, ...prev])
  }, [])

  const handleCopy = useCallback(async (item: MediaItem) => {
    try {
      await navigator.clipboard.writeText(item.url)
      setCopied(true)
      toast('success', t('URL copied'))
      setTimeout(() => setCopied(false), 1600)
    } catch {
      toast('error', t('Failed to copy URL'))
    }
  }, [toast, t])

  const handleDelete = useCallback(async (item: MediaItem) => {
    setDeleting(item.id)
    try {
      const outcome = await deleteMediaSafe(item.id, workspaceId)
      if (!outcome.deleted) {
        toast('error', t('Failed to delete file'))
      } else {
        setItems((prev) => prev.filter((m) => m.id !== item.id))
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
  }, [workspaceId, toast, t])

  const visible = items.filter((item) => {
    if (filter !== 'all' && getFileCategory(item.mime_type) !== filter) return false
    if (query.trim() && !item.filename.toLowerCase().includes(query.trim().toLowerCase())) return false
    return true
  })

  return (
    <div className="space-y-6">
      <MediaUpload workspaceId={workspaceId} onUploaded={handleUploaded} allowFiles dropzoneRef={dropzoneRef} />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('Search files...')}
            className="pl-3 pr-9"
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
          description={t('Upload your first file to use it in your work and content.')}
          actionLabel={t('+ Upload file')}
          onAction={() => dropzoneRef.current?.click()}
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
              key={item.id}
              item={item}
              canManage={canManage}
              deleting={deleting === item.id}
              onOpen={setPreview}
              onCopy={handleCopy}
              onDelete={setConfirmDelete}
            />
          ))}
        </div>
      )}

      <FilePreviewDrawer
        item={preview}
        canManage={canManage}
        copied={copied}
        onClose={() => setPreview(null)}
        onCopy={handleCopy}
        onDelete={setConfirmDelete}
      />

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