'use client'

import Link from 'next/link'
import { CalendarDays, Clock, Sparkles } from 'lucide-react'
import { PlatformIcon } from '@/components/PlatformIcon'
import { getPlatformLabel } from '@/components/PlatformSelector'
import { ContentStatusBadge } from '@/components/content-library/ContentStatusBadge'
import { useMounted } from '@/lib/hooks/useMounted'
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
  const { t } = useI18n()
  const mounted = useMounted()
  const platform = content.platform
  const platforms = content.platforms?.length ? content.platforms : platform ? [platform] : []
  const cover = content.media_urls?.[0]
  const scheduled = content.scheduled_at || content.planned_at

  const dateLabel = mounted && scheduled
    ? new Date(scheduled).toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : null

  const timeLabel = mounted && scheduled
    ? new Date(scheduled).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
    : null

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-[var(--color-border)] bg-[var(--color-surface)]/85 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex h-16 items-center justify-between gap-3">
            <Link href={registerUrl} className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-primary)]/70 text-white shadow-sm">
                <Sparkles className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold leading-tight text-[var(--color-text-primary)]">
                  {platformName}
                </p>
                <p className="text-[11px] leading-tight text-[var(--color-text-muted)]">
                  {t('Shared content')}
                </p>
              </div>
            </Link>

            <Link
              href={registerUrl}
              className="inline-flex h-9 items-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-4 text-sm font-medium text-white shadow-sm transition-opacity hover:opacity-90"
            >
              {t('Create your workspace')}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-3 flex items-center gap-2.5">
            {brandLogoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={brandLogoUrl} alt={workspaceName} className="h-10 w-10 rounded-[var(--radius-md)] object-cover" />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)]/10 text-base font-bold text-[var(--color-primary)]">
                {workspaceName.charAt(0)}
              </div>
            )}
            <span className="text-sm font-medium text-[var(--color-text-secondary)]">{workspaceName}</span>
          </div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-text-muted)]">
            {t('Content preview')}
          </p>
        </div>

        <div className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)]">
          {cover ? (
            <div className="aspect-video w-full overflow-hidden bg-[var(--color-surface-secondary)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cover} alt="" className="h-full w-full object-cover" />
            </div>
          ) : (
            <div className="flex aspect-video w-full items-center justify-center bg-gradient-to-br from-[var(--color-surface-secondary)] to-[var(--color-surface)]">
              <div className="flex flex-col items-center gap-2 text-[var(--color-text-muted)]">
                <Sparkles className="h-8 w-8" />
                <span className="text-xs font-medium">{t('No media attached')}</span>
              </div>
            </div>
          )}

          <div className="p-6 sm:p-8">
            <div className="mb-5 flex flex-wrap items-center gap-3">
              {platforms.length > 0 && (
                <div className="flex items-center gap-2">
                  {platforms.slice(0, 4).map((p) => (
                    <span
                      key={p}
                      title={t(getPlatformLabel(p))}
                      className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)]"
                    >
                      <PlatformIcon platform={p} className="h-4 w-4" />
                    </span>
                  ))}
                  {platforms.length > 4 && (
                    <span className="text-xs font-medium text-[var(--color-text-muted)]">
                      +{platforms.length - 4}
                    </span>
                  )}
                </div>
              )}
              <ContentStatusBadge status={content.status} />
            </div>

            <h1 className="mb-3 text-2xl font-bold leading-tight text-[var(--color-text-primary)] sm:text-3xl">
              {content.title || content.caption || t('Untitled post')}
            </h1>

            {content.caption && content.title && (
              <p className="mb-6 whitespace-pre-wrap text-sm leading-relaxed text-[var(--color-text-secondary)]">
                {content.caption}
              </p>
            )}

            {mounted && scheduled && (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[var(--color-border)] pt-5 text-sm text-[var(--color-text-secondary)]">
                <span className="flex items-center gap-1.5">
                  <CalendarDays className="h-4 w-4 text-[var(--color-text-muted)]" />
                  {dateLabel}
                </span>
                {timeLabel && (
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-[var(--color-text-muted)]" />
                    {timeLabel}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      <footer className="border-t border-[var(--color-border)] py-6 text-center text-xs text-[var(--color-text-muted)]">
        {t('Made with')} {platformName} {t('· Marketing workspace')}
      </footer>
    </div>
  )
}
