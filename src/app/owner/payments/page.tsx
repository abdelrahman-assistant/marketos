import { AlertCircle, DollarSign, Users, CreditCard, TrendingUp } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { OwnerPageHeader } from '../OwnerPageHeader'
import { getAdminPayments, getAdminSubscriptions } from '@/lib/actions/admin'

export default async function OwnerPaymentsPage() {
  let payments: Awaited<ReturnType<typeof getAdminPayments>> | null = null
  let subs: Awaited<ReturnType<typeof getAdminSubscriptions>> | null = null
  let error: string | null = null

  try {
    const [p, s] = await Promise.all([
      getAdminPayments(),
      getAdminSubscriptions(),
    ])
    payments = p
    subs = s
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

  const activeSubs = (subs || []).filter((s) => s.status === 'active')
  const totalRevenue = (payments || []).reduce((sum, p) => sum + p.amount, 0)
  const mrr = activeSubs.reduce((sum, s) => sum + s.amount, 0)
  const completedPayments = (payments || []).filter((p) => p.status === 'completed')

  return (
    <div>
      <OwnerPageHeader title="Payments" description={`${(payments || []).length} payment records.`} />

      <div className="grid sm:grid-cols-4 gap-4 mb-6">
        <Card>
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-[var(--color-primary)]/10 p-2.5">
              <DollarSign className="h-5 w-5 text-[var(--color-primary)]" />
            </div>
            <div>
              <p className="text-xs text-[var(--color-text-muted)]">MRR</p>
              <p className="text-xl font-bold text-[var(--color-text-primary)]">{mrr.toLocaleString()} EGP</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-[var(--color-success)]/10 p-2.5">
              <TrendingUp className="h-5 w-5 text-[var(--color-success)]" />
            </div>
            <div>
              <p className="text-xs text-[var(--color-text-muted)]">Total Revenue</p>
              <p className="text-xl font-bold text-[var(--color-text-primary)]">{totalRevenue.toLocaleString()} EGP</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-[var(--color-info)]/10 p-2.5">
              <Users className="h-5 w-5 text-[var(--color-info)]" />
            </div>
            <div>
              <p className="text-xs text-[var(--color-text-muted)]">Active Subscribers</p>
              <p className="text-xl font-bold text-[var(--color-text-primary)]">{activeSubs.length}</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-[var(--color-warning)]/10 p-2.5">
              <CreditCard className="h-5 w-5 text-[var(--color-warning)]" />
            </div>
            <div>
              <p className="text-xs text-[var(--color-text-muted)]">Completed Payments</p>
              <p className="text-xl font-bold text-[var(--color-text-primary)]">{completedPayments.length}</p>
            </div>
          </div>
        </Card>
      </div>

      {payments && payments.length > 0 ? (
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
                {payments.map((p, i) => (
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
