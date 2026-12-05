'use client'

import { useEffect, useMemo, useState } from 'react'
import { Eye, Heart, MessageCircle, Share2, Target, Users } from 'lucide-react'
import { PlatformTile } from '@/components/platform-icons'
import { useI18n } from '@/components/I18nProvider'
import { getWorkspaceAudience, type WorkspaceAudience } from '@/lib/actions/audience'
import type { WorkspaceAnalytics } from '@/lib/actions/analytics'

type Pt = { date: string; value: number }
type Range = '7' | '30' | '90' | 'custom'

const NAMES: Record<string, string> = {
  instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', linkedin: 'LinkedIn', x: 'X', threads: 'Threads', youtube: 'YouTube',
  pinterest: 'Pinterest', bluesky: 'Bluesky', telegram: 'Telegram', mastodon: 'Mastodon', reddit: 'Reddit',
}

export const STYLE = `
@keyframes mos-rise{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes mos-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
.mos-rise{animation:mos-rise .45s ease both}
.mos-draw{stroke-dasharray:1;stroke-dashoffset:0;animation:mos-draw .9s ease both}
@media (prefers-reduced-motion:reduce){.mos-rise,.mos-draw{animation:none}}
`

const day = (d: Date) => d.toISOString().slice(0, 10)

function inRange(points: Pt[], from: string, to: string) {
  return points.filter((p) => p.date >= from && p.date <= to)
}

/** Sum several channels' series by date. */
export function sumSeries(list: Pt[][]): Pt[] {
  const m = new Map<string, number>()
  for (const s of list) for (const p of s) m.set(p.date, (m.get(p.date) ?? 0) + p.value)
  return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([date, value]) => ({ date, value }))
}

/** Total follower line across channels: each channel carries its last known value forward. */
export function followerSeries(a: WorkspaceAudience | null): Pt[] {
  if (!a?.available) return []
  const chans = a.channels.map((c) => c.growth.points.filter((p) => typeof p.total === 'number').map((p) => ({ date: p.date, value: p.total as number }))).filter((s) => s.length)
  if (!chans.length) return []
  const dates = [...new Set(chans.flatMap((s) => s.map((p) => p.date)))].sort()
  const start = Math.max(...chans.map((s) => 0 + Date.parse(s[0].date)))
  const out: Pt[] = []
  for (const d of dates) {
    if (Date.parse(d) < start) continue
    let sum = 0
    for (const s of chans) {
      let last = s[0].value
      for (const p of s) if (p.date <= d) last = p.value
      sum += last
    }
    out.push({ date: d, value: sum })
  }
  return out
}

export function Spark({ points, color }: { points: Pt[]; color: string }) {
  if (points.length < 2) return <div className="h-10" aria-hidden />
  const vals = points.map((p) => p.value)
  const min = Math.min(...vals)
  const span = Math.max(...vals) - min || 1
  const W = 100
  const H = 32
  const step = W / (points.length - 1)
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${(i * step).toFixed(1)},${(H - 3 - ((p.value - min) / span) * (H - 6)).toFixed(1)}`).join(' ')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-10 w-full" style={{ color }} aria-hidden>
      <path d={d} pathLength={1} className="mos-draw" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

export function Change({ pct, note }: { pct: number | null; note: string }) {
  if (pct === null) return <span className="text-[11px] text-[var(--color-text-muted)]">{note}</span>
  const up = pct > 0
  const zero = pct === 0
  return (
    <span className={`text-xs font-semibold tabular-nums ${zero ? 'text-[var(--color-text-muted)]' : up ? 'text-emerald-500' : 'text-rose-500'}`} dir="ltr">
      {zero ? '0%' : `${up ? '▲' : '▼'} ${Math.abs(pct).toFixed(1)}%`}
    </span>
  )
}

export function pctChange(series: Pt[], from: string, to: string, days: number, mode: 'sum' | 'last'): number | null {
  const cur = inRange(series, from, to)
  const prevTo = day(new Date(Date.parse(from) - 86400000))
  const prevFrom = day(new Date(Date.parse(from) - days * 86400000))
  const prev = inRange(series, prevFrom, prevTo)
  if (mode === 'last') {
    if (cur.length < 2) return null
    const a = cur[0].value
    const b = cur[cur.length - 1].value
    return a === 0 ? null : ((b - a) / a) * 100
  }
  if (cur.length < Math.max(2, Math.floor(days / 2)) || prev.length < Math.max(2, Math.floor(days / 2))) return null
  const s = (x: Pt[]) => x.reduce((n, p) => n + p.value, 0)
  return s(prev) === 0 ? null : ((s(cur) - s(prev)) / s(prev)) * 100
}

function Overview({ reach, followers, lang }: { reach: Pt[]; followers: Pt[]; lang: string }) {
  const { t } = useI18n()
  const W = 640
  const H = 200
  const build = (s: Pt[]) => {
    if (s.length < 2) return null
    const vals = s.map((p) => p.value)
    const min = Math.min(...vals)
    const max = Math.max(...vals)
    const span = max - min || 1
    const step = W / (s.length - 1)
    const pts = s.map((p, i) => [i * step, H - 16 - ((p.value - min) / span) * (H - 40)] as const)
    const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
    return { line, area: `${line} L${W},${H} L0,${H} Z`, min, max }
  }
  const r = build(reach)
  const f = build(followers)
  const loc = lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US'
  const fd = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString(loc, { day: 'numeric', month: 'short' })
  const axis = reach.length ? reach : followers
  if (!r && !f) return <p className="rounded-xl bg-[var(--color-surface-secondary)] px-3 py-4 text-xs text-[var(--color-text-secondary)]">{t('No daily numbers for this period yet. Reach appears for channels that share a daily series, and followers are counted daily by MarketOS from day 2.')}</p>
  return (
    <div dir="ltr">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-52 w-full" role="img" aria-label={t('Performance overview')} data-qa="overview-chart">
        {[0.25, 0.5, 0.75].map((g) => <line key={g} x1="0" x2={W} y1={H * g} y2={H * g} stroke="var(--color-border)" strokeWidth="1" vectorEffect="non-scaling-stroke" strokeDasharray="4 4" />)}
        {r && <><path d={r.area} fill="#3b82f6" opacity="0.12" /><path d={r.line} pathLength={1} className="mos-draw" fill="none" stroke="#3b82f6" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></>}
        {f && <path d={f.line} pathLength={1} className="mos-draw" fill="none" stroke="#a855f7" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />}
      </svg>
      {axis.length > 0 && <div className="mt-1 flex justify-between text-[10px] tabular-nums text-[var(--color-text-muted)]"><span>{fd(axis[0].date)}</span><span>{fd(axis[axis.length - 1].date)}</span></div>}
    </div>
  )
}

function Donut({ items }: { items: Array<{ label: string; pct: number }> }) {
  const colors = ['#3b82f6', '#a855f7', '#f59e0b', '#10b981', '#ef4444', '#06b6d4']
  const total = items.reduce((n, i) => n + i.pct, 0) || 1
  const R = 42
  const C = 2 * Math.PI * R
  const shown = items.slice(0, 6)
  const offs = shown.map((_, i) => shown.slice(0, i).reduce((n, x) => n + (x.pct / total) * C, 0))
  return (
    <svg viewBox="0 0 120 120" className="h-36 w-36 shrink-0 -rotate-90" role="img" aria-hidden>
      <circle cx="60" cy="60" r={R} fill="none" stroke="var(--color-surface-secondary)" strokeWidth="16" />
      {shown.map((it, i) => {
        const len = (it.pct / total) * C
        return <circle key={it.label} cx="60" cy="60" r={R} fill="none" stroke={colors[i % colors.length]} strokeWidth="16" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-offs[i]} />
      })}
    </svg>
  )
}

export function AnalyticsDashboard({ workspaceId, data }: { workspaceId: string; data: WorkspaceAnalytics }) {
  const { t, lang } = useI18n()
  const loc = lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US'
  const cf = useMemo(() => new Intl.NumberFormat(loc, { notation: 'compact', maximumFractionDigits: 1 }), [loc])
  const fmt = (n?: number | null) => (typeof n === 'number' ? cf.format(n) : '-')
  const [range, setRange] = useState<Range>('30')
  const [aud, setAud] = useState<WorkspaceAudience | null>(null)
  const [today] = useState(() => day(new Date()))
  const [cFrom, setCFrom] = useState(() => day(new Date(Date.now() - 29 * 86400000)))
  const [cTo, setCTo] = useState(today)

  useEffect(() => {
    let live = true
    getWorkspaceAudience(workspaceId).then((d) => { if (live) setAud(d) }).catch(() => {})
    return () => { live = false }
  }, [workspaceId])

  const days = range === 'custom' ? Math.max(1, Math.round((Date.parse(cTo) - Date.parse(cFrom)) / 86400000) + 1) : Number(range)
  const to = range === 'custom' ? cTo : today
  const from = range === 'custom' ? cFrom : day(new Date(Date.parse(today) - (days - 1) * 86400000))

  const reachAll = useMemo(() => sumSeries(data.accounts.map((a) => a.metrics?.reach_timeseries ?? [])), [data])
  const folAll = useMemo(() => followerSeries(aud), [aud])
  const reachIn = inRange(reachAll, from, to)
  const folIn = inRange(folAll, from, to)

  const kpis = [
    { key: 'followers', label: t('Followers'), value: data.totals.followers, icon: Users, color: '#3b82f6', series: folIn, change: pctChange(folAll, from, to, days, 'last') },
    { key: 'views', label: t('Views'), value: data.totals.views, icon: Eye, color: '#a855f7', series: [] as Pt[], change: null },
    { key: 'reach', label: t('Reach'), value: data.totals.reach, icon: Target, color: '#ec4899', series: reachIn, change: pctChange(reachAll, from, to, days, 'sum') },
    { key: 'likes', label: t('Likes'), value: data.totals.likes, icon: Heart, color: '#f59e0b', series: [] as Pt[], change: null },
    { key: 'comments', label: t('Comments'), value: data.totals.comments, icon: MessageCircle, color: '#10b981', series: [] as Pt[], change: null },
    { key: 'shares', label: t('Shares and saves'), value: data.totals.shares + data.totals.saves, icon: Share2, color: '#06b6d4', series: [] as Pt[], change: null },
  ]

  const demo = aud?.channels.find((c) => c.demographics.state === 'ok' && c.demographics.ages.length > 0)
  const folByPlatform = new Map((aud?.channels ?? []).map((c) => [c.platform, c.growth.points.filter((p) => typeof p.total === 'number').map((p) => ({ date: p.date, value: p.total as number }))]))
  const chip = (k: Range, label: string) => (
    <button key={k} type="button" onClick={() => setRange(k)} aria-pressed={range === k} data-qa={`range-${k}`} className={`h-9 cursor-pointer rounded-full px-4 text-sm font-medium transition-colors ${range === k ? 'bg-[var(--color-primary)] text-white' : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]'}`}>{label}</button>
  )

  return (
    <div data-qa="analytics-dashboard">
      <style>{STYLE}</style>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-[var(--color-text-muted)]">{t('Totals come from the platforms as they are today. The date range applies to the daily lines and the change figures.')}</p>
        <div className="flex flex-wrap items-center gap-1 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] p-1" role="group" aria-label={t('Date range')}>
          {chip('7', t('7 days'))}{chip('30', t('30 days'))}{chip('90', t('90 days'))}{chip('custom', t('Custom'))}
        </div>
      </div>
      {range === 'custom' && (
        <div className="mb-4 flex flex-wrap items-center gap-2 text-sm" dir="ltr">
          <input type="date" value={cFrom} max={cTo} onChange={(e) => e.target.value && setCFrom(e.target.value)} className="h-9 rounded-xl border border-[var(--color-border)] bg-[var(--color-page)] px-3 text-[var(--color-text-primary)]" data-qa="range-from" />
          <span className="text-[var(--color-text-muted)]">-</span>
          <input type="date" value={cTo} min={cFrom} max={today} onChange={(e) => e.target.value && setCTo(e.target.value)} className="h-9 rounded-xl border border-[var(--color-border)] bg-[var(--color-page)] px-3 text-[var(--color-text-primary)]" data-qa="range-to" />
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6" data-qa="analytics-totals">
        {kpis.map((k, i) => (
          <div key={k.key} className="mos-rise rounded-[16px] border border-[var(--color-border)] p-4" style={{ animationDelay: `${i * 50}ms`, background: `linear-gradient(135deg, color-mix(in srgb, ${k.color} 14%, var(--color-surface)), var(--color-surface))` }} data-qa={`kpi-${k.key}`}>
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg" style={{ background: `color-mix(in srgb, ${k.color} 22%, transparent)`, color: k.color }}><k.icon className="h-4 w-4" /></span>
              <p className="truncate text-xs font-medium text-[var(--color-text-secondary)]">{k.label}</p>
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-[var(--color-text-primary)]" dir="ltr">{fmt(k.value)}</p>
            <Change pct={k.change} note={t('No change data yet')} />
            <Spark points={k.series} color={k.color} />
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <section className="mos-rise rounded-[16px] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 lg:col-span-2" data-qa="overview-card">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">{t('Performance overview')}</h2>
            <div className="flex items-center gap-3 text-xs text-[var(--color-text-secondary)]">
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#3b82f6]" />{t('Reach')}</span>
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#a855f7]" />{t('Followers')}</span>
            </div>
          </div>
          <Overview reach={reachIn} followers={folIn} lang={lang} />
          <p className="mt-2 text-[11px] text-[var(--color-text-muted)]">{t('Platforms do not share daily views or engagement, so only reach and followers are drawn here.')}</p>
        </section>

        <section className="mos-rise rounded-[16px] border border-[var(--color-border)] bg-[var(--color-surface)] p-4" data-qa="insights-card">
          <h2 className="mb-3 text-sm font-semibold text-[var(--color-text-primary)]">{t('Audience insights')}</h2>
          {!aud ? (
            <div className="h-36 animate-pulse rounded-xl bg-[var(--color-surface-secondary)]" />
          ) : demo ? (
            <>
              <div className="flex items-center gap-4">
                <div className="relative">
                  <Donut items={demo.demographics.ages} />
                  <div className="absolute inset-0 flex flex-col items-center justify-center" dir="ltr">
                    <span className="text-xl font-bold text-[var(--color-text-primary)]">{Math.round([...demo.demographics.ages].sort((a, b) => b.pct - a.pct)[0].pct)}%</span>
                    <span className="text-[11px] text-[var(--color-text-secondary)]">{[...demo.demographics.ages].sort((a, b) => b.pct - a.pct)[0].label}</span>
                  </div>
                </div>
                <ul className="min-w-0 flex-1 space-y-1.5 text-xs">
                  {demo.demographics.ages.slice(0, 5).map((a, i) => (
                    <li key={a.label} className="flex items-center gap-2"><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: ['#3b82f6', '#a855f7', '#f59e0b', '#10b981', '#ef4444'][i % 5] }} /><span className="flex-1 truncate" dir="ltr">{a.label}</span><span className="tabular-nums font-semibold" dir="ltr">{Math.round(a.pct)}%</span></li>
                  ))}
                </ul>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-[var(--color-border)] pt-3 text-xs">
                <div><dt className="text-[var(--color-text-muted)]">{t('Top country')}</dt><dd className="font-semibold text-[var(--color-text-primary)]" dir="auto">{demo.demographics.countries[0]?.label ?? '-'}</dd></div>
                <div><dt className="text-[var(--color-text-muted)]">{t('Top city')}</dt><dd className="font-semibold text-[var(--color-text-primary)]" dir="auto">{demo.demographics.cities[0]?.label ?? '-'}</dd></div>
              </dl>
              <p className="mt-2 text-[11px] text-[var(--color-text-muted)]">{NAMES[demo.platform] || demo.platform}</p>
            </>
          ) : (
            <p className="rounded-xl bg-[var(--color-surface-secondary)] px-3 py-4 text-xs text-[var(--color-text-secondary)]">{t('Age, country and city are shared by TikTok only. Instagram, Facebook and LinkedIn do not give them to us yet.')}</p>
          )}
        </section>
      </div>

      <h2 className="mb-3 mt-6 text-base font-semibold text-[var(--color-text-primary)]">{t('By channel')}</h2>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" data-qa="analytics-accounts">
        {data.accounts.map((a, i) => {
          const fs = inRange(folByPlatform.get(a.platform) ?? [], from, to)
          const rs = inRange(a.metrics?.reach_timeseries ?? [], from, to)
          return (
            <div key={a.platform} className="mos-rise rounded-[16px] border border-[var(--color-border)] bg-[var(--color-surface)] p-4" style={{ animationDelay: `${i * 60}ms` }} data-qa="channel-card">
              <div className="flex items-center gap-3">
                <PlatformTile platform={a.platform} className="h-10 w-10 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[var(--color-text-primary)]">{NAMES[a.platform] || a.platform}</p>
                  {a.handle && <p className="truncate text-xs text-[var(--color-text-muted)]" dir="ltr">{a.handle}</p>}
                </div>
                {a.metrics && <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-600">{t('Active')}</span>}
              </div>
              {a.metrics ? (
                <>
                  <dl className="mt-3 grid grid-cols-4 gap-1 text-center">
                    {[[t('Followers'), a.metrics.followers], [t('Views'), a.metrics.views], [t('Reach'), a.metrics.reach], [t('Likes'), a.metrics.likes]].map(([label, v]) => (
                      <div key={String(label)}><dt className="truncate text-[10px] text-[var(--color-text-muted)]">{label}</dt><dd className="text-sm font-bold tabular-nums text-[var(--color-text-primary)]" dir="ltr">{fmt(v as number | undefined)}</dd></div>
                    ))}
                  </dl>
                  <Spark points={fs.length > 1 ? fs : rs} color="#3b82f6" />
                </>
              ) : (
                <p className="mt-3 rounded-xl bg-[var(--color-surface-secondary)] px-3 py-2 text-xs text-[var(--color-text-secondary)]">{a.error || t('No numbers yet for this channel.')}</p>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
