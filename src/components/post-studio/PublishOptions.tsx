'use client'

import { useI18n } from '@/components/I18nProvider'

export type PublishOpts = { firstComment: string; story: boolean }

const FIRST_COMMENT_NETWORKS = ['instagram', 'facebook', 'threads', 'bluesky', 'reddit', 'x', 'youtube', 'linkedin']

/** Extra publishing options: a first comment and Instagram/Facebook Story. */
export function PublishOptions({ value, onChange, platforms, hasMedia, disabled }: { value: PublishOpts; onChange: (v: PublishOpts) => void; platforms: string[]; hasMedia: boolean; disabled?: boolean }) {
  const { t } = useI18n()
  const commentNets = platforms.filter((p) => FIRST_COMMENT_NETWORKS.includes(p))
  const storyNets = platforms.filter((p) => p === 'instagram' || p === 'facebook')
  if (!commentNets.length && !storyNets.length) return null
  return (
    <div className="mx-auto mb-3 w-full max-w-3xl rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3" data-qa="publish-options">
      <p className="mb-2 text-sm font-semibold text-[var(--color-text-primary)]">{t('Publishing options')}</p>
      {commentNets.length > 0 && (
        <label className="block">
          <span className="text-xs text-[var(--color-text-secondary)]">{t('First comment (posted right after publishing)')}</span>
          <textarea
            value={value.firstComment}
            onChange={(e) => onChange({ ...value, firstComment: e.target.value })}
            maxLength={1000}
            rows={2}
            dir="auto"
            disabled={disabled}
            placeholder={t('For example hashtags or a link')}
            className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-page)] px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]"
            data-qa="first-comment"
          />
        </label>
      )}
      {storyNets.length > 0 && (
        <label className="mt-2 flex cursor-pointer items-center gap-2 text-sm text-[var(--color-text-primary)]">
          <input type="checkbox" checked={value.story} disabled={disabled || !hasMedia} onChange={(e) => onChange({ ...value, story: e.target.checked })} className="h-4 w-4 accent-[var(--color-primary)]" data-qa="story-toggle" />
          {t('Publish as a Story on Instagram and Facebook')}
          {!hasMedia && <span className="text-xs text-[var(--color-text-secondary)]">({t('add a photo or video first')})</span>}
        </label>
      )}
    </div>
  )
}
