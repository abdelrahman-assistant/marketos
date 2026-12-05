'use client'

import Link from 'next/link'
import { useState } from 'react'
import { BarChart3, ExternalLink, Loader2, Plug, RefreshCw } from 'lucide-react'
import { PlatformTile } from '@/components/platform-icons'
import { useI18n } from '@/components/I18nProvider'
import { AnalyticsDashboard } from './AnalyticsDashboard'
import { AudienceSection } from './AudienceSection'
import { MyPostsSection } from './MyPostsSection'
import { getWorkspaceAnalytics, type WorkspaceAnalytics } from '@/lib/actions/analytics'

const NAMES: Record<string, string> = {
  instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', linkedin: 'LinkedIn', x: 'X', threads: 'Threads', youtube: 'YouTube',
  pinterest: 'Pinterest', bluesky: 'Bluesky', telegram: 'Telegram', mastodon: 'Mastodon', reddit: 'Reddit',
}

export function AnalyticsView({ workspaceId, initial }: { workspaceId: string; initial: WorkspaceAnalytics | null }) {
  const { t, lang } = useI18n()
  const [data, setData] = useState<WorkspaceAnalytics | null>(initial)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const nf = new Intl.NumberFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US', { notation: 'compact', maximumFractionDigits: 1 })
  const fmt = (n?: number | null) => (typeof n === 'number' ? nf.format(n) : '-')

  const refresh = async () => {
    setBusy(true)
    setErr('')
    try {
      setData(await getWorkspaceAnalytics(workspaceId, true))
    } catch {
      setErr(t('Could not load the numbers. Try again in a minute.'))
    }
    setBusy(false)
  }

  const header = (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]"><BarChart3 className="h-5 w-5" /></span>
        <div>
          <h1 className="text-xl font-bold text-[var(--color-text-primary)]">{t('Analytics')}</h1>
          <p className="text-sm text-[var(--color-text-secondary)]">{t('How your channels and posts are doing')}</p>
        </div>
      </div>
      <button type="button" onClick={() => void refresh()} disabled={busy} data-qa="analytics-refresh" className="flex h-10 cursor-pointer items-center gap-2 rounded-full border border-[var(--color-border)] px-4 text-sm font-medium text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface-secondary)] disabled:cursor-not-allowed disabled:opacity-60">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
        {t('Refresh')}
      </button>
    </div>
  )

  if (!data || !data.available) {
    const none = data?.reason === 'no_channels'
    return (
      <div className="mx-auto w-full max-w-5xl">
        {header}
        <div className="rounded-[16px] border border-dashed border-[var(--color-border)] p-10 text-center" data-qa="analytics-empty">
          <Plug className="mx-auto h-8 w-8 text-[var(--color-text-muted)]" />
          <p className="mt-3 text-base font-semibold text-[var(--color-text-primary)]">
            {none ? t('No channel connected yet') : data?.reason === 'provider_error' ? t('Numbers are not available right now') : t('Analytics are not switched on yet')}
          </p>
          <p className="mx-auto mt-1 max-w-md text-sm text-[var(--color-text-secondary)]">
            {none ? t('Connect a channel and your followers, views and post results show up here.') : t('Try again in a few minutes.')}
          </p>
          {none && (
            <Link href={`/workspace/${workspaceId}/connect`} className="mt-5 inline-flex h-10 items-center rounded-full bg-[var(--color-primary)] px-5 text-sm font-semibold text-white">{t('Connect a channel')}</Link>
          )}
        </div>
        {err && <p role="alert" className="mt-3 text-sm text-[var(--color-danger)]">{err}</p>}
      </div>
    )
  }

  const when = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '')

  return (
    <div className="w-full">
      {header}
      <AnalyticsDashboard workspaceId={workspaceId} data={data} />

      <AudienceSection workspaceId={workspaceId} />

      <MyPostsSection workspaceId={workspaceId} />

      <h2 className="mb-3 mt-8 text-base font-semibold text-[var(--color-text-primary)]">{t('Recent posts')}</h2>
      {data.posts.length === 0 ? (
        <p className="rounded-[16px] border border-dashed border-[var(--color-border)] p-6 text-center text-sm text-[var(--color-text-secondary)]" data-qa="analytics-no-posts">{t('Posts you publish from MarketOS show their results here.')}</p>
      ) : (
        <ul className="divide-y divide-[var(--color-border)] overflow-hidden rounded-[16px] border border-[var(--color-border)] bg-[var(--color-surface)]" data-qa="analytics-posts">
          {data.posts.map((p) => (
            <li key={p.jobId} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <PlatformTile platform={p.platform} className="h-8 w-8 rounded-lg" />
              <div className="min-w-0 flex-1 basis-48">
                <p className="truncate text-sm font-medium text-[var(--color-text-primary)]">{p.title}</p>
                <p className="text-xs text-[var(--color-text-muted)]">{when(p.publishedAt)}</p>
              </div>
              {p.metrics ? (
                <div className="flex gap-4 text-center text-xs tabular-nums">
                  {([['views', t('Views')], ['likes', t('Likes')], ['comments', t('Comments')], ['shares', t('Shares')]] as const).map(([k, label]) => (
                    <div key={k}><p className="font-bold text-[var(--color-text-primary)]">{fmt(p.metrics?.[k])}</p><p className="text-[var(--color-text-secondary)]">{label}</p></div>
                  ))}
                </div>
              ) : (
                <span className="text-xs text-[var(--color-text-muted)]">{t('Numbers appear a few hours after publishing')}</span>
              )}
              {p.url && (
                <a href={p.url} target="_blank" rel="noopener noreferrer" aria-label={t('Open the post')} className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]"><ExternalLink className="h-4 w-4" /></a>
              )}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 text-xs text-[var(--color-text-muted)]">{t('Updated')} {new Date(data.fetchedAt).toLocaleTimeString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { hour: '2-digit', minute: '2-digit' })}. {t('Numbers are cached for 15 minutes.')}</p>
      {err && <p role="alert" className="mt-3 text-sm text-[var(--color-danger)]">{err}</p>}
    </div>
  )
}
