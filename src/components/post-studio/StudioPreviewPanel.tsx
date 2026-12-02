'use client'

import { useState } from 'react'
import { InstagramPreview } from './previews/InstagramPreview'
import { FacebookPreview } from './previews/FacebookPreview'
import { XPreview } from './previews/XPreview'
import { TelegramPreview } from './previews/TelegramPreview'
import { TikTokPreview } from './previews/TikTokPreview'
import { LinkedInPreview } from './previews/LinkedInPreview'
import { ThreadsPreview } from './previews/ThreadsPreview'
import { BlueskyPreview } from './previews/BlueskyPreview'
import { MastodonPreview } from './previews/MastodonPreview'
import { SlackPreview } from './previews/SlackPreview'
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
  availablePlatforms?: string[]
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
  availablePlatforms,
  previewTheme = 'dark',
  onToggleTheme,
  brandName = 'MarketOS',
  brandHandle = 'marketos',
}: StudioPreviewPanelProps) {
  const { t } = useI18n()
  const [deviceFrame, setDeviceFrame] = useState(true)

  return (
    <aside
      data-qa="preview-col"
      className="flex h-full w-full flex-col border-l border-[var(--color-border)] bg-[var(--color-surface-secondary)]/20 transition-colors"
    >
      {/* ──────────────── Top Preview Header: Platform Tabs + Frame Toggle ──────────────── */}
      <div className="shrink-0 border-b border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Platform Tabs at Top */}
          <div
            className="flex flex-wrap items-center gap-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/60 p-0.5 shadow-xs"
            data-qa="preview-tabs"
          >
            {PLATFORM_ORDER.filter((p) => !availablePlatforms || availablePlatforms.includes(p)).map((p) => {
              const active = platform === p
              const isSelected = selectedPlatforms.includes(p)
              const brand = PLATFORM_BRANDS[p]

              return (
                <button
                  key={p}
                  type="button"
                  title={`${brand.label}${isSelected ? ' (Selected)' : ''}`}
                  onClick={() => onPlatformChange(p)}
                  aria-label={`Preview on ${brand.label}`}
                  aria-pressed={active}
                  className={`group relative flex h-7 items-center gap-1.5 rounded-[var(--radius-sm)] px-2.5 text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-[var(--color-surface)] text-[var(--color-text-primary)] shadow-xs font-bold'
                      : 'text-[var(--color-text-muted)] hover:bg-[var(--color-surface)]/60 hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  <PlatformGlyph platform={p} className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden sm:inline">{brand.label}</span>
                  {isSelected && (
                    <span
                      className="h-1.5 w-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: brand.accent }}
                    />
                  )}
                </button>
              )
            })}
          </div>

          {/* Right Controls: Phone Frame Toggle & Light/Dark Preview */}
          <div className="flex items-center gap-1.5 ml-auto">
            <button
              type="button"
              onClick={() => setDeviceFrame(!deviceFrame)}
              className={`flex h-7 items-center gap-1.5 rounded-[var(--radius-sm)] border px-2 text-xs font-semibold transition-colors cursor-pointer ${
                deviceFrame
                  ? 'border-[var(--color-primary)]/40 bg-[var(--color-primary-light)] text-[var(--color-primary)]'
                  : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
              }`}
              title={t('Toggle phone frame')}
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span>{t('Phone Frame')}</span>
            </button>

            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-colors cursor-pointer"
                title={previewTheme === 'dark' ? t('Switch preview to Light') : t('Switch preview to Dark')}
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
      </div>

      {/* ──────────────── Main Preview Simulation (Scrollable inside) ──────────────── */}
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
                {(platform === 'x' || platform === 'discord') && (
                  <XPreview
                    caption={caption}
                    mediaUrls={mediaUrls}
                    theme={previewTheme}
                    brandName={brandName}
                    brandHandle={brandHandle}
                  />
                )}
                {platform === 'bluesky' && (
                  <BlueskyPreview
                    caption={caption}
                    mediaUrls={mediaUrls}
                    theme={previewTheme}
                    brandName={brandName}
                    brandHandle={brandHandle}
                  />
                )}
                {platform === 'mastodon' && (
                  <MastodonPreview
                    caption={caption}
                    mediaUrls={mediaUrls}
                    theme={previewTheme}
                    brandName={brandName}
                    brandHandle={brandHandle}
                  />
                )}
                {platform === 'telegram' && (
                  <TelegramPreview caption={caption} mediaUrls={mediaUrls} theme={previewTheme} brandName={brandName} />
                )}
                {platform === 'telegram' && (
                <TelegramPreview caption={caption} mediaUrls={mediaUrls} theme={previewTheme} brandName={brandName} />
              )}
              {platform === 'slack' && (
                  <SlackPreview
                    caption={caption}
                    mediaUrls={mediaUrls}
                    theme={previewTheme}
                    brandName={brandName}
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
                {(platform === 'linkedin' || platform === 'linkedin_page') && (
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
              {(platform === 'x' || platform === 'discord') && (
                <XPreview
                  caption={caption}
                  mediaUrls={mediaUrls}
                  theme={previewTheme}
                  brandName={brandName}
                  brandHandle={brandHandle}
                />
              )}
              {platform === 'bluesky' && (
                <BlueskyPreview
                  caption={caption}
                  mediaUrls={mediaUrls}
                  theme={previewTheme}
                  brandName={brandName}
                  brandHandle={brandHandle}
                />
              )}
              {platform === 'mastodon' && (
                <MastodonPreview
                  caption={caption}
                  mediaUrls={mediaUrls}
                  theme={previewTheme}
                  brandName={brandName}
                  brandHandle={brandHandle}
                />
              )}
              {platform === 'slack' && (
                <SlackPreview
                  caption={caption}
                  mediaUrls={mediaUrls}
                  theme={previewTheme}
                  brandName={brandName}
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
              {(platform === 'linkedin' || platform === 'linkedin_page') && (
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

          {/* Subtle Simulation note */}
          <div className="mt-4 flex items-center gap-1.5 text-center text-[11px] text-[var(--color-text-muted)]">
            <Sparkles className="h-3.5 w-3.5 text-amber-500 shrink-0" />
            <span>{t('Simulated interactive preview with live reactions')}</span>
          </div>
        </div>
      </div>
    </aside>
  )
}
