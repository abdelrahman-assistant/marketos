'use client'

import { useState } from 'react'
import { InstagramPreview } from './previews/InstagramPreview'
import { FacebookPreview } from './previews/FacebookPreview'
import { XPreview } from './previews/XPreview'
import { TikTokPreview } from './previews/TikTokPreview'
import { LinkedInPreview } from './previews/LinkedInPreview'
import { ThreadsPreview } from './previews/ThreadsPreview'
import { PlatformGlyph, PLATFORM_ORDER, PLATFORM_BRANDS } from '@/components/platform-icons'
import { useI18n } from '@/components/I18nProvider'
import { Moon, Smartphone, Sun, Wifi, Battery, Sparkles } from 'lucide-react'

interface StudioPreviewPanelProps {
  platform: string
  onPlatformChange: (value: string) => void
  title: string
  caption: string
  mediaUrls: string[]
  selectedPlatforms?: string[]
  previewTheme?: 'light' | 'dark'
  onToggleTheme?: () => void
  brandName?: string
  brandHandle?: string
}

export function StudioPreviewPanel({
  platform,
  onPlatformChange,
  title,
  caption,
  mediaUrls,
  selectedPlatforms = [],
  previewTheme = 'dark',
  onToggleTheme,
  brandName = 'MarketOS',
  brandHandle = 'marketos',
}: StudioPreviewPanelProps) {
  const { t } = useI18n()
  const [deviceFrame, setDeviceFrame] = useState(true)

  const activeBrand = PLATFORM_BRANDS[platform as keyof typeof PLATFORM_BRANDS]

  return (
    <aside
      data-qa="preview-col"
      className="flex h-full w-full flex-col bg-[var(--color-surface-secondary)]/30 transition-colors"
    >
      {/* Top Preview Controls Bar */}
      <div className="shrink-0 border-b border-[var(--color-border)] bg-[var(--color-surface)]/70 px-4 py-2.5 backdrop-blur-sm xl:px-6">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--color-text-secondary)]">
              {t('Live Simulation')}
            </p>
            <span className="text-[11px] text-[var(--color-text-muted)]">
              · {activeBrand?.label ?? platform}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Toggle Device Frame */}
            <button
              type="button"
              onClick={() => setDeviceFrame(!deviceFrame)}
              className={`flex h-7 items-center gap-1.5 rounded-md px-2 text-[11px] font-medium transition-colors cursor-pointer ${
                deviceFrame
                  ? 'bg-[var(--color-primary-light)] text-[var(--color-primary)]'
                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]'
              }`}
              title={t('Toggle mobile device frame')}
            >
              <Smartphone className="h-3 w-3" />
              <span className="hidden sm:inline">{t('Phone Frame')}</span>
            </button>

            {/* Toggle Dark/Light Preview */}
            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-secondary)] transition-colors cursor-pointer"
                title={previewTheme === 'dark' ? t('Switch to Light Mode') : t('Switch to Dark Mode')}
              >
                {previewTheme === 'dark' ? (
                  <Sun className="h-3.5 w-3.5 text-amber-400" />
                ) : (
                  <Moon className="h-3.5 w-3.5" />
                )}
              </button>
            )}
          </div>
        </div>

        {/* Platform Tabs */}
        <div
          className="flex rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-1 shadow-xs"
          data-qa="preview-tabs"
        >
          {PLATFORM_ORDER.map((p) => {
            const active = platform === p
            const isSelected = selectedPlatforms.includes(p)
            const brand = PLATFORM_BRANDS[p]

            return (
              <button
                key={p}
                title={`${brand.label}${isSelected ? ' (Selected for publishing)' : ''}`}
                onClick={() => onPlatformChange(p)}
                aria-label={`Preview on ${brand.label}`}
                aria-pressed={active}
                className={`group relative flex h-8 flex-1 items-center justify-center rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  active
                    ? 'bg-[var(--color-primary-light)] text-[var(--color-primary)] shadow-xs'
                    : 'text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]'
                }`}
              >
                <PlatformGlyph platform={p} className="h-4 w-4" />
                {/* Blue dot if selected in post */}
                {isSelected && (
                  <span
                    className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full border border-[var(--color-surface)]"
                    style={{ backgroundColor: brand.accent }}
                  />
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* Main Preview Screen */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 scrollbar-thin">
        <div className="mx-auto flex max-w-[420px] flex-col items-center">
          {deviceFrame ? (
            /* Smartphone Shell Mockup */
            <div className="w-full rounded-[2.5rem] border-[6px] border-zinc-800/90 bg-black/95 p-2 shadow-2xl ring-1 ring-white/10 dark:border-zinc-800">
              {/* Phone Speaker & Camera Notch */}
              <div className="mx-auto mb-2 flex h-4 w-28 items-center justify-center rounded-full bg-zinc-900">
                <div className="h-2 w-2 rounded-full bg-zinc-800" />
                <div className="ml-2 h-1 w-8 rounded-full bg-zinc-800" />
              </div>

              {/* Status Bar */}
              <div className="flex items-center justify-between px-5 pb-2 text-[10px] font-semibold text-zinc-400">
                <span>9:41</span>
                <div className="flex items-center gap-1.5">
                  <Wifi className="h-3 w-3" />
                  <Battery className="h-3 w-3" />
                </div>
              </div>

              {/* Inner Screen Content */}
              <div className="overflow-hidden rounded-[2rem]">
                {platform === 'facebook' && (
                  <FacebookPreview
                    title={title}
                    caption={caption}
                    mediaUrls={mediaUrls}
                    theme={previewTheme}
                    brandName={brandName}
                  />
                )}
                {platform === 'instagram' && (
                  <InstagramPreview
                    title={title}
                    caption={caption}
                    mediaUrls={mediaUrls}
                    theme={previewTheme}
                    brandName={brandName}
                    brandHandle={brandHandle}
                  />
                )}
                {platform === 'x' && (
                  <XPreview
                    caption={caption}
                    mediaUrls={mediaUrls}
                    theme={previewTheme}
                    brandName={brandName}
                    brandHandle={brandHandle}
                  />
                )}
                {platform === 'tiktok' && (
                  <TikTokPreview
                    caption={caption}
                    mediaUrls={mediaUrls}
                    theme={previewTheme}
                    brandName={brandName}
                  />
                )}
                {platform === 'linkedin' && (
                  <LinkedInPreview
                    title={title}
                    caption={caption}
                    mediaUrls={mediaUrls}
                    theme={previewTheme}
                    brandName={brandName}
                  />
                )}
                {platform === 'threads' && (
                  <ThreadsPreview
                    caption={caption}
                    mediaUrls={mediaUrls}
                    theme={previewTheme}
                    brandName={brandName}
                    brandHandle={brandHandle}
                  />
                )}
              </div>

              {/* Home Indicator bar */}
              <div className="mx-auto mt-2 h-1 w-24 rounded-full bg-zinc-600/70" />
            </div>
          ) : (
            /* Flat Desktop Feed Card View */
            <div className="w-full">
              {platform === 'facebook' && (
                <FacebookPreview
                  title={title}
                  caption={caption}
                  mediaUrls={mediaUrls}
                  theme={previewTheme}
                  brandName={brandName}
                />
              )}
              {platform === 'instagram' && (
                <InstagramPreview
                  title={title}
                  caption={caption}
                  mediaUrls={mediaUrls}
                  theme={previewTheme}
                  brandName={brandName}
                  brandHandle={brandHandle}
                />
              )}
              {platform === 'x' && (
                <XPreview
                  caption={caption}
                  mediaUrls={mediaUrls}
                  theme={previewTheme}
                  brandName={brandName}
                  brandHandle={brandHandle}
                />
              )}
              {platform === 'tiktok' && (
                <TikTokPreview
                  caption={caption}
                  mediaUrls={mediaUrls}
                  theme={previewTheme}
                  brandName={brandName}
                />
              )}
              {platform === 'linkedin' && (
                <LinkedInPreview
                  title={title}
                  caption={caption}
                  mediaUrls={mediaUrls}
                  theme={previewTheme}
                  brandName={brandName}
                />
              )}
              {platform === 'threads' && (
                <ThreadsPreview
                  caption={caption}
                  mediaUrls={mediaUrls}
                  theme={previewTheme}
                  brandName={brandName}
                  brandHandle={brandHandle}
                />
              )}
            </div>
          )}

          {/* Quick Simulation hint */}
          <div className="mt-4 flex items-center gap-1.5 text-center text-[11px] text-[var(--color-text-muted)]">
            <Sparkles className="h-3.5 w-3.5 text-amber-500 shrink-0" />
            <span>{t('Simulated interactive preview with live reactions')}</span>
          </div>
        </div>
      </div>
    </aside>
  )
}
