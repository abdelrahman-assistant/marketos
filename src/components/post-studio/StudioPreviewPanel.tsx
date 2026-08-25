'use client'

import { InstagramPreview } from './previews/InstagramPreview'
import { FacebookPreview } from './previews/FacebookPreview'
import { XPreview } from './previews/XPreview'
import { TikTokPreview } from './previews/TikTokPreview'
import { LinkedInPreview } from './previews/LinkedInPreview'
import { ThreadsPreview } from './previews/ThreadsPreview'
import { PlatformGlyph, PLATFORM_ORDER, PLATFORM_BRANDS } from '@/components/platform-icons'
import { useI18n } from '@/components/I18nProvider'


interface StudioPreviewPanelProps {
  platform: string
  onPlatformChange: (value: string) => void
  title: string
  caption: string
  mediaUrls: string[]
}

export function StudioPreviewPanel({
  platform,
  onPlatformChange,
  title,
  caption,
  mediaUrls,
}: StudioPreviewPanelProps) {
  const { t } = useI18n()
  return (
    <aside
      data-qa="preview-col"
      className="hidden w-[340px] shrink-0 flex-col border-l border-[var(--color-border)] bg-[var(--color-surface-secondary)]/40 lg:flex xl:w-[440px] 2xl:w-[480px]"
    >
      <div className="shrink-0 border-b border-[var(--color-border)] px-4 py-2 xl:px-5">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--color-text-muted)]">
            {t('Preview')}
          </p>
          <p className="text-[11px] text-[var(--color-text-muted)]">{PLATFORM_BRANDS[platform as keyof typeof PLATFORM_BRANDS]?.label ?? platform}</p>
        </div>
        <div className="mt-2 flex rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface)] p-0.5" data-qa="preview-tabs">
          {PLATFORM_ORDER.map((p) => {
            const active = platform === p
            return (
              <button
                key={p}
                title={PLATFORM_BRANDS[p].label}
                onClick={() => onPlatformChange(p)}
                aria-label={`Preview on ${PLATFORM_BRANDS[p].label}`}
                aria-pressed={active}
                className={`flex h-7 flex-1 items-center justify-center rounded-[8px] transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--color-primary-light)] text-[var(--color-primary)]'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-secondary)]'
                }`}
              >
                <PlatformGlyph platform={p} className="h-3.5 w-3.5" />
              </button>
            )
          })}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-hidden px-4 py-3 xl:px-5">
        {platform === 'facebook' && <FacebookPreview title={title} caption={caption} mediaUrls={mediaUrls} />}
        {platform === 'instagram' && <InstagramPreview title={title} caption={caption} mediaUrls={mediaUrls} />}
        {platform === 'x' && <XPreview caption={caption} />}
        {platform === 'tiktok' && <TikTokPreview caption={caption} mediaUrls={mediaUrls} />}
        {platform === 'linkedin' && <LinkedInPreview title={title} caption={caption} mediaUrls={mediaUrls} />}
        {platform === 'threads' && <ThreadsPreview caption={caption} mediaUrls={mediaUrls} />}
      </div>
    </aside>
  )
}