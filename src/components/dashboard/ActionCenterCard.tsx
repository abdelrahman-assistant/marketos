import { AlertCircle, AlertTriangle, Info } from 'lucide-react'
import Link from 'next/link'
import { GlassCard } from './GlassCard'

interface ActionItem {
  label: string
  count: number | null
  href: string
  severity: 'error' | 'warning' | 'info'
}

interface ActionCenterCardProps {
  items: ActionItem[]
}

const severityConfig = {
  error: { icon: AlertCircle, color: 'var(--color-danger)', bg: 'var(--color-danger)' },
  warning: { icon: AlertTriangle, color: 'var(--color-warning)', bg: 'var(--color-warning)' },
  info: { icon: Info, color: 'var(--color-info)', bg: 'var(--color-info)' },
}

export function ActionCenterCard({ items }: ActionCenterCardProps) {
  const hasItems = items.some((i) => i.count !== null && i.count > 0)

  return (
    <GlassCard>
      <h3 className="text-sm font-semibold text-[var(--color-text-primary)] mb-4">Action Center</h3>
      {hasItems ? (
        <div className="space-y-2">
          {items.filter((i) => i.count !== null && i.count > 0).map((item) => {
            const config = severityConfig[item.severity]
            const Icon = config.icon
            return (
              <Link
                key={item.label}
                href={item.href}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-[var(--color-surface-secondary)]/50 transition-colors group"
              >
                <div className="rounded-lg p-1.5" style={{ backgroundColor: `${config.color}15` }}>
                  <Icon className="h-4 w-4" style={{ color: config.color }} />
                </div>
                <span className="text-[13px] text-[var(--color-text-primary)] flex-1">{item.label}</span>
                <span
                  className="text-[11px] font-semibold px-2 py-0.5 rounded-full min-w-[20px] text-center"
                  style={{ backgroundColor: `${config.color}15`, color: config.color }}
                >
                  {item.count}
                </span>
              </Link>
            )
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <div className="rounded-full bg-[var(--color-success)]/10 p-3 mb-3">
            <AlertCircle className="h-5 w-5 text-[var(--color-success)]" />
          </div>
          <p className="text-sm font-medium text-[var(--color-text-primary)]">All clear</p>
          <p className="text-xs text-[var(--color-text-muted)] mt-1">No issues require attention</p>
        </div>
      )}
    </GlassCard>
  )
}
