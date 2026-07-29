import { AlertCircle } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { OwnerPageHeader } from '../OwnerPageHeader'
import { getAdminSubscriptions } from '@/lib/actions/admin'

export default async function OwnerSubscriptionsPage() {
  let data: Awaited<ReturnType<typeof getAdminSubscriptions>> | null = null
  let error: string | null = null

  try {
    data = await getAdminSubscriptions()
  } catch (e) {
    error = e instanceof Error ? e.message : 'Failed to load subscriptions'
  }

  if (error) {
    return (
      <div>
        <OwnerPageHeader title="Subscriptions" description="Active and past subscriptions." />
        <div className="flex items-center gap-2 p-4 rounded-[var(--radius-md)] bg-[var(--color-danger)]/10 text-sm text-[var(--color-danger)]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      </div>
    )
  }

  return (
    <div>
      <OwnerPageHeader
        title="Subscriptions"
        description={`Active and past subscriptions.${data ? ` ${data.length} records.` : ''}`}
      />
      {data && data.length > 0 ? (
        <Card padding={false}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)]">
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--color-text-muted)]">User</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--color-text-muted)]">Plan</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--color-text-muted)]">Status</th>
                  <th className="text-right py-3 px-4 text-xs font-medium text-[var(--color-text-muted)]">Amount</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--color-text-muted)]">Started</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--color-text-muted)]">Expires</th>
                </tr>
              </thead>
              <tbody>
                {data.map((s, i) => (
                  <tr key={i} className="border-b border-[var(--color-border)] last:border-0 hover:bg-[var(--color-surface-secondary)]/50 transition-colors">
                    <td className="py-3 px-4 text-xs text-[var(--color-text-secondary)]">{s.userEmail || s.userId}</td>
                    <td className="py-3 px-4">
                      <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-[var(--color-primary)]/10 text-[var(--color-primary)]">{s.plan}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`text-xs capitalize ${s.status === 'active' ? 'text-[var(--color-success)]' : 'text-[var(--color-text-muted)]'}`}>{s.status}</span>
                    </td>
                    <td className="py-3 px-4 text-right text-xs text-[var(--color-text-primary)]">{s.amount} EGP</td>
                    <td className="py-3 px-4 text-xs text-[var(--color-text-muted)]">{new Date(s.startedAt).toLocaleDateString()}</td>
                    <td className="py-3 px-4 text-xs text-[var(--color-text-muted)]">{s.expiresAt ? new Date(s.expiresAt).toLocaleDateString() : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <Card>
          <div className="flex items-center justify-center py-12">
            <p className="text-sm text-[var(--color-text-muted)]">No subscriptions found.</p>
          </div>
        </Card>
      )}
    </div>
  )
}
