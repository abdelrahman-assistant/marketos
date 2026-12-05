'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, ExternalLink, FileText, ImageOff, Loader2, Play, RefreshCw } from 'lucide-react'
import { PlatformTile } from '@/components/platform-icons'
import { useI18n } from '@/components/I18nProvider'
import { getMyPostMetrics, getMyPosts, type MyPost, type MyPosts } from '@/lib/actions/myposts'

const LABELS: Record<string, string> = { views: 'Views', impressions: 'Impressions', reach: 'Reach', likes: 'Likes', comments: 'Comments', shares: 'Shares', saves: 'Saves' }
const NAMES: Record<string, string> = { instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', linkedin: 'LinkedIn', x: 'X', threads: 'Threads', youtube: 'YouTube', pinterest: 'Pinterest', bluesky: 'Bluesky', reddit: 'Reddit' }
const KINDS: Record<string, string> = { IMAGE: 'Image', VIDEO: 'Video', CAROUSEL_ALBUM: 'Carousel', TEXT: 'Text post' }
const STYLE = `@keyframes mos-card{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}.mos-card{animation:mos-card .4s ease both}@media (prefers-reduced-motion:reduce){.mos-card{animation:none}}`

function PostCard({ workspaceId, p, i }: { workspaceId: string; p: MyPost; i: number }) {
  const { t, lang } = useI18n()
  const locale = lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en'
  const [m, setM] = useState<Record<string, number> | null | undefined>(undefined)
  const [busy, setBusy] = useState(false)
  const [imgOk, setImgOk] = useState(true)
  const nf = new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 })
  const load = async () => {
    setBusy(true)
    try { setM((await getMyPostMetrics(workspaceId, p.platform, p.id)).metrics) } catch { setM(null) } finally { setBusy(false) }
  }
  const cover = !!p.thumb && imgOk
  const shown = m ? Object.entries(LABELS).filter(([k]) => typeof m[k] === 'number').slice(0, 4) : []
  return (
    <li className="mos-card flex flex-col overflow-hidden rounded-[18px] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-shadow hover:shadow-md" style={{ animationDelay: `${Math.min(i, 12) * 35}ms` }} data-qa="my-post">
      <div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden bg-[var(--color-surface-secondary)]">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.thumb as string} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setImgOk(false)} className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-[var(--color-text-muted)]">{p.kind === 'TEXT' ? <FileText className="h-7 w-7 opacity-50" /> : <ImageOff className="h-6 w-6 opacity-50" />}</div>
        )}
        <div className="absolute start-3 top-3 h-8 w-8 overflow-hidden rounded-lg shadow"><PlatformTile platform={p.platform} className="h-8 w-8 rounded-lg" /></div>
        {p.kind && KINDS[p.kind] && <span className="absolute bottom-3 start-3 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-medium text-white" data-qa="post-kind">{t(KINDS[p.kind])}</span>}
        {p.kind === 'VIDEO' && <span className="absolute bottom-3 end-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white"><Play className="h-3.5 w-3.5 fill-current" /></span>}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex h-4 items-center justify-between gap-2 text-xs text-[var(--color-text-muted)]">
          <span className="font-medium text-[var(--color-text-secondary)]">{NAMES[p.platform] ?? p.platform}</span>
          <span dir="ltr">{p.at ? new Date(p.at).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' }) : ''}</span>
        </div>
        <p className="line-clamp-2 h-[2.8rem] text-start text-sm leading-[1.4rem] text-[var(--color-text-primary)]" dir="auto">{p.caption || t('(no caption)')}</p>
        <div className="flex h-11 items-center gap-2">
          {m === undefined ? (
            <button type="button" onClick={() => void load()} disabled={busy} className="flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[var(--color-border)] px-3 text-xs font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] disabled:opacity-60" data-qa="my-post-numbers">
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}{t('Show numbers')}
            </button>
          ) : shown.length > 0 ? (
            <dl className="grid h-11 flex-1 grid-cols-4 gap-1.5" data-qa="my-post-metrics">
              {shown.map(([k, label]) => (
                <div key={k} className="flex min-w-0 flex-col items-center justify-center rounded-xl bg-[var(--color-surface-secondary)] px-1">
                  <dd className="text-sm font-semibold leading-4 tabular-nums text-[var(--color-text-primary)]" dir="ltr">{nf.format((m as Record<string, number>)[k])}</dd>
                  <dt className="w-full truncate text-center text-[10px] leading-3 text-[var(--color-text-muted)]">{t(label)}</dt>
                </div>
              ))}
            </dl>
          ) : (
            <p className="flex-1 text-center text-xs text-[var(--color-text-secondary)]">{t('No numbers yet for this post.')}</p>
          )}
          {p.url && (
            <a href={p.url} target="_blank" rel="noopener noreferrer" aria-label={t('Open the post')} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]">
              <ExternalLink className="h-4 w-4" />
            </a>
          )}
        </div>
      </div>
    </li>
  )
}

/** The account's own posts on every connected channel, including ones made outside MarketOS. Paged on the server. */
export function MyPostsSection({ workspaceId }: { workspaceId: string }) {
  const { t, lang } = useI18n()
  const [data, setData] = useState<MyPosts | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(false)
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(12)
  const [plat, setPlat] = useState<string>('')
  const [known, setKnown] = useState<string[]>([])
  const seq = useRef(0)
  const top = useRef<HTMLElement>(null)

  const load = useCallback(async (pg: number, sz: number, pl: string, refresh?: boolean) => {
    const my = ++seq.current
    setBusy(true)
    setErr(false)
    try {
      const d = await getMyPosts(workspaceId, refresh, pg, sz, pl || undefined)
      if (my !== seq.current) return
      setData(d)
      if (d.platforms.length) setKnown(d.platforms)
    } catch { if (my === seq.current) setErr(true) } finally { if (my === seq.current) setBusy(false) }
  }, [workspaceId])

  useEffect(() => { void Promise.resolve().then(() => load(0, 12, '')) }, [load])

  const go = (pg: number, sz = size, pl = plat, refresh?: boolean) => {
    setPage(pg); setSize(sz); setPlat(pl)
    void load(pg, sz, pl, refresh)
    top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  if (data && !data.available) return null
  const chip = (k: string, label: string) => (
    <button key={k || 'all'} type="button" onClick={() => go(0, size, k)} aria-pressed={plat === k} data-qa={`posts-filter-${k || 'all'}`} className={`flex h-9 cursor-pointer items-center gap-2 rounded-full px-3.5 text-sm font-medium transition-colors ${plat === k ? 'bg-[var(--color-primary)] text-white' : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]'}`}>
      {k && <PlatformTile platform={k} className="h-5 w-5 rounded-md" />}{label}
    </button>
  )
  return (
    <section ref={top} className="mt-8 scroll-mt-4" data-qa="my-posts">
      <style>{STYLE}</style>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[var(--color-text-primary)]">{t('My posts on the platforms')}</h2>
          <p className="text-xs text-[var(--color-text-muted)]">{t('The latest posts on your connected channels, also the ones you posted directly in the apps.')}</p>
        </div>
        <button type="button" onClick={() => go(0, size, plat, true)} disabled={busy} className="flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-full border border-[var(--color-border)] px-3 text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] disabled:opacity-60" data-qa="my-posts-refresh">
          <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />{t('Refresh')}
        </button>
      </div>
      {known.length > 1 && (
        <div className="mb-4 flex flex-wrap items-center gap-1 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] p-1 w-fit max-w-full" role="group" aria-label={t('Channel')}>
          {chip('', t('All channels'))}
          {known.map((k) => chip(k, NAMES[k] ?? k))}
        </div>
      )}
      {err && <p className="mb-2 text-xs text-[var(--color-danger,#c0392b)]">{t('Could not load your posts')}</p>}
      {!data && busy && <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin text-[var(--color-text-muted)]" /></div>}
      {data && data.posts.length === 0 && <p className="rounded-[16px] border border-dashed border-[var(--color-border)] p-6 text-center text-sm text-[var(--color-text-secondary)]">{t('No posts found on your connected channels yet.')}</p>}
      {data && data.posts.length > 0 && (
        <ul className={`grid gap-4 transition-opacity sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 ${busy ? 'opacity-60' : ''}`}>
          {data.posts.map((p, i) => <PostCard key={`${p.platform}:${p.id}`} workspaceId={workspaceId} p={p} i={i} />)}
        </ul>
      )}
      {data && (data.page > 0 || data.hasMore) && (
        <nav className="mt-5 flex flex-wrap items-center justify-between gap-3" aria-label={t('Pages')} data-qa="posts-pager">
          <label className="flex items-center gap-2 text-xs text-[var(--color-text-muted)]">
            {t('Per page')}
            <select value={size} onChange={(e) => go(0, Number(e.target.value))} className="h-9 cursor-pointer rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm text-[var(--color-text-primary)]" data-qa="posts-size">
              {[12, 24, 30].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => go(page - 1)} disabled={busy || page === 0} className="flex h-9 cursor-pointer items-center gap-1 rounded-full border border-[var(--color-border)] px-3 text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] disabled:cursor-not-allowed disabled:opacity-40" data-qa="posts-prev">
              <ChevronLeft className="h-4 w-4 rtl:rotate-180" />{t('Previous')}
            </button>
            <span className="min-w-[4.5rem] text-center text-sm font-medium text-[var(--color-text-primary)]" data-qa="posts-page">{t('Page')} {new Intl.NumberFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en').format(data.page + 1)}</span>
            <button type="button" onClick={() => go(page + 1)} disabled={busy || !data.hasMore} className="flex h-9 cursor-pointer items-center gap-1 rounded-full border border-[var(--color-border)] px-3 text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] disabled:cursor-not-allowed disabled:opacity-40" data-qa="posts-next">
              {t('Next')}<ChevronRight className="h-4 w-4 rtl:rotate-180" />
            </button>
          </div>
        </nav>
      )}
      {data && data.errors.length > 0 && <p className="mt-2 text-xs text-[var(--color-text-muted)]">{t('Some channels could not be read right now.')}</p>}
    </section>
  )
}
