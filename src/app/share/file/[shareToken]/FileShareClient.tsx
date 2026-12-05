'use client'

import {
  Download, FileText, FileSpreadsheet,
  FileCode, FileArchive, File, Video, Music, ExternalLink,
  ShieldCheck,
} from 'lucide-react'
import { useI18n } from '@/components/I18nProvider'
import type { MediaFileItem } from '@/lib/actions/mediaFile'
import { SharePageLayout } from '@/components/share/SharePageLayout'

interface FileShareClientProps {
  file: MediaFileItem
  platformName: string
  registerUrl: string
}

function formatBytes(bytes: number, decimals = 1) {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const dm = decimals < 0 ? 0 : decimals
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`
}

function getFileTypeInfo(mimeType: string, filename: string) {
  const ext = filename.split('.').pop()?.toLowerCase() || ''
  if (mimeType.startsWith('image/')) {
    return { type: 'image', label: 'Image', icon: FileText }
  }
  if (mimeType.startsWith('video/')) {
    return { type: 'video', label: 'Video', icon: Video }
  }
  if (mimeType.startsWith('audio/')) {
    return { type: 'audio', label: 'Audio', icon: Music }
  }
  if (mimeType === 'application/pdf') {
    return { type: 'pdf', label: 'PDF Document', icon: FileText }
  }
  if (
    mimeType.includes('wordprocessingml') ||
    mimeType === 'application/msword' ||
    ['doc', 'docx'].includes(ext)
  ) {
    return { type: 'document', label: 'Word Document', icon: FileText }
  }
  if (
    mimeType.includes('spreadsheetml') ||
    mimeType === 'application/vnd.ms-excel' ||
    ['xls', 'xlsx', 'csv'].includes(ext)
  ) {
    return { type: 'spreadsheet', label: 'Spreadsheet', icon: FileSpreadsheet }
  }
  if (
    mimeType.includes('zip') ||
    mimeType.includes('tar') ||
    mimeType.includes('rar') ||
    mimeType.includes('7z') ||
    ['zip', 'rar', '7z', 'gz'].includes(ext)
  ) {
    return { type: 'archive', label: 'Archive', icon: FileArchive }
  }
  if (
    mimeType.includes('javascript') ||
    mimeType.includes('json') ||
    mimeType.includes('typescript') ||
    ['js', 'ts', 'jsx', 'tsx', 'json', 'py', 'css', 'html'].includes(ext)
  ) {
    return { type: 'code', label: 'Code File', icon: FileCode }
  }
  return { type: 'file', label: ext ? `${ext.toUpperCase()} File` : 'File', icon: File }
}

export function FileShareClient({
  file,
  platformName,
  registerUrl,
}: FileShareClientProps) {
  const { t, lang } = useI18n()
  const fileInfo = getFileTypeInfo(file.mimeType, file.filename)
  const FileIcon = fileInfo.icon

  const formattedDate = new Date(file.createdAt).toLocaleDateString(
    lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US',
    {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    },
  )

  return (
    <SharePageLayout
      badgeText={t('الملف · مشارك معك')}
      title={file.filename || t('Shared File')}
      subtitle={t('عرض للقراءة فقط')}
      platformName={platformName}
      registerUrl={registerUrl}
    >
      <div className="mx-auto max-w-4xl w-full px-4 pb-20 sm:px-6">
        {/* Verification badge */}
        <div className="mb-4 flex items-center justify-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shadow-xs">
            <ShieldCheck className="h-3.5 w-3.5" />
            {t('Verified Public Download')}
          </span>
        </div>

        {/* Card Box */}
        <div className="overflow-hidden rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-lg">
          {/* File Preview Container */}
          <div className="relative bg-[var(--color-surface-secondary)]/50 min-h-[320px] max-h-[560px] flex items-center justify-center p-4 sm:p-8 overflow-hidden border-b border-[var(--color-border)]">
            {fileInfo.type === 'image' && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={file.publicUrl}
                alt={file.filename}
                className="max-h-[480px] w-auto max-w-full rounded-xl object-contain shadow-md transition-transform duration-300 hover:scale-[1.01]"
              />
            )}

            {fileInfo.type === 'video' && (
              <video
                controls
                src={file.publicUrl}
                className="max-h-[480px] w-full rounded-xl shadow-md bg-black"
              >
                {t('Your browser does not support the video tag.')}
              </video>
            )}

            {fileInfo.type === 'audio' && (
              <div className="w-full max-w-md p-6 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-border)] shadow-md text-center">
                <Music className="h-12 w-12 text-[var(--color-primary)] mx-auto mb-4" />
                <p className="text-sm font-semibold text-[var(--color-text-primary)] mb-4 truncate">
                  {file.filename}
                </p>
                <audio controls src={file.publicUrl} className="w-full" />
              </div>
            )}

            {fileInfo.type === 'pdf' && (
              <iframe
                src={file.publicUrl}
                title={file.filename}
                className="w-full h-[480px] rounded-xl border border-[var(--color-border)] bg-white"
              />
            )}

            {['document', 'spreadsheet', 'archive', 'code', 'file'].includes(fileInfo.type) && (
              <div className="flex flex-col items-center justify-center text-center p-8">
                <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-[var(--color-primary)]/10 text-[var(--color-primary)] shadow-xs mb-4">
                  <FileIcon className="h-10 w-10" />
                </div>
                <span className="inline-flex items-center rounded-full bg-[var(--color-surface)] border border-[var(--color-border)] px-3 py-1 text-xs font-semibold text-[var(--color-text-secondary)] mb-2">
                  {fileInfo.label}
                </span>
                <p className="text-xs text-[var(--color-text-muted)] max-w-xs">
                  {t('Preview is not available for this file type. Click download below to view.')}
                </p>
              </div>
            )}
          </div>

          {/* Details & Actions Footer */}
          <div className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="min-w-0 flex-1">
              <h1 className="text-lg sm:text-xl font-bold text-[var(--color-text-primary)] break-all leading-snug">
                {file.filename}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[var(--color-text-muted)]">
                <span className="font-medium text-[var(--color-text-secondary)]">
                  {formatBytes(file.size)}
                </span>
                <span>•</span>
                <span>{formattedDate}</span>
                <span>•</span>
                <span className="uppercase tracking-wider font-semibold text-[var(--color-text-muted)]">
                  {fileInfo.label}
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-3 shrink-0">
              <a
                href={file.publicUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 text-xs font-semibold text-[var(--color-text-primary)] hover:bg-[var(--color-surface-secondary)] transition-colors shadow-xs"
              >
                <ExternalLink className="h-4 w-4" />
                <span>{t('Open')}</span>
              </a>

              <a
                href={file.publicUrl}
                download={file.filename}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[var(--color-primary)] px-6 text-sm font-semibold text-white shadow-md hover:opacity-95 hover:scale-[1.02] active:scale-[0.98] transition-all"
              >
                <Download className="h-4 w-4" />
                <span>{t('Download file')}</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </SharePageLayout>
  )
}
