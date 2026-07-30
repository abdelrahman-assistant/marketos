import Link from 'next/link'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { GlassCard } from './GlassCard'
import { Sparkline } from './Sparkline'

interface KpiCardProps {
  label: string
  value: string
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>
  color: string
  href: string
  delta?: { value: number; label: string } | null
  sparklineData?: number[]
  subValue?: string
}

export function KpiCard({ label, value, icon: Icon, color, href, delta, sparklineData, subValue }: KpiCardProps) {
  const deltaIcon = delta ? (delta.value > 0 ? TrendingUp : delta.value < 0 ? TrendingDown : Minus) : null
  const deltaColor = delta ? (delta.value > 0 ? 'var(--color-success)' : delta.value < 0 ? 'var(--color-danger)' : 'var(--color-text-muted)') : ''

  return (
    <Link href={href} className="block group">
      <GlassCard hover>
        <div className="flex items-start justify-between mb-3">
          <div
            className="rounded-xl p-2.5"
            style={{ backgroundColor: `${color}15` }}
          >
            <Icon className="h-4.5 w-4.5" style={{ color }} />
          </div>
          {sparklineData && sparklineData.length >= 2 && (
            <Sparkline data={sparklineData} stroke={color} fill={color} />
          )}
        </div>
        <p className="text-[11px] font-medium tracking-wide text-[var(--color-text-muted)] uppercase mb-1">
          {label}
        </p>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-bold text-[var(--color-text-primary)] tracking-tight">
            {value}
          </span>
          {subValue && (
            <span className="text-xs text-[var(--color-text-muted)]">{subValue}</span>
          )}
        </div>
        {delta && deltaIcon && (
          <div className="flex items-center gap-1 mt-2">
            {deltaIcon === TrendingUp && <TrendingUp className="h-3 w-3" style={{ color: deltaColor }} />}
            {deltaIcon === TrendingDown && <TrendingDown className="h-3 w-3" style={{ color: deltaColor }} />}
            {deltaIcon === Minus && <Minus className="h-3 w-3" style={{ color: deltaColor }} />}
            <span className="text-[11px] font-medium" style={{ color: deltaColor }}>
              {delta.value > 0 ? '+' : ''}{delta.value}%
            </span>
            <span className="text-[11px] text-[var(--color-text-muted)]">{delta.label}</span>
          </div>
        )}
      </GlassCard>
    </Link>
  )
}
