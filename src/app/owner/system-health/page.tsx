import { CheckCircle, XCircle, AlertTriangle } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { OwnerPageHeader } from '../OwnerPageHeader'
import { getSystemHealth } from '@/lib/actions/system-health'

export default async function OwnerSystemHealthPage() {
  const checks = await getSystemHealth()

  const icon = (status: string) => {
    if (status === 'healthy') return <CheckCircle className="h-4 w-4 text-[var(--color-success)]" />
    if (status === 'degraded') return <AlertTriangle className="h-4 w-4 text-[var(--color-warning)]" />
    return <XCircle className="h-4 w-4 text-[var(--color-danger)]" />
  }

  const healthy = checks.filter((c) => c.status === 'healthy').length
  const degraded = checks.filter((c) => c.status === 'degraded').length
  const down = checks.filter((c) => c.status !== 'healthy' && c.status !== 'degraded').length

  return (
    <div>
      <OwnerPageHeader title="System Health" description="Monitor platform service status." />
      <div className="grid grid-cols-3 gap-4 mb-6">
        <Card>
          <p className="text-xs text-[var(--color-text-muted)] mb-1">Healthy</p>
          <p className="text-xl font-bold text-[var(--color-success)]">{healthy}</p>
        </Card>
        <Card>
          <p className="text-xs text-[var(--color-text-muted)] mb-1">Degraded</p>
          <p className="text-xl font-bold text-[var(--color-warning)]">{degraded}</p>
        </Card>
        <Card>
          <p className="text-xs text-[var(--color-text-muted)] mb-1">Down / Unconfigured</p>
          <p className="text-xl font-bold text-[var(--color-danger)]">{down}</p>
        </Card>
      </div>
      <div className="space-y-2">
        {checks.map((c) => (
          <Card key={c.name}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {icon(c.status)}
                <span className="text-sm font-medium text-[var(--color-text-primary)]">{c.name}</span>
              </div>
              <span className={`text-xs ${
                c.status === 'healthy' ? 'text-[var(--color-success)]' :
                c.status === 'degraded' ? 'text-[var(--color-warning)]' :
                'text-[var(--color-danger)]'
              }`}>{c.detail}</span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
