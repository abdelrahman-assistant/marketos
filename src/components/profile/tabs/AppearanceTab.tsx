'use client'

import type { ProfileFormState } from '@/components/profile/ProfileEditor'
import type { Appearance } from '@/lib/portfolio'

const THEMES: { key: Appearance['theme']; label: string; bg: string }[] = [
  { key: 'minimal', label: 'بسيط', bg: '#ffffff' },
  { key: 'dark', label: 'داكن', bg: '#0b0b0f' },
  { key: 'warm', label: 'دافئ', bg: '#fbf3ec' },
  { key: 'bold', label: 'جريء', bg: '#1a1030' },
  { key: 'soft', label: 'ناعم', bg: '#f4f6fb' },
  { key: 'glass', label: 'زجاجي', bg: '#0f172a' },
]

const FONTS: { key: Appearance['font']; label: string; style: string }[] = [
  { key: 'inter', label: 'Inter', style: 'font-sans' },
  { key: 'playfair', label: 'Playfair', style: 'font-serif' },
  { key: 'mono', label: 'Mono', style: 'font-mono' },
  { key: 'satoshi', label: 'Satoshi', style: '' },
]

const LAYOUTS: { key: Appearance['layout']; label: string }[] = [
  { key: 'stack', label: 'عمودي' },
  { key: 'grid', label: 'شبكي' },
  { key: 'sidebar', label: 'جانبي' },
]

const cardClass = 'rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3'
const labelClass = 'mb-2 block text-sm font-medium text-[var(--color-text-secondary)]'

function LockCard() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-10 text-center">
      <span className="text-3xl">🔒</span>
      <p className="max-w-sm text-sm text-[var(--color-text-secondary)]">
        تخصيص المظهر متاح في Pro — شوف كيف يبدو بروفايلك بألوانك وثيمك الخاص
      </p>
      <button className="rounded-[var(--radius-md)] bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-white">
        ترقية للـ Pro
      </button>
    </div>
  )
}

export function AppearanceTab({
  state,
  update,
  isPro,
}: {
  state: ProfileFormState
  update: (patch: Partial<ProfileFormState>) => void
  isPro: boolean
}) {
  if (!isPro) return <LockCard />

  const appearance = state.appearance
  const setAppearance = (patch: Partial<Appearance>) => update({ appearance: { ...appearance, ...patch } })

  return (
    <div className="space-y-6">
      <div>
        <label className={labelClass}>الثيم</label>
        <div className="grid grid-cols-3 gap-2">
          {THEMES.map((t) => (
            <button
              key={t.key}
              onClick={() => setAppearance({ theme: t.key })}
              className={`${cardClass} flex flex-col items-center gap-2 ${appearance.theme === t.key ? 'ring-2 ring-[var(--color-primary)]' : ''}`}
            >
              <span className="h-10 w-full rounded" style={{ background: t.bg }} />
              <span className="text-xs text-[var(--color-text-secondary)]">{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className={labelClass}>اللون المميز</label>
        <div className="flex items-center gap-3">
          <input type="color" value={appearance.accent || '#6d5efc'} onChange={(e) => setAppearance({ accent: e.target.value })} className="h-9 w-12 rounded border border-[var(--color-border)]" />
          <input
            className="w-32 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1.5 text-sm"
            value={appearance.accent || ''}
            onChange={(e) => setAppearance({ accent: e.target.value })}
          />
        </div>
      </div>

      <div>
        <label className={labelClass}>الخط</label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {FONTS.map((f) => (
            <label key={f.key} className={`${cardClass} flex items-center gap-2 ${appearance.font === f.key ? 'ring-2 ring-[var(--color-primary)]' : ''}`}>
              <input type="radio" name="font" checked={appearance.font === f.key} onChange={() => setAppearance({ font: f.key })} />
              <span className={`text-sm ${f.style}`}>{f.label}</span>
            </label>
          ))}
        </div>
      </div>

      <div>
        <label className={labelClass}>التخطيط</label>
        <div className="grid grid-cols-3 gap-2">
          {LAYOUTS.map((l) => (
            <button
              key={l.key}
              onClick={() => setAppearance({ layout: l.key })}
              className={`${cardClass} text-center text-sm ${appearance.layout === l.key ? 'ring-2 ring-[var(--color-primary)]' : ''}`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm text-[var(--color-text-secondary)]">
        <input type="checkbox" checked={!!appearance.hideBadge} onChange={(e) => setAppearance({ hideBadge: e.target.checked })} />
        إخفاء شارة PortfolioHub
      </label>
    </div>
  )
}
