'use client'

import { useEffect, useState } from 'react'
import { ExternalLink, Loader2, RefreshCw } from 'lucide-react'
import { PlatformTile } from '@/components/platform-icons'
import { useI18n } from '@/components/I18nProvider'
import { getMyPostMetrics, getMyPosts, type MyPost, type MyPosts } from '@/lib/actions/myposts'

const LABELS: Record<string, string> = { views: 'Views', impressions: 'Impressions', reach: 'Reach', likes: 'Likes', comments: 'Comments', shares: 'Shares', saves: 'Saves' }

function PostRow({ workspaceId, p }: { workspaceId: string; p: MyPost }) {
  const { t, lang } = useI18n()
  const locale = lang
  const [m, setM] = useState<Record<string, number> | null | undefined>(undefined)
  const [busy, setBusy] = useState(false)
  const nf = new Intl.NumberFormat(locale === 'ar' ? 'ar-EG' : 'en')
  const load = async () => {
    setBusy(true)
    try { setM((await getMyPostMetrics(workspaceId, p.platform, p.id)).metrics) } catch { setM(null) } finally { setBusy(false) }
  }
  const shown = m ? Object.entries(LABELS).filter(([k]) => typeof m[k] === 'number') : []
  return (
    <li className="flex flex-wrap items-center gap-3 px-4 py-3" data-qa="my-post">
      <PlatformTile platform={p.platform} className="h-8 w-8 rounded-lg" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm text-[var(--color-text-primary)]" dir="auto">{p.caption || t('(no caption)')}</p>
        <p className="text-xs text-[var(--color-text-muted)]" dir="ltr">{p.at ? new Date(p.at).toLocaleString(locale === 'ar' ? 'ar-EG' : 'en') : ''}</p>
        {m === null && <p className="mt-1 text-xs text-[var(--color-text-secondary)]">{t('No numbers yet for this post.')}</p>}
        {shown.length > 0 && (
          <dl className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs">
            {shown.map(([k, label]) => (
              <div key={k} className="flex gap-1"><dt className="text-[var(--color-text-muted)]">{t(label)}</dt><dd className="font-semibold tabular-nums text-[var(--color-text-primary)]" dir="ltr">{nf.format((m as Record<string, number>)[k])}</dd></div>
            ))}
          </dl>
        )}
      </div>
      {m === undefined && (
        <button type="button" onClick={() => void load()} disabled={busy} className="flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--color-border)] px-3 text-xs font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] disabled:opacity-60" data-qa="my-post-numbers">
          {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}{t('Show numbers')}
        </button>
      )}
      {p.url && (
        <a href={p.url} target="_blank" rel="noopener noreferrer" aria-label={t('Open the post')} className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]">
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      )}
    </li>
  )
}

/** The latest posts of every connected channel, including ones made outside MarketOS. */
export function MyPostsSection({ workspaceId }: { workspaceId: string }) {
  const { t } = useI18n()
  const [data, setData] = useState<MyPosts | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const load = async (refresh?: boolean) => {
    setBusy(true)
    setErr('')
    try { setData(await getMyPosts(workspaceId, refresh)) } catch (e) { setErr(e instanceof Error ? e.message : t('Could not load your posts')) } finally { setBusy(false) }
  }
  useEffect(() => {
    let live = true
    getMyPosts(workspaceId).then((d) => { if (live) setData(d) }).catch(() => { if (live) setErr('load') })
    return () => { live = false }
  }, [workspaceId])
  if (data && !data.available) return null
  return (
    <section className="mt-8" data-qa="my-posts">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[var(--color-text-primary)]">{t('My posts on the platforms')}</h2>
          <p className="text-xs text-[var(--color-text-muted)]">{t('The latest posts on your connected channels, also the ones you posted directly in the apps.')}</p>
        </div>
        <button type="button" onClick={() => void load(true)} disabled={busy} className="flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-full border border-[var(--color-border)] px-3 text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] disabled:opacity-60" data-qa="my-posts-refresh">
          <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />{t('Refresh')}
        </button>
      </div>
      {err && <p className="mb-2 text-xs text-[var(--color-danger,#c0392b)]">{t('Could not load your posts')}</p>}
      {!data && busy && <div className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin text-[var(--color-text-muted)]" /></div>}
      {data && data.posts.length === 0 && <p className="rounded-[16px] border border-dashed border-[var(--color-border)] p-6 text-center text-sm text-[var(--color-text-secondary)]">{t('No posts found on your connected channels yet.')}</p>}
      {data && data.posts.length > 0 && (
        <ul className="divide-y divide-[var(--color-border)] overflow-hidden rounded-[16px] border border-[var(--color-border)] bg-[var(--color-surface)]">
          {data.posts.map((p) => <PostRow key={`${p.platform}:${p.id}`} workspaceId={workspaceId} p={p} />)}
        </ul>
      )}
      {data && data.errors.length > 0 && <p className="mt-2 text-xs text-[var(--color-text-muted)]">{t('Some channels could not be read right now.')}</p>}
    </section>
  )
}
