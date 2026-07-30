import { Lightbulb, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { GlassCard } from './GlassCard'

interface Insight {
  label: string
  value: string
  trend: 'up' | 'down' | 'stable'
  detail?: string
}

const trendConfig = {
  up: { icon: TrendingUp, color: 'var(--color-success)' },
  down: { icon: TrendingDown, color: 'var(--color-danger)' },
  stable: { icon: Minus, color: 'var(--color-text-muted)' },
}

interface InsightCardProps {
  insights: Insight[]
}

export function InsightCard({ insights }: InsightCardProps) {
  if (insights.length === 0) {
    return (
      <GlassCard>
        <div className="flex items-center gap-2 mb-5">
          <Lightbulb className="h-4 w-4 text-[var(--color-warning)]" />
          <h3 className="text-sm font-semibold text-[var(--color-text-primary)]">Platform Insights</h3>
        </div>
        <p className="text-sm text-[var(--color-text-muted)] py-6 text-center">
          Insights will appear once enough data is collected.
        </p>
      </GlassCard>
    )
  }

  return (
    <GlassCard>
      <div className="flex items-center gap-2 mb-5">
        <Lightbulb className="h-4 w-4 text-[var(--color-warning)]" />
        <h3 className="text-sm font-semibold text-[var(--color-text-primary)]">Platform Insights</h3>
      </div>
      <div className="space-y-3">
        {insights.map((insight, i) => {
          const config = trendConfig[insight.trend]
          const Icon = config.icon
          return (
            <div
              key={i}
              className="flex items-start gap-3 px-3 py-2.5 rounded-xl bg-[var(--color-surface-secondary)]/50"
            >
              <div className="rounded-lg p-1.5 mt-0.5 shrink-0" style={{ backgroundColor: `${config.color}15` }}>
                <Icon className="h-4 w-4" style={{ color: config.color }} />
              </div>
              <div>
                <p className="text-[13px] font-medium text-[var(--color-text-primary)]">{insight.label}</p>
                <p className="text-xs text-[var(--color-text-muted)] mt-0.5">{insight.value}</p>
                {insight.detail && (
                  <p className="text-[11px] text-[var(--color-text-muted)] mt-0.5">{insight.detail}</p>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </GlassCard>
  )
}
