'use client'

import { useState, useRef, useCallback } from 'react'
import { Upload, X, AlertCircle } from 'lucide-react'
import { useToast } from '@/components/ui/Toast'
import { createMedia } from '@/lib/actions/media'
import { must } from '@/lib/action-result'
import { uploadToCloudinary, validateFile, FILE_ACCEPT } from '@/lib/cloudinary'
import type { MediaItem } from '@/types'
import { useI18n } from '@/components/I18nProvider'


interface MediaUploadProps {
  workspaceId: string
  onUploaded: (media: MediaItem) => void
  imagesOnly?: boolean
  compact?: boolean
  /**
   * Files-Library mode: also accept PDFs and office documents on top of the
   * existing images/videos. Kept off for image/video pickers (posts, studio).
   */
  allowFiles?: boolean
  /** false = post attachment: stored on the server but NOT added to the Files library. */
  inLibrary?: boolean
  onUploadedUrl?: (url: string) => void
  /** Forwards a ref to the dropzone so the Empty-State CTA can trigger it. */
  dropzoneRef?: React.RefObject<HTMLDivElement | null>
}

export function MediaUpload({
  workspaceId,
  onUploaded,
  imagesOnly = false,
  compact = false,
  allowFiles = false,
  inLibrary = true,
  onUploadedUrl,
  dropzoneRef,
}: MediaUploadProps) {
  const { t } = useI18n()
  const [uploading, setUploading] = useState(false)
  const [uploadQueue, setUploadQueue] = useState(0)
  const [dragOver, setDragOver] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const { toast } = useToast()

  const handleFile = useCallback(async (file: File) => {
    const validationError = validateFile(file, imagesOnly, allowFiles)
    if (validationError) {
      setError(t(validationError))
      toast('error', t(validationError))
      return
    }

    setUploading(true)

    try {
      const result = await uploadToCloudinary(file, inLibrary ? 'media' : 'post')
      if (!inLibrary) {
        onUploadedUrl?.(result.url)
        return
      }
      const mimeType = file.type || `image/${result.format}`

      const media = must(await createMedia(workspaceId, {
        cloudinary_id: result.cloudinary_id,
        url: result.url,
        filename: file.name,
        mime_type: mimeType,
        size_bytes: result.bytes,
        width: result.width,
        height: result.height,
      }))

      onUploaded(media)
    } catch (err) {
      const msg = err instanceof Error ? err.message : t('Upload failed')
      setError(msg)
      toast('error', `${file.name}: ${msg}`)
    } finally {
      setUploading(false)
    }
  }, [workspaceId, onUploaded, onUploadedUrl, inLibrary, toast, imagesOnly, allowFiles, t])

  const handleFiles = useCallback(async (files: FileList | File[]) => {
    const list = Array.from(files)
    if (list.length === 0) return

    setError(null)
    setUploadQueue(list.length)

    for (const file of list) {
      await handleFile(file)
      setUploadQueue((prev) => prev - 1)
    }

    setUploadQueue(0)
    if (list.length > 1) {
      toast('success', t('{count} files uploaded', { count: list.length }))
    }
  }, [handleFile, toast, t])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const files = e.dataTransfer.files
    if (files.length > 0) handleFiles(files)
  }, [handleFiles])

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) handleFiles(files)
    if (inputRef.current) inputRef.current.value = ''
  }, [handleFiles])

  return (
    <div>
      <div
        ref={dropzoneRef}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={`cursor-pointer border border-dashed rounded-[10px] text-center transition-colors ${
          compact ? 'h-11' : 'border-2 p-8'
        } ${
          dragOver
            ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/5'
            : 'border-[var(--color-border)] hover:border-[var(--color-primary)]/50 hover:bg-[var(--color-surface-secondary)]'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={allowFiles ? FILE_ACCEPT : imagesOnly ? 'image/jpeg,image/png,image/webp,image/gif' : 'image/jpeg,image/png,image/webp,video/mp4'}
          className="hidden"
          onChange={handleInputChange}
        />

        {uploading || uploadQueue > 0 ? (
          <div className="flex flex-col items-center gap-2">
            <div className="h-8 w-8 rounded-full border-2 border-[var(--color-primary)] border-t-transparent animate-spin" />
            <p className="text-xs text-[var(--color-text-muted)]">
              {uploadQueue > 0 ? t(`${uploadQueue} remaining...`) : t('Uploading...')}
            </p>
          </div>
        ) : (
          <div
            className={`flex items-center gap-1.5 ${
              compact ? 'h-full justify-center px-3' : 'flex-col gap-2'
            }`}
          >
            <Upload className={`${compact ? 'h-4 w-4 shrink-0' : 'h-6 w-6'} text-[var(--color-text-muted)]`} />
            <p className={`text-xs text-[var(--color-text-muted)] ${compact ? 'truncate' : ''}`}>
              <span className="text-[var(--color-primary)] font-medium">{t('Click to upload')}</span>{' '}
              {compact ? t('or drag & drop') : t('or drag and drop')}
            </p>
            {!compact && (
              <p className="text-xs text-[var(--color-text-muted)]">
                {allowFiles ? t('JPG, PNG, WebP, GIF, MP4, PDF and office documents up to 50MB') : imagesOnly ? t('JPG, JPEG, PNG, WebP up to 50MB') : t('JPG, PNG, WebP, MP4 up to 50MB')}
              </p>
            )}
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-2 mt-3 text-xs text-[var(--color-danger)]">
          <AlertCircle className="h-3.5 w-3.5" />
          {error}
          <button
            onClick={() => setError(null)}
            className="ml-auto cursor-pointer text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  )
}
