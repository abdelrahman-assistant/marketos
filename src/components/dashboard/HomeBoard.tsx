'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import { BarChart3, CalendarClock, Eye, FileText, Globe2, Lightbulb, MapPin, Send, Users } from 'lucide-react'
import { PlatformTile } from '@/components/platform-icons'
import { useI18n } from '@/components/I18nProvider'
import { STYLE, Spark, followerSeries, sumSeries } from '@/components/analytics/AnalyticsDashboard'
import { getWorkspaceAnalytics, type WorkspaceAnalytics } from '@/lib/actions/analytics'
import { getWorkspaceAudience, type WorkspaceAudience } from '@/lib/actions/audience'
import type { DashboardData } from '@/lib/actions/dashboard'

type Pt = { date: string; value: number }
type Tab = 'posts' | 'published' | 'reach' | 'followers'

const NAMES: Record<string, string> = { instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', linkedin: 'LinkedIn', x: 'X', threads: 'Threads', youtube: 'YouTube', pinterest: 'Pinterest', bluesky: 'Bluesky', telegram: 'Telegram' }
const COLORS = ['#3b82f6', '#a855f7', '#ec4899', '#f59e0b', '#10b981', '#06b6d4']
const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Count timestamps per local day for the last `n` days ending today. */
function daily(ts: string[], today: Date, n: number): Pt[] {
  const m = new Map<string, number>()
  for (const t of ts) { const k = dayKey(new Date(t)); m.set(k, (m.get(k) ?? 0) + 1) }
  const out: Pt[] = []
  for (let i = n - 1; i >= 0; i--) { const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i); const k = dayKey(d); out.push({ date: k, value: m.get(k) ?? 0 }) }
  return out
}
const sum = (p: Pt[]) => p.reduce((n, x) => n + x.value, 0)

function Delta({ cur, prev, note }: { cur: number; prev: number; note: string }) {
  if (cur === 0 && prev === 0) return <span className="text-xs text-[var(--color-text-muted)]">— 0%</span>
  if (prev === 0) return <span className="text-xs font-semibold text-emerald-500">▲ +{cur}</span>
  const pct = Math.round(((cur - prev) / prev) * 100)
  if (pct === 0) return <span className="text-xs text-[var(--color-text-muted)]" title={note}>— 0%</span>
  return <span className={`text-xs font-semibold ${pct > 0 ? 'text-emerald-500' : 'text-red-500'}`} title={note}>{pct > 0 ? '▲ +' : '▼ '}{pct}%</span>
}

function LineChart({ points, color, loc, label }: { points: Pt[]; color: string; loc: string; label: string }) {
  const [hover, setHover] = useState<number | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const W = 700, H = 230, L = 34, R = 12, T = 12, B = 26
  if (points.length < 2) return null
  const vals = points.map((p) => p.value)
  const max = Math.max(...vals, 1)
  const top = max <= 4 ? 4 : Math.ceil(max / 4) * 4
  const x = (i: number) => L + (i / (points.length - 1)) * (W - L - R)
  const y = (v: number) => T + (1 - v / top) * (H - T - B)
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ')
  const area = `${line} L${x(points.length - 1)},${H - B} L${x(0)},${H - B} Z`
  const nf = new Intl.NumberFormat(loc, { notation: 'compact', maximumFractionDigits: 1 })
  const fd = (s: string) => new Date(s + 'T12:00:00').toLocaleDateString(loc, { month: 'short', day: 'numeric' })
  const onMove = (e: React.PointerEvent) => {
    const r = ref.current?.getBoundingClientRect()
    if (!r) return
    const rel = ((e.clientX - r.left) / r.width) * W
    setHover(Math.max(0, Math.min(points.length - 1, Math.round(((rel - L) / (W - L - R)) * (points.length - 1)))))
  }
  const ticks = [0, 1, 2, 3, 4].map((k) => (top / 4) * k)
  const hp = hover !== null ? points[hover] : null
  return (
    <div ref={ref} className="relative" onPointerMove={onMove} onPointerLeave={() => setHover(null)} data-qa="home-chart">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={label}>
        <defs><linearGradient id="hg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".28" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
        {ticks.map((v) => (<g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="currentColor" opacity=".1" /><text x={L - 6} y={y(v) + 4} textAnchor="end" fontSize="11" fill="currentColor" opacity=".55">{nf.format(v)}</text></g>))}
        <path d={area} fill="url(#hg)" className="mos-rise" />
        <path d={line} pathLength={1} className="mos-draw" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {[0, Math.floor((points.length - 1) / 2), points.length - 1].map((i) => (<text key={i} x={x(i)} y={H - 6} textAnchor={i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'middle'} fontSize="11" fill="currentColor" opacity=".55">{fd(points[i].date)}</text>))}
        {hover !== null && hp && (<g><line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} stroke={color} opacity=".4" strokeDasharray="3 3" /><circle cx={x(hover)} cy={y(hp.value)} r="5" fill="var(--color-surface)" stroke={color} strokeWidth="2.5" /></g>)}
      </svg>
      {hover !== null && hp && (
        <div className="pointer-events-none absolute z-10 -translate-x-1/2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs shadow-lg" style={{ left: `${(x(hover) / W) * 100}%`, top: 0 }}>
          <p className="text-[var(--color-text-muted)]">{fd(hp.date)}</p>
          <p className="mt-0.5 flex items-center gap-1.5 font-semibold text-[var(--color-text-primary)]"><span className="h-2 w-2 rounded-full" style={{ background: color }} />{new Intl.NumberFormat(loc).format(hp.value)} {label}</p>
        </div>
      )}
    </div>
  )
}

function MiniDonut({ items, center, sub }: { items: Array<{ label: string; value: number }>; center: string; sub: string }) {
  const total = items.reduce((n, i) => n + i.value, 0) || 1
  const R = 46, C = 2 * Math.PI * R
  const offs = items.map((_, i) => items.slice(0, i).reduce((n, x) => n + (x.value / total) * C, 0))
  return (
    <svg viewBox="0 0 120 120" className="h-36 w-36 shrink-0 -rotate-90" role="img" aria-label={sub}>
      <circle cx="60" cy="60" r={R} fill="none" stroke="currentColor" opacity=".08" strokeWidth="14" />
      {items.map((it, i) => { const len = (it.value / total) * C; return <circle key={it.label} cx="60" cy="60" r={R} fill="none" stroke={COLORS[i % COLORS.length]} strokeWidth="14" strokeDasharray={`${Math.max(len - 1.5, 0)} ${C - Math.max(len - 1.5, 0)}`} strokeDashoffset={-offs[i]} /> })}
      <g className="rotate-90" style={{ transformOrigin: '60px 60px' }}>
        <text x="60" y="58" textAnchor="middle" fontSize="20" fontWeight="700" fill="currentColor">{center}</text>
        <text x="60" y="74" textAnchor="middle" fontSize="9" fill="currentColor" opacity=".6">{sub}</text>
      </g>
    </svg>
  )
}

export function HomeBoard({ data, workspaceId }: { data: DashboardData; workspaceId: string }) {
  const { t, lang } = useI18n()
  const loc = lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en'
  const nf = new Intl.NumberFormat(loc)
  const [days, setDays] = useState<7 | 30 | 90>(30)
  const [tab, setTab] = useState<Tab>('posts')
  const [today, setToday] = useState<Date | null>(null)
  const [an, setAn] = useState<WorkspaceAnalytics | null>(null)
  const [aud, setAud] = useState<WorkspaceAudience | null>(null)
  const [loaded, setLoaded] = useState(false)
  useEffect(() => {
    const id = requestAnimationFrame(() => setToday(new Date()))
    return () => cancelAnimationFrame(id)
  }, [])
  useEffect(() => {
    let live = true
    Promise.allSettled([getWorkspaceAnalytics(workspaceId), getWorkspaceAudience(workspaceId)]).then(([a, b]) => {
      if (!live) return
      if (a.status === 'fulfilled') setAn(a.value)
      if (b.status === 'fulfilled') setAud(b.value)
      setLoaded(true)
    })
    return () => { live = false }
  }, [workspaceId])

  const ev = data.events
  const series = useMemo(() => {
    if (!today) return null
    const n = days
    const mk = (ts: string[]) => { const all = daily(ts, today, n * 2); return { cur: all.slice(n), prev: all.slice(0, n) } }
    return { posts: mk(ev.posts), published: mk(ev.published), ideas: mk(ev.ideas), members: mk(ev.members) }
  }, [today, days, ev])

  const m = data.metrics
  const kpis = [
    { key: 'posts', label: t('Posts'), value: m.posts_total, icon: FileText, c: '59,130,246', s: series?.posts, href: 'content' },
    { key: 'scheduled', label: t('Scheduled'), value: m.posts_scheduled, icon: CalendarClock, c: '16,185,129', note: t('Waiting to publish'), href: 'calendar' },
    { key: 'published', label: t('Published'), value: m.posts_published, icon: Send, c: '168,85,247', s: series?.published, href: 'content' },
    { key: 'ideas', label: t('Open ideas'), value: m.ideas_open, icon: Lightbulb, c: '245,158,11', s: series?.ideas, href: 'create' },
    { key: 'review', label: t('In review'), value: m.content_in_review, icon: Eye, c: '20,184,166', note: t('Waiting for approval'), href: 'content' },
    { key: 'members', label: t('Team Members'), value: m.members, icon: Users, c: '99,102,241', s: series?.members, href: 'members' },
  ]

  const reach = useMemo(() => sumSeries((an?.accounts ?? []).map((a) => a.metrics?.reach_timeseries ?? [])), [an])
  const fol = useMemo(() => followerSeries(aud), [aud])
  const cut = today ? dayKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() - (days - 1))) : ''
  const chart: Record<Tab, Pt[]> = {
    posts: series?.posts.cur ?? [],
    published: series?.published.cur ?? [],
    reach: reach.filter((p) => p.date >= cut),
    followers: fol.filter((p) => p.date >= cut),
  }
  const tabs: Array<[Tab, string, string]> = [['posts', t('Posts'), '#3b82f6'], ['published', t('Published'), '#a855f7'], ['reach', t('Reach'), '#ec4899'], ['followers', t('Followers'), '#10b981']]
  const cur = tabs.find((x) => x[0] === tab)!
  const pts = chart[tab]
  const needsChannel = (tab === 'reach' || tab === 'followers') && loaded && pts.length < 2

  const accts = (an?.accounts ?? []).map((a) => ({ label: NAMES[a.platform] ?? a.platform, platform: a.platform, value: a.metrics?.followers ?? 0 })).filter((a) => a.value > 0)
  const totalFol = accts.reduce((n, a) => n + a.value, 0)
  const demo = aud?.channels.find((c) => c.demographics.state === 'ok' && (c.demographics.countries.length > 0 || c.demographics.cities.length > 0))
  const topCountry = demo?.demographics.countries[0]?.label
  const topCity = demo?.demographics.cities[0]?.label

  const card = 'rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]'
  return (
    <>
      <style>{STYLE}</style>
      <div className="flex flex-wrap items-center justify-end gap-2" role="group" aria-label={t('Date range')}>
        <div className="flex items-center gap-1 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] p-1">
          {([7, 30, 90] as const).map((d) => (
            <button key={d} type="button" onClick={() => setDays(d)} aria-pressed={days === d} data-qa={`home-range-${d}`} className={`h-8 cursor-pointer rounded-full px-3.5 text-sm font-medium transition-colors ${days === d ? 'bg-[var(--color-primary)] text-white' : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]'}`}>{d} {t('days')}</button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6" data-qa="home-kpis">
        {kpis.map((k, i) => (
          <Link key={k.key} href={`/workspace/${workspaceId}/${k.href}`} className="mos-rise group flex flex-col rounded-2xl border border-[var(--color-border)] p-4 transition-transform hover:-translate-y-0.5" style={{ background: `linear-gradient(145deg, rgba(${k.c},0.14), rgba(${k.c},0.03))`, animationDelay: `${i * 50}ms` }}>
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white" style={{ background: `rgb(${k.c})` }}><k.icon className="h-4 w-4" /></span>
              <span className="truncate text-sm font-medium text-[var(--color-text-secondary)]">{k.label}</span>
            </div>
            <p className="mt-3 text-3xl font-bold leading-8 tabular-nums text-[var(--color-text-primary)]">{nf.format(k.value)}</p>
            <div className="mt-1.5 flex min-h-[1.25rem] items-center">
              {k.s ? <Delta cur={sum(k.s.cur)} prev={sum(k.s.prev)} note={t('Compared with the previous period')} /> : <span className="truncate text-xs text-[var(--color-text-muted)]">{k.note}</span>}
            </div>
            <div className="mt-1 h-10">{k.s && sum(k.s.cur) > 0 ? <Spark points={k.s.cur} color={`rgb(${k.c})`} /> : null}</div>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <section className={`${card} p-5 lg:col-span-2`} data-qa="home-overview">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-base font-semibold text-[var(--color-text-primary)]"><BarChart3 className="h-5 w-5 text-[var(--color-primary)]" />{t('Performance overview')}</h2>
            <div className="flex flex-wrap gap-1 rounded-full border border-[var(--color-border)] p-1" role="tablist">
              {tabs.map(([k, label]) => (<button key={k} role="tab" aria-selected={tab === k} type="button" onClick={() => setTab(k)} data-qa={`home-tab-${k}`} className={`h-8 cursor-pointer rounded-full px-3.5 text-sm font-medium transition-colors ${tab === k ? 'bg-[var(--color-primary)] text-white' : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]'}`}>{label}</button>))}
            </div>
          </div>
          {pts.length >= 2 && !needsChannel ? <LineChart key={`${tab}${days}`} points={pts} color={cur[2]} loc={loc} label={cur[1]} /> : (
            <div className="flex h-56 items-center justify-center rounded-xl bg-[var(--color-surface-secondary)] px-6 text-center text-sm text-[var(--color-text-secondary)]">
              {tab === 'reach' || tab === 'followers' ? (loaded ? t('No daily numbers from your channels yet. They appear once a channel is connected and has data.') : t('Loading')) : t('Loading')}
            </div>
          )}
          <p className="mt-2 text-xs text-[var(--color-text-muted)]">{t('Engagement and views per day are not shared by the platforms, so they are not drawn here.')}</p>
        </section>

        <section className={`${card} p-5`} data-qa="home-audience">
          <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-[var(--color-text-primary)]"><Users className="h-5 w-5 text-[var(--color-primary)]" />{t('Audience insights')}</h2>
          {accts.length > 0 ? (
            <div className="flex flex-wrap items-center gap-4">
              <MiniDonut items={accts} center={new Intl.NumberFormat(loc, { notation: 'compact', maximumFractionDigits: 1 }).format(totalFol)} sub={t('Followers')} />
              <ul className="min-w-0 flex-1 space-y-2">
                {accts.slice(0, 6).map((a, i) => (
                  <li key={a.platform} className="flex items-center gap-2 text-sm">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                    <PlatformTile platform={a.platform} className="h-5 w-5 rounded-md" />
                    <span className="min-w-0 flex-1 truncate text-[var(--color-text-secondary)]">{a.label}</span>
                    <span className="font-semibold tabular-nums text-[var(--color-text-primary)]">{Math.round((a.value / totalFol) * 100)}%</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="flex h-36 items-center justify-center rounded-xl bg-[var(--color-surface-secondary)] px-4 text-center text-sm text-[var(--color-text-secondary)]">{loaded ? t('Connect a channel to see your audience.') : t('Loading')}</div>
          )}
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[var(--color-border)] pt-4 text-sm">
            <div className="flex items-center gap-2"><Globe2 className="h-4 w-4 shrink-0 text-[var(--color-text-muted)]" /><div className="min-w-0"><p className="text-xs text-[var(--color-text-muted)]">{t('Top country')}</p><p className="truncate font-semibold text-[var(--color-text-primary)]">{topCountry ?? '-'}</p></div></div>
            <div className="flex items-center gap-2"><MapPin className="h-4 w-4 shrink-0 text-[var(--color-text-muted)]" /><div className="min-w-0"><p className="text-xs text-[var(--color-text-muted)]">{t('Top city')}</p><p className="truncate font-semibold text-[var(--color-text-primary)]">{topCity ?? '-'}</p></div></div>
          </div>
          {!demo && loaded && <p className="mt-2 text-xs text-[var(--color-text-muted)]">{t('Country and city are shared by TikTok only.')}</p>}
        </section>
      </div>
    </>
  )
}
