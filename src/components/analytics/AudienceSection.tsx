'use client'

import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { PlatformTile } from '@/components/platform-icons'
import { useI18n } from '@/components/I18nProvider'
import { getWorkspaceAudience, type ChannelAudience, type WorkspaceAudience } from '@/lib/actions/audience'

const NAMES: Record<string, string> = {
  instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', linkedin: 'LinkedIn', x: 'X', threads: 'Threads', youtube: 'YouTube',
  pinterest: 'Pinterest', bluesky: 'Bluesky', telegram: 'Telegram', mastodon: 'Mastodon', reddit: 'Reddit',
}

function Note({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl bg-[var(--color-surface-secondary)] px-3 py-3 text-xs text-[var(--color-text-secondary)]">{children}</p>
}

function Card({ title, sub, children, qa }: { title: string; sub?: string; children: React.ReactNode; qa: string }) {
  return (
    <section className="rounded-[16px] border border-[var(--color-border)] bg-[var(--color-surface)] p-4" data-qa={qa}>
      <h3 className="text-sm font-semibold text-[var(--color-text-primary)]">{title}</h3>
      {sub && <p className="mb-3 text-xs text-[var(--color-text-muted)]">{sub}</p>}
      {!sub && <div className="mb-3" />}
      {children}
    </section>
  )
}

function Bars({ items, nf }: { items: Array<{ label: string; pct: number }>; nf: Intl.NumberFormat }) {
  const max = Math.max(1, ...items.map((i) => i.pct))
  return (
    <ul className="space-y-2">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-2 text-xs">
          <span className="w-16 shrink-0 truncate text-[var(--color-text-secondary)]" dir="auto" title={i.label}>{i.label}</span>
          <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-[var(--color-surface-secondary)]">
            <span className="block h-full rounded-full bg-[var(--color-primary)]" style={{ width: `${Math.max(3, (i.pct / max) * 100)}%` }} />
          </span>
          <span className="w-12 shrink-0 text-end tabular-nums text-[var(--color-text-primary)]" dir="ltr">{nf.format(i.pct)}%</span>
        </li>
      ))}
    </ul>
  )
}

function GrowthChart({ points }: { points: ChannelAudience['growth']['points'] }) {
  const vals = points.map((p) => p.total).filter((v): v is number => typeof v === 'number')
  if (vals.length < 2) return null
  const min = Math.min(...vals)
  const max = Math.max(...vals)
  const span = max - min || 1
  const W = 600
  const H = 140
  const step = W / (points.length - 1)
  const pts = points
    .map((p, i) => (typeof p.total === 'number' ? `${(i * step).toFixed(1)},${(H - 10 - ((p.total - min) / span) * (H - 20)).toFixed(1)}` : null))
    .filter(Boolean)
    .join(' ')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-36 w-full text-[var(--color-primary)]" role="img" preserveAspectRatio="none" data-qa="growth-line">
      <polyline points={pts} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

function HoursChart({ items, best, nf }: { items: Array<{ hour: number; online: number }>; best: number[]; nf: Intl.NumberFormat }) {
  const byHour = new Map(items.map((i) => [i.hour, i.online]))
  const max = Math.max(1, ...items.map((i) => i.online))
  return (
    <div dir="ltr">
      <div className="flex h-28 items-end gap-[3px]" data-qa="hours-bars">
        {Array.from({ length: 24 }, (_, h) => {
          const v = byHour.get(h) ?? 0
          return (
            <div key={h} className="flex-1" title={`${String(h).padStart(2, '0')}:00, ${nf.format(v)}`}>
              <div className={`w-full rounded-t ${best.includes(h) ? 'bg-[var(--color-primary)]' : 'bg-[var(--color-primary)]/35'}`} style={{ height: `${Math.max(3, (v / max) * 100)}%` }} />
            </div>
          )
        })}
      </div>
      <div className="mt-1 flex justify-between text-[10px] tabular-nums text-[var(--color-text-muted)]"><span>00</span><span>06</span><span>12</span><span>18</span><span>23</span></div>
    </div>
  )
}

export function AudienceSection({ workspaceId }: { workspaceId: string }) {
  const { t, lang } = useI18n()
  const [data, setData] = useState<WorkspaceAudience | null>(null)
  const [failed, setFailed] = useState(false)
  const [sel, setSel] = useState<string>('')
  const loc = lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US'
  const nf = new Intl.NumberFormat(loc, { maximumFractionDigits: 1 })
  const cf = new Intl.NumberFormat(loc, { notation: 'compact', maximumFractionDigits: 1 })

  useEffect(() => {
    let live = true
    getWorkspaceAudience(workspaceId)
      .then((d) => {
        if (!live) return
        setData(d)
        setSel(d.channels[0]?.platform ?? '')
      })
      .catch(() => live && setFailed(true))
    return () => {
      live = false
    }
  }, [workspaceId])

  const head = <h2 className="mb-3 mt-8 text-base font-semibold text-[var(--color-text-primary)]">{t('Audience and growth')}</h2>
  if (failed) return <>{head}<Note>{t('Could not load audience numbers. Try again in a minute.')}</Note></>
  if (!data) return <>{head}<div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin text-[var(--color-text-muted)]" /></div></>
  if (!data.available || !data.channels.length) return null

  const ch = data.channels.find((c) => c.platform === sel) ?? data.channels[0]
  const g = ch.growth
  const fd = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString(loc, { day: 'numeric', month: 'short' })
  const genderLabel = (x: string) => (/^f/i.test(x) ? t('Female') : /^m/i.test(x) ? t('Male') : x)
  const unsupported = (what: string) => <Note>{`${NAMES[ch.platform] || ch.platform}: ${what}`}</Note>

  return (
    <>
      {head}
      <div className="mb-4 flex flex-wrap gap-2" role="tablist" data-qa="audience-tabs">
        {data.channels.map((c) => (
          <button key={c.platform} type="button" role="tab" aria-selected={c.platform === ch.platform} onClick={() => setSel(c.platform)} className={`flex h-9 cursor-pointer items-center gap-2 rounded-full border px-3 text-sm font-medium transition-colors ${c.platform === ch.platform ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]' : 'border-[var(--color-border)] text-[var(--color-text-primary)] hover:bg-[var(--color-surface-secondary)]'}`}>
            <PlatformTile platform={c.platform} className="h-5 w-5 rounded-md" />
            {NAMES[c.platform] || c.platform}
          </button>
        ))}
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="md:col-span-2">
          <Card qa="audience-growth" title={t('Follower growth')} sub={g.state === 'ok' ? `${fd(g.points[0].date)} - ${fd(g.points[g.points.length - 1].date)}${g.source === 'tracked' ? ` · ${t('counted daily by MarketOS')}` : ''}` : undefined}>
            {g.state === 'ok' ? (
              <>
                <div className="mb-3 grid grid-cols-3 gap-2 text-center">
                  {[[t('Net change'), g.net, true], [t('Gained'), g.gained, false], [t('Lost'), g.lost, false]].map(([l, v, signed]) => (
                    <div key={String(l)} className="rounded-xl bg-[var(--color-surface-secondary)] px-2 py-2">
                      <p className="text-[11px] text-[var(--color-text-secondary)]">{String(l)}</p>
                      <p className="text-sm font-bold tabular-nums text-[var(--color-text-primary)]" dir="ltr">{typeof v === 'number' ? `${signed && v > 0 ? '+' : ''}${cf.format(v)}` : '-'}</p>
                    </div>
                  ))}
                </div>
                <GrowthChart points={g.points} />
              </>
            ) : g.state === 'collecting' ? (
              <Note>{t('MarketOS started counting followers today. The growth line appears after the second day.')}</Note>
            ) : (
              <Note>{t('No follower history for this channel yet.')}</Note>
            )}
          </Card>
        </div>

        <Card qa="audience-demographics" title={t('Who follows you')} sub={t('Age, gender, country and city')}>
          {ch.demographics.state === 'ok' ? (
            <div className="space-y-4">
              {ch.demographics.ages.length > 0 && <div><p className="mb-1.5 text-xs font-medium text-[var(--color-text-secondary)]">{t('Age')}</p><Bars nf={nf} items={ch.demographics.ages} /></div>}
              {ch.demographics.genders.length > 0 && <div><p className="mb-1.5 text-xs font-medium text-[var(--color-text-secondary)]">{t('Gender')}</p><Bars nf={nf} items={ch.demographics.genders.map((x) => ({ ...x, label: genderLabel(x.label) }))} /></div>}
              {ch.demographics.countries.length > 0 && <div><p className="mb-1.5 text-xs font-medium text-[var(--color-text-secondary)]">{t('Top countries')}</p><Bars nf={nf} items={ch.demographics.countries} /></div>}
              {ch.demographics.cities.length > 0 && <div><p className="mb-1.5 text-xs font-medium text-[var(--color-text-secondary)]">{t('Top cities')}</p><Bars nf={nf} items={ch.demographics.cities} /></div>}
            </div>
          ) : ch.demographics.state === 'no_data' ? (
            <Note>{t('Not enough followers yet for the platform to share who they are.')}</Note>
          ) : (
            unsupported(t('this platform does not share follower demographics with us yet.'))
          )}
        </Card>

        <Card qa="audience-hours" title={t('When your followers are online')} sub={t('Followers online by hour of the day')}>
          {ch.hours.state === 'ok' ? (
            <>
              <HoursChart items={ch.hours.items} best={ch.hours.best} nf={cf} />
              <p className="mt-3 text-xs text-[var(--color-text-secondary)]">{t('Best hours to post')}: <span className="font-semibold text-[var(--color-text-primary)]" dir="ltr">{ch.hours.best.map((h) => `${String(h).padStart(2, '0')}:00`).join(' · ')}</span></p>
            </>
          ) : ch.hours.state === 'no_data' ? (
            <Note>{t('Not enough activity yet to show the busiest hours.')}</Note>
          ) : (
            unsupported(t('this platform does not share online hours with us yet.'))
          )}
        </Card>
      </div>
    </>
  )
}
