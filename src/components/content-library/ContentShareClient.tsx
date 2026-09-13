'use client'

import { useState, useCallback } from 'react'
import Link from 'next/link'
import {
  CalendarDays, Clock, Sparkles, Copy, Check, Sun, Moon,
  ChevronLeft, ChevronRight, Share2,
} from 'lucide-react'
import { useTheme } from 'next-themes'
import { PlatformIcon } from '@/components/PlatformIcon'
import { getPlatformLabel } from '@/components/PlatformSelector'
import { ContentStatusBadge } from '@/components/content-library/ContentStatusBadge'
import { useMounted } from '@/lib/hooks/useMounted'
import { useToast } from '@/components/ui/Toast'
import type { Content } from '@/types'
import { useI18n } from '@/components/I18nProvider'

interface ContentShareClientProps {
  content: Content
  workspaceName: string
  brandLogoUrl?: string | null
  platformName: string
  registerUrl: string
}

export function ContentShareClient({
  content,
  workspaceName,
  brandLogoUrl,
  platformName,
  registerUrl,
}: ContentShareClientProps) {
  const { t, lang, setLang } = useI18n()
  const { resolvedTheme, setTheme } = useTheme()
  const mounted = useMounted()
  const { toast } = useToast()

  const [activeMediaIndex, setActiveMediaIndex] = useState(0)
  const [copiedLink, setCopiedLink] = useState(false)
  const [copiedCaption, setCopiedCaption] = useState(false)

  const isDark = resolvedTheme === 'dark'
  const platform = content.platform
  const platforms = content.platforms?.length ? content.platforms : platform ? [platform] : []
  const mediaUrls = content.media_urls || []
  const scheduled = content.scheduled_at || content.planned_at

  const dateLabel = mounted && scheduled
    ? new Date(scheduled).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : null

  const timeLabel = mounted && scheduled
    ? new Date(scheduled).toLocaleTimeString(lang === 'ar' ? 'ar-EG' : 'en-US', {
        hour: 'numeric',
        minute: '2-digit',
      })
    : null

  const handleCopyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopiedLink(true)
      toast('success', t('Link copied!'))
      setTimeout(() => setCopiedLink(false), 2000)
    } catch {
      toast('error', t('Failed to copy'))
    }
  }, [t, toast])

  const handleCopyCaption = useCallback(async () => {
    const textToCopy = [content.title, content.caption].filter(Boolean).join('\n\n')
    if (!textToCopy) return
    try {
      await navigator.clipboard.writeText(textToCopy)
      setCopiedCaption(true)
      toast('success', t('Caption copied!'))
      setTimeout(() => setCopiedCaption(false), 2000)
    } catch {
      toast('error', t('Failed to copy'))
    }
  }, [content.title, content.caption, t, toast])

  return (
    <div className="min-h-screen bg-[var(--color-page)] text-[var(--color-text-primary)] transition-colors flex flex-col justify-between">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-40 border-b border-[var(--color-border)] bg-[var(--color-surface)]/85 backdrop-blur-md">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="flex h-16 items-center justify-between gap-3">
            {/* Left: Platform brand */}
            <Link href={registerUrl} className="flex min-w-0 items-center gap-2.5 group">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-primary)]/70 text-white shadow-xs group-hover:scale-105 transition-transform">
                <Sparkles className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold leading-tight text-[var(--color-text-primary)]">
                  {platformName}
                </p>
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--color-primary)] uppercase tracking-wider">
                  {t('Public Preview')}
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
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{t('Link copied!')}</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5" />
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
                <span className="hidden xs:inline">{t('Create your workspace')}</span>
                <span className="xs:hidden">{t('Start Free')}</span>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="mx-auto max-w-3xl w-full px-4 py-8 sm:py-12 sm:px-6 flex-1 flex flex-col justify-center">
        {/* Workspace Brand Badge */}
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-2 flex items-center gap-2.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] py-1.5 px-3.5 shadow-xs">
            {brandLogoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={brandLogoUrl} alt={workspaceName} className="h-5 w-5 rounded-full object-cover shrink-0" />
            ) : (
              <div className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--color-primary)] text-[10px] font-bold text-white shrink-0">
                {workspaceName.charAt(0).toUpperCase()}
              </div>
            )}
            <span className="text-xs font-semibold text-[var(--color-text-primary)]">{workspaceName}</span>
          </div>
        </div>

        {/* Post Card */}
        <div className="overflow-hidden rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-lg">
          {/* Media Section */}
          {mediaUrls.length > 0 ? (
            <div className="relative bg-[var(--color-surface-secondary)]/50 border-b border-[var(--color-border)]">
              <div className="relative aspect-video w-full overflow-hidden flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={mediaUrls[activeMediaIndex] || mediaUrls[0]}
                  alt=""
                  className="h-full w-full object-cover"
                />

                {mediaUrls.length > 1 && (
                  <>
                    <button
                      onClick={() => setActiveMediaIndex((prev) => (prev > 0 ? prev - 1 : mediaUrls.length - 1))}
                      aria-label={t('Previous')}
                      className="absolute left-3 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80 transition-colors cursor-pointer backdrop-blur-xs"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setActiveMediaIndex((prev) => (prev < mediaUrls.length - 1 ? prev + 1 : 0))}
                      aria-label={t('Next')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80 transition-colors cursor-pointer backdrop-blur-xs"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                    <div className="absolute bottom-3 right-3 rounded-md bg-black/60 px-2 py-0.5 text-xs font-semibold text-white backdrop-blur-xs">
                      {activeMediaIndex + 1} / {mediaUrls.length}
                    </div>
                  </>
                )}
              </div>

              {mediaUrls.length > 1 && (
                <div className="flex items-center gap-2 p-3 overflow-x-auto bg-[var(--color-surface-secondary)]/30 border-t border-[var(--color-border)]/50">
                  {mediaUrls.map((url, idx) => (
                    <button
                      key={url}
                      onClick={() => setActiveMediaIndex(idx)}
                      className={`relative h-12 w-12 rounded-lg overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                        activeMediaIndex === idx
                          ? 'border-[var(--color-primary)] ring-2 ring-[var(--color-primary)]/20'
                          : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={url} alt="" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="flex aspect-video w-full items-center justify-center bg-gradient-to-br from-[var(--color-surface-secondary)] to-[var(--color-surface)] border-b border-[var(--color-border)]">
              <div className="flex flex-col items-center gap-2 text-[var(--color-text-muted)]">
                <Sparkles className="h-8 w-8 text-[var(--color-primary)] opacity-50" />
                <span className="text-xs font-medium">{t('No media attached')}</span>
              </div>
            </div>
          )}

          {/* Body Section */}
          <div className="p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {platforms.length > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  {platforms.map((p) => (
                    <span
                      key={p}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-[var(--color-surface-secondary)] border border-[var(--color-border)] text-[var(--color-text-primary)]"
                    >
                      <PlatformIcon platform={p} className="h-3.5 w-3.5" />
                      <span>{getPlatformLabel(p)}</span>
                    </span>
                  ))}
                </div>
              )}
              <ContentStatusBadge status={content.status} />
            </div>

            <h1 className="text-2xl font-bold leading-snug text-[var(--color-text-primary)] sm:text-3xl">
              {content.title || content.caption || t('Untitled post')}
            </h1>

            {content.caption && (
              <div className="relative rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/40 p-4 sm:p-5">
                <div className="flex items-center justify-between mb-2 pb-2 border-b border-[var(--color-border)]/50">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                    {t('Caption / Content')}
                  </span>
                  <button
                    onClick={handleCopyCaption}
                    className="inline-flex items-center gap-1 text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition-colors cursor-pointer"
                    title={t('Copy text')}
                  >
                    {copiedCaption ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{t('Copied')}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>{t('Copy text')}</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--color-text-primary)]">
                  {content.caption}
                </p>
              </div>
            )}

            {mounted && scheduled && (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[var(--color-border)] pt-5 text-xs text-[var(--color-text-secondary)]">
                <span className="flex items-center gap-1.5 font-medium">
                  <CalendarDays className="h-4 w-4 text-[var(--color-primary)]" />
                  {dateLabel}
                </span>
                {timeLabel && (
                  <span className="flex items-center gap-1.5 font-medium">
                    <Clock className="h-4 w-4 text-[var(--color-text-muted)]" />
                    {timeLabel}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Viral Footer Card */}
        <div className="mt-6 text-center">
          <p className="text-xs text-[var(--color-text-muted)]">
            {t('Shared via')} <strong className="text-[var(--color-text-primary)]">{platformName}</strong> ·{' '}
            <Link
              href={registerUrl}
              className="text-[var(--color-primary)] hover:underline font-medium"
            >
              {t('Create your workspace')}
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
