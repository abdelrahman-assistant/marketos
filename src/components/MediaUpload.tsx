'use client'

import { useState, useRef, useCallback } from 'react'
import { Upload, X, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { createMedia } from '@/lib/actions/media'
import { uploadToCloudinary, validateFile } from '@/lib/cloudinary'
import type { MediaItem } from '@/types'

interface MediaUploadProps {
  workspaceId: string
  onUploaded: (media: MediaItem) => void
  imagesOnly?: boolean
}

export function MediaUpload({ workspaceId, onUploaded, imagesOnly = false }: MediaUploadProps) {
  const [uploading, setUploading] = useState(false)
  const [uploadQueue, setUploadQueue] = useState(0)
  const [dragOver, setDragOver] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const { toast } = useToast()

  const handleFile = useCallback(async (file: File) => {
    const validationError = validateFile(file, imagesOnly)
    if (validationError) {
      setError(validationError)
      toast('error', validationError)
      return
    }

    setUploading(true)

    try {
      const result = await uploadToCloudinary(file)
      const mimeType = file.type || `image/${result.format}`

      const media = await createMedia(workspaceId, {
        cloudinary_id: result.cloudinary_id,
        url: result.url,
        filename: file.name,
        mime_type: mimeType,
        size_bytes: result.bytes,
        width: result.width,
        height: result.height,
      })

      onUploaded(media)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upload failed'
      setError(msg)
      toast('error', `${file.name}: ${msg}`)
    } finally {
      setUploading(false)
    }
  }, [workspaceId, onUploaded, toast, imagesOnly])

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
      toast('success', `${list.length} files uploaded`)
    }
  }, [handleFile, toast])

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
        onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={`cursor-pointer border-2 border-dashed rounded-[var(--radius-lg)] p-8 text-center transition-colors ${
          dragOver
            ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/5'
            : 'border-[var(--color-border)] hover:border-[var(--color-primary)]/50 hover:bg-[var(--color-surface-secondary)]'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={imagesOnly ? 'image/jpeg,image/png,image/webp' : 'image/jpeg,image/png,image/webp,video/mp4'}
          className="hidden"
          onChange={handleInputChange}
        />

        {uploading || uploadQueue > 0 ? (
          <div className="flex flex-col items-center gap-2">
            <div className="h-8 w-8 rounded-full border-2 border-[var(--color-primary)] border-t-transparent animate-spin" />
            <p className="text-xs text-[var(--color-text-muted)]">
              {uploadQueue > 0 ? `${uploadQueue} remaining...` : 'Uploading...'}
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <Upload className="h-6 w-6 text-[var(--color-text-muted)]" />
            <p className="text-xs text-[var(--color-text-muted)]">
              <span className="text-[var(--color-primary)] font-medium">Click to upload</span> or drag and drop
            </p>
            <p className="text-xs text-[var(--color-text-muted)]">
              {imagesOnly ? 'JPG, JPEG, PNG, WebP up to 50MB' : 'JPG, PNG, WebP, MP4 up to 50MB'}
            </p>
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
