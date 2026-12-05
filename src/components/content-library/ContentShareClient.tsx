'use client'

import { useState, useCallback } from 'react'
import {
  CalendarDays, Clock, Copy, Check, Sparkles,
  ChevronLeft, ChevronRight,
} from 'lucide-react'
import { PlatformIcon } from '@/components/PlatformIcon'
import { getPlatformLabel } from '@/components/PlatformSelector'
import { ContentStatusBadge } from '@/components/content-library/ContentStatusBadge'
import { useMounted } from '@/lib/hooks/useMounted'
import { useToast } from '@/components/ui/Toast'
import type { Content } from '@/types'
import { useI18n } from '@/components/I18nProvider'
import { SharePageLayout } from '@/components/share/SharePageLayout'
import { ClientDecisionBox } from '@/components/content-library/ClientDecisionBox'

interface ContentShareClientProps {
  content: Content
  workspaceName: string
  brandLogoUrl?: string | null
  platformName: string
  registerUrl: string
  publicId?: string
}

export function ContentShareClient({
  content,
  workspaceName,
  brandLogoUrl,
  platformName,
  registerUrl,
  publicId,
}: ContentShareClientProps) {
  const { t, lang } = useI18n()
  const mounted = useMounted()
  const { toast } = useToast()

  const [activeMediaIndex, setActiveMediaIndex] = useState(0)
  const [copiedCaption, setCopiedCaption] = useState(false)

  const platform = content.platform
  const platforms = content.platforms?.length ? content.platforms : platform ? [platform] : []
  const mediaUrls = content.media_urls || []
  const scheduled = content.scheduled_at || content.planned_at

  const dateLabel = mounted && scheduled
    ? new Date(scheduled).toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : null

  const timeLabel = mounted && scheduled
    ? new Date(scheduled).toLocaleTimeString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US', {
        hour: 'numeric',
        minute: '2-digit',
      })
    : null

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
    <SharePageLayout
      badgeText={t('المحتوى · مشارك معك')}
      title={t('قطعة المحتوى')}
      subtitle={t('عرض للقراءة فقط')}
      workspaceName={workspaceName}
      workspaceLogoUrl={brandLogoUrl}
      platformName={platformName}
      registerUrl={registerUrl}
    >
      <div className="mx-auto max-w-3xl w-full px-4 pb-20 sm:px-6">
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
        {publicId && <ClientDecisionBox publicId={publicId} />}
      </div>
    </SharePageLayout>
  )
}
