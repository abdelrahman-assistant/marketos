'use client'

import { SlidersHorizontal } from 'lucide-react'
import { useI18n } from '@/components/I18nProvider'
import { PlatformTile, PLATFORM_BRANDS } from '@/components/platform-icons'
import { CoverPicker } from './CoverPicker'
import { ChannelTimeField } from './ChannelTimeField'
import type { MediaInfo } from './useMediaInfo'
import { PLATFORM_SETTINGS, FIRST_COMMENT_PLATFORMS, type SettingValue } from '@/lib/platform-settings'
import type { PlatformOption, Content } from '@/types'

const inputCls = 'h-10 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-page)] px-3 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)] disabled:opacity-60'

/** Settings that only exist for the channel being edited (privacy, collaborators, tags, first comment). */
export function PlatformSettingsCard({ platform, option, hasVideo, hasMedia, videoUrl, videoInfo, disabled, onSetting, onFirstComment, timezone, onScheduledAt }: {
  videoUrl?: string
  videoInfo?: MediaInfo
  platform: string
  option?: PlatformOption
  hasVideo: boolean
  hasMedia: boolean
  disabled?: boolean
  onSetting: (key: string, value: SettingValue | null) => void
  onFirstComment: (value: string) => void
  timezone: string
  onScheduledAt: (iso: string | null) => void
}) {
  const { t } = useI18n()
  const brand = PLATFORM_BRANDS[platform as Content['platform']]
  const COVER_KEY: Record<string, string> = { instagram: 'coverOffset', tiktok: 'coverTimestamp' }
  const coverKey = COVER_KEY[platform]
  const fields = (PLATFORM_SETTINGS[platform] ?? []).filter((f) => (f.media !== 'video' || hasVideo) && !(videoUrl && f.key === coverKey))
  const canComment = FIRST_COMMENT_PLATFORMS.includes(platform)
  const s = option?.settings ?? {}
  return (
    <section data-qa="platform-settings" className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-xs">
      <h2 className="mb-1 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
        <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--color-primary)]" />
        <span>{t('Channel settings')}</span>
        <span className="flex items-center gap-1.5 normal-case tracking-normal text-[var(--color-text-primary)]"><PlatformTile platform={platform as Content['platform']} className="h-4 w-4 rounded-[4px]" />{brand?.label ?? platform}</span>
      </h2>
      <p className="mb-4 text-xs text-[var(--color-text-muted)]">{t('These settings apply to this channel only.')}</p>
      <ChannelTimeField value={option?.scheduledAt ?? null} onChange={onScheduledAt} timezone={timezone} disabled={disabled} />
      {fields.length === 0 && !canComment ? (
        <p className="text-sm text-[var(--color-text-secondary)]">{t('This channel has no extra settings.')}</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map((f) => {
            const v = s[f.key]
            if (f.kind === 'bool') {
              return (
                <label key={f.key} className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-page)] px-3 py-2.5 text-sm text-[var(--color-text-primary)]">
                  <input type="checkbox" checked={v === true} disabled={disabled} onChange={(e) => onSetting(f.key, e.target.checked ? true : null)} className="h-4 w-4 accent-[var(--color-primary)]" data-qa={`setting-${f.key}`} />
                  <span>{t(f.label)}</span>
                </label>
              )
            }
            return (
              <label key={f.key} className="block">
                <span className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">{t(f.label)}</span>
                {f.kind === 'select' ? (
                  <select value={typeof v === 'string' ? v : ''} disabled={disabled} onChange={(e) => onSetting(f.key, e.target.value || null)} className={inputCls} data-qa={`setting-${f.key}`}>
                    <option value="">{t('Choose')}</option>
                    {f.options?.map(([val, label]) => <option key={val} value={val}>{t(label)}</option>)}
                  </select>
                ) : f.kind === 'number' ? (
                  <input type="number" min={0} value={typeof v === 'number' ? v : ''} disabled={disabled} onChange={(e) => onSetting(f.key, e.target.value === '' ? null : Number(e.target.value))} className={inputCls} data-qa={`setting-${f.key}`} />
                ) : (
                  <input type="text" dir="auto" maxLength={f.max} value={typeof v === 'string' ? v : ''} placeholder={f.placeholder} disabled={disabled} onChange={(e) => onSetting(f.key, e.target.value || null)} className={inputCls} data-qa={`setting-${f.key}`} />
                )}
                {f.hint && <span className="mt-1 block text-[11px] text-[var(--color-text-muted)]">{t(f.hint)}</span>}
              </label>
            )
          })}
          {videoUrl && coverKey && <CoverPicker url={videoUrl} duration={videoInfo?.duration} valueMs={typeof s[coverKey] === 'number' ? (s[coverKey] as number) : undefined} disabled={disabled} onChange={(ms) => onSetting(coverKey, ms)} />}
          {canComment && (
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">{t('First comment for this channel')}</span>
              <textarea rows={2} dir="auto" maxLength={1000} value={option?.firstComment ?? ''} disabled={disabled} onChange={(e) => onFirstComment(e.target.value)} placeholder={t('Leave empty to use the shared first comment')} className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-page)] px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]" data-qa="setting-firstComment" />
            </label>
          )}
        </div>
      )}
      {platform === 'tiktok' && !hasMedia && <p className="mt-3 text-xs text-[var(--color-text-muted)]">{t('TikTok needs a video or photos.')}</p>}
    </section>
  )
}
