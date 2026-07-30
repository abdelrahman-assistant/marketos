import { CheckCircle, XCircle, AlertTriangle, Info, ExternalLink } from 'lucide-react'
import Link from 'next/link'
import { GlassCard } from './GlassCard'
import type { ServiceCheck } from '@/lib/actions/system-health'

function HealthDot({ status }: { status: ServiceCheck['status'] }) {
  const colors: Record<string, string> = {
    healthy: 'bg-[var(--color-success)] shadow-[0_0_6px_var(--color-success)]',
    degraded: 'bg-[var(--color-warning)] shadow-[0_0_6px_var(--color-warning)]',
    down: 'bg-[var(--color-danger)] shadow-[0_0_6px_var(--color-danger)]',
    unknown: 'bg-[var(--color-text-muted)]',
  }
  return (
    <span className={`inline-block h-2 w-2 rounded-full ${colors[status] || colors.unknown}`} />
  )
}

function StatusIcon({ status }: { status: ServiceCheck['status'] }) {
  if (status === 'healthy') return <CheckCircle className="h-3.5 w-3.5 text-[var(--color-success)]" />
  if (status === 'degraded') return <AlertTriangle className="h-3.5 w-3.5 text-[var(--color-warning)]" />
  if (status === 'down') return <XCircle className="h-3.5 w-3.5 text-[var(--color-danger)]" />
  return <Info className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
}

interface HealthStatusListProps {
  checks: ServiceCheck[]
}

export function HealthStatusList({ checks }: HealthStatusListProps) {
  const healthy = checks.filter((c) => c.status === 'healthy').length
  const total = checks.length

  return (
    <GlassCard>
      <div className="flex items-center justify-between mb-5">
        <h3 className="text-sm font-semibold text-[var(--color-text-primary)]">System Health</h3>
        <span className="text-xs text-[var(--color-text-muted)]">
          {healthy}/{total} operational
        </span>
      </div>
      <div className="space-y-3">
        {checks.map((check) => (
          <div
            key={check.name}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-[var(--color-surface-secondary)]/50"
          >
            <HealthDot status={check.status} />
            <span className="text-[13px] text-[var(--color-text-primary)] font-medium flex-1 min-w-0 truncate">
              {check.name}
            </span>
            <StatusIcon status={check.status} />
            <span className="text-[11px] text-[var(--color-text-muted)] max-w-[160px] truncate">
              {check.detail}
            </span>
          </div>
        ))}
      </div>
      <Link
        href="/owner/system-health"
        className="flex items-center gap-1 mt-4 text-xs font-medium text-[var(--color-primary)] hover:underline"
      >
        Full details <ExternalLink className="h-3 w-3" />
      </Link>
    </GlassCard>
  )
}
