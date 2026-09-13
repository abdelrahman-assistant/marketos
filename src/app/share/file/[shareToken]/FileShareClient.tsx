'use client'

import { useState, useCallback } from 'react'
import Link from 'next/link'
import {
  Sparkles, Download, Copy, Check, FileText, FileSpreadsheet,
  FileCode, FileArchive, File, Video, Music, Sun, Moon, ExternalLink,
  ShieldCheck,
} from 'lucide-react'
import { useTheme } from 'next-themes'
import { useMounted } from '@/lib/hooks/useMounted'
import { useToast } from '@/components/ui/Toast'
import { useI18n } from '@/components/I18nProvider'
import type { MediaFileItem } from '@/lib/actions/mediaFile'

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
  const { t, lang, setLang } = useI18n()
  const { resolvedTheme, setTheme } = useTheme()
  const mounted = useMounted()
  const { toast } = useToast()
  const [copied, setCopied] = useState(false)

  const isDark = resolvedTheme === 'dark'
  const fileInfo = getFileTypeInfo(file.mimeType, file.filename)
  const FileIcon = fileInfo.icon

  const handleCopyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      toast('success', t('Link copied!'))
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast('error', t('Failed to copy'))
    }
  }, [t, toast])

  const formattedDate = new Date(file.createdAt).toLocaleDateString(
    lang === 'ar' ? 'ar-EG' : 'en-US',
    {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    },
  )

  return (
    <div className="min-h-screen bg-[var(--color-page)] text-[var(--color-text-primary)] transition-colors flex flex-col justify-between">
      {/* Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-[var(--color-border)] bg-[var(--color-surface)]/85 backdrop-blur-md">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="flex h-16 items-center justify-between gap-3">
            {/* Left: Platform brand */}
            <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
              <div className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-primary)]/70 text-white shadow-xs group-hover:scale-105 transition-transform">
                <Sparkles className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[var(--color-text-primary)] leading-tight">
                  {platformName}
                </p>
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--color-primary)] uppercase tracking-wider">
                  {t('Shared File')}
                </span>
              </div>
            </Link>

            {/* Right: Actions */}
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopyLink}
                aria-label={t('Copy link')}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-surface-secondary)] transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{t('Link copied!')}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{t('Copy link')}</span>
                  </>
                )}
              </button>

              <button
                onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
                className="flex h-9 items-center justify-center px-2.5 rounded-[var(--radius-md)] border border-[var(--color-border)] text-xs font-semibold text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] transition-colors cursor-pointer"
              >
                {lang === 'ar' ? 'English' : 'عربي'}
              </button>

              <button
                onClick={() => setTheme(isDark ? 'light' : 'dark')}
                aria-label={t('Toggle theme')}
                className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] transition-colors cursor-pointer"
              >
                {mounted && isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              <Link
                href={registerUrl}
                className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-3.5 text-xs sm:text-sm font-medium text-white shadow-xs hover:opacity-90 transition-opacity"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span className="hidden xs:inline">{t('Get Started Free')}</span>
                <span className="xs:hidden">{t('Start')}</span>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Main File Showcase */}
      <main className="mx-auto max-w-4xl w-full px-4 sm:px-6 py-8 sm:py-12 flex-1 flex flex-col justify-center">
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

        {/* Viral Footer Card */}
        <div className="mt-8 text-center">
          <p className="text-xs text-[var(--color-text-muted)]">
            {t('Sent securely via')} <strong className="text-[var(--color-text-primary)]">{platformName}</strong> ·{' '}
            <Link
              href={registerUrl}
              className="text-[var(--color-primary)] hover:underline font-medium"
            >
              {t('Create your free workspace')}
            </Link>
          </p>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--color-border)] py-6 text-center text-xs text-[var(--color-text-muted)]">
        &copy; {new Date().getFullYear()} {platformName}. {t('All rights reserved.')}
      </footer>
    </div>
  )
}
