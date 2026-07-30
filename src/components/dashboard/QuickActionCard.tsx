import { ArrowUpRight } from 'lucide-react'
import Link from 'next/link'
import { GlassCard } from './GlassCard'

interface QuickActionCardProps {
  href: string
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>
  label: string
  description: string
  count?: number | string
  countLabel?: string
  color?: string
}

export function QuickActionCard({
  href,
  icon: Icon,
  label,
  description,
  count,
  countLabel,
  color = 'var(--color-primary)',
}: QuickActionCardProps) {
  return (
    <Link href={href} className="block group">
      <GlassCard hover className="h-full">
        <div className="flex items-start gap-4">
          <div
            className="rounded-xl p-3 shrink-0"
            style={{ backgroundColor: `${color}15` }}
          >
            <Icon className="h-5 w-5" style={{ color }} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-[var(--color-text-primary)]">{label}</p>
            <p className="text-xs text-[var(--color-text-muted)] mt-0.5">{description}</p>
            {count !== undefined && (
              <div className="flex items-center gap-1.5 mt-2">
                <span className="text-lg font-bold text-[var(--color-text-primary)] tracking-tight">{count}</span>
                {countLabel && (
                  <span className="text-[11px] text-[var(--color-text-muted)]">{countLabel}</span>
                )}
              </div>
            )}
          </div>
          <ArrowUpRight className="h-4 w-4 text-[var(--color-text-muted)] mt-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
        </div>
      </GlassCard>
    </Link>
  )
}
