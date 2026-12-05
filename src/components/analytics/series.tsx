import type { WorkspaceAudience } from '@/lib/actions/audience'

export type Pt = { date: string; value: number }

export const STYLE = `
@keyframes mos-rise{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes mos-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
.mos-rise{animation:mos-rise .45s ease both}
.mos-draw{stroke-dasharray:1;stroke-dashoffset:0;animation:mos-draw .9s ease both}
@media (prefers-reduced-motion:reduce){.mos-rise,.mos-draw{animation:none}}
`

export const day = (d: Date) => d.toISOString().slice(0, 10)

export function inRange(points: Pt[], from: string, to: string) {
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

