'use client'

import { useCallback, useRef, useState, type DragEvent } from 'react'
import { Upload, Link2, ImageOff, Loader2, Trash2, Check } from 'lucide-react'
import { useToast } from '@/components/ui/Toast'
import { uploadToCloudinary, validateFile } from '@/lib/cloudinary'

const ACCEPT = 'image/jpeg,image/png,image/webp'
const MAX_SIZE = 5 * 1024 * 1024

function initialsFallback() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)]">
      <ImageOff className="h-8 w-8" />
    </div>
  )
}

export function ImageUpload({
  value,
  onChange,
  aspect = 'square',
}: {
  value: string
  onChange: (next: string) => void
  aspect?: 'square' | 'wide'
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [mode, setMode] = useState<'' | 'upload' | 'url'>(value ? '' : 'url')
  const [urlDraft, setUrlDraft] = useState(value || '')
  const [uploading, setUploading] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [errored, setErrored] = useState(false)
  const [urlError, setUrlError] = useState('')
  const { toast } = useToast()

  const handleFile = useCallback(
    async (file: File) => {
      const err = validateFile(file, true, false)
      if (err) {
        toast('error', err)
        return
      }
      if (file.size > MAX_SIZE) {
        toast('error', 'حجم الصورة كبير جداً. الحد الأقصى 5MB.')
        return
      }
      setUploading(true)
      try {
        const result = await uploadToCloudinary(file)
        onChange(result.url)
        setUrlDraft(result.url)
        setMode('')
        setErrored(false)
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'تعذر رفع الصورة'
        toast('error', msg)
      } finally {
        setUploading(false)
      }
    },
    [onChange, toast],
  )

  const handleDrop = useCallback(
    (e: DragEvent) => {
      e.preventDefault()
      setDragOver(false)
      const file = e.dataTransfer.files?.[0]
      if (file) void handleFile(file)
    },
    [handleFile],
  )

  const applyUrl = () => {
    const url = urlDraft.trim()
    if (!url) {
      setUrlError('أدخل رابط الصورة')
      return
    }
    setUrlError('')
    onChange(url)
    setErrored(Boolean(value))
    setMode('')
  }

  const remove = () => {
    onChange('')
    setUrlDraft('')
    setErrored(false)
    setMode('url')
  }

  const previewClass =
    aspect === 'wide'
      ? 'h-32 w-full'
      : 'mx-auto h-40 w-40 rounded-full'

  return (
    <div className="flex flex-col gap-3">
      {/* Preview */}
      <div
        className={`relative shrink-0 overflow-hidden border border-[var(--color-border)] bg-[var(--color-surface-secondary)] ${
          aspect === 'wide' ? 'rounded-[var(--radius-md)]' : 'rounded-full'
        }`}
      >
        {value && !errored ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={value}
            alt="معاينة الصورة"
            className={`${previewClass} object-cover`}
            onError={() => setErrored(true)}
          />
        ) : (
          <div className={previewClass}>{initialsFallback()}</div>
        )}
        {uploading && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/40">
            <Loader2 className="h-8 w-8 animate-spin text-white" />
          </div>
        )}
      </div>

      {/* Toggle mode buttons */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => {
            setMode('upload')
            setUrlError('')
          }}
          className={`inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border px-3 py-1.5 text-xs font-medium transition-colors ${
            mode === 'upload'
              ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
              : 'border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
          }`}
        >
          <Upload className="h-3.5 w-3.5" />
          رفع صورة
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('url')
            setUrlDraft(value || urlDraft)
            setUrlError('')
          }}
          className={`inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border px-3 py-1.5 text-xs font-medium transition-colors ${
            mode === 'url'
              ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
              : 'border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
          }`}
        >
          <Link2 className="h-3.5 w-3.5" />
          استخدم رابط
        </button>
        {value && (
          <button
            type="button"
            onClick={remove}
            className="ml-auto inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-1.5 text-xs font-medium text-[var(--color-danger)] transition-colors hover:bg-[var(--color-danger)]/10"
          >
            <Trash2 className="h-3.5 w-3.5" />
            إزالة
          </button>
        )}
      </div>

      {/* Upload dropzone */}
      {mode === 'upload' && (
        <div
          onDragOver={(e) => {
            e.preventDefault()
            setDragOver(true)
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          className={`cursor-pointer rounded-[var(--radius-md)] border-2 border-dashed px-4 py-6 text-center transition-colors ${
            dragOver
              ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/5'
              : 'border-[var(--color-border)] hover:border-[var(--color-primary)]/60 hover:bg-[var(--color-surface-secondary)]'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPT}
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void handleFile(f)
              if (inputRef.current) inputRef.current.value = ''
            }}
          />
          <p className="text-sm text-[var(--color-text-muted)]">
            اسحب الصورة هنا أو <span className="font-medium text-[var(--color-primary)]">اضغط للرفع</span>
          </p>
          <p className="mt-1 text-xs text-[var(--color-text-muted)]">JPG, PNG, WebP — حتى 5MB</p>
        </div>
      )}

      {/* URL input */}
      {mode === 'url' && (
        <div className="flex flex-col gap-2">
          <div className="flex gap-2">
            <input
              type="url"
              value={urlDraft}
              onChange={(e) => {
                setUrlDraft(e.target.value)
                setUrlError('')
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') applyUrl()
              }}
              placeholder="https://..."
              dir="ltr"
              className={`h-11 w-full rounded-[var(--radius-md)] border bg-[var(--color-surface)] px-3 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] ${
                urlError ? 'border-[var(--color-danger)]' : 'border-[var(--color-border)]'
              }`}
            />
            <button
              type="button"
              onClick={applyUrl}
              className="inline-flex shrink-0 items-center gap-1 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-4 text-sm font-medium text-white transition-opacity hover:opacity-90"
            >
              <Check className="h-4 w-4" />
              تطبيق
            </button>
          </div>
          {urlError && <p className="text-xs text-[var(--color-danger)]">{urlError}</p>}
        </div>
      )}
    </div>
  )
}
