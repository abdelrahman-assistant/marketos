import { AlertCircle } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { OwnerPageHeader } from '../OwnerPageHeader'
import { getAdminPayments } from '@/lib/actions/admin'

export default async function OwnerPaymentsPage() {
  let data: Awaited<ReturnType<typeof getAdminPayments>> | null = null
  let error: string | null = null

  try {
    data = await getAdminPayments()
  } catch (e) {
    error = e instanceof Error ? e.message : 'Failed to load payments'
  }

  if (error) {
    return (
      <div>
        <OwnerPageHeader title="Payments" description="Payment transactions across the platform." />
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
        title="Payments"
        description={`Payment transactions.${data ? ` ${data.length} records.` : ''}`}
      />
      {data && data.length > 0 ? (
        <Card padding={false}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)]">
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--color-text-muted)]">User</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--color-text-muted)]">Plan</th>
                  <th className="text-right py-3 px-4 text-xs font-medium text-[var(--color-text-muted)]">Amount</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--color-text-muted)]">Status</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--color-text-muted)]">Date</th>
                </tr>
              </thead>
              <tbody>
                {data.map((p, i) => (
                  <tr key={i} className="border-b border-[var(--color-border)] last:border-0 hover:bg-[var(--color-surface-secondary)]/50 transition-colors">
                    <td className="py-3 px-4 text-xs text-[var(--color-text-secondary)]">{p.userEmail || p.id}</td>
                    <td className="py-3 px-4 text-xs text-[var(--color-text-primary)]">{p.plan}</td>
                    <td className="py-3 px-4 text-right text-xs text-[var(--color-text-primary)]">{p.amount} EGP</td>
                    <td className="py-3 px-4">
                      <span className={`text-xs capitalize ${p.status === 'completed' ? 'text-[var(--color-success)]' : 'text-[var(--color-text-muted)]'}`}>{p.status}</span>
                    </td>
                    <td className="py-3 px-4 text-xs text-[var(--color-text-muted)]">{new Date(p.date).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <Card>
          <div className="flex items-center justify-center py-12">
            <p className="text-sm text-[var(--color-text-muted)]">No payment records found.</p>
          </div>
        </Card>
      )}
    </div>
  )
}
