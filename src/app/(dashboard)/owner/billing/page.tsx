import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { Card } from '@/components/ui/Card'
import { DollarSign, Users, CreditCard } from 'lucide-react'

export default async function OwnerBillingPage() {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  if (user.email !== 'owner@marketos.com') redirect('/')

  const { data: allSubs } = await supabase
    .from('subscriptions')
    .select('*, plans(name, price_egp)')
    .in('status', ['active', 'canceled'])

  const subs = (allSubs || []) as Array<{
    id: string
    user_id: string
    plan_id: string
    status: string
    started_at: string
    expires_at: string | null
    amount_egp: number | null
    plans: { name: string; price_egp: number } | null
  }>

  const activeSubs = subs.filter((s) => s.status === 'active')
  const totalRevenue = activeSubs.reduce((acc, s) => acc + (s.amount_egp || s.plans?.price_egp || 0), 0)

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-[var(--color-text-primary)]">Billing</h1>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <Card>
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-[var(--color-primary)]/10 p-2.5">
              <Users className="h-5 w-5 text-[var(--color-primary)]" />
            </div>
            <div>
              <p className="text-xs text-[var(--color-text-muted)]">Active subscribers</p>
              <p className="text-xl font-bold text-[var(--color-text-primary)]">{activeSubs.length}</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-[var(--color-success)]/10 p-2.5">
              <DollarSign className="h-5 w-5 text-[var(--color-success)]" />
            </div>
            <div>
              <p className="text-xs text-[var(--color-text-muted)]">Monthly revenue</p>
              <p className="text-xl font-bold text-[var(--color-text-primary)]">{totalRevenue} EGP</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-[var(--color-warning)]/10 p-2.5">
              <CreditCard className="h-5 w-5 text-[var(--color-warning)]" />
            </div>
            <div>
              <p className="text-xs text-[var(--color-text-muted)]">Total subscriptions</p>
              <p className="text-xl font-bold text-[var(--color-text-primary)]">{subs.length}</p>
            </div>
          </div>
        </Card>
      </div>

      <Card>
        <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-4">Recent transactions</h2>
        {subs.length === 0 ? (
          <p className="text-sm text-[var(--color-text-muted)] text-center py-6">No subscriptions yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)]">
                  <th className="text-left py-2 pr-4 text-xs font-medium text-[var(--color-text-muted)]">User ID</th>
                  <th className="text-left py-2 px-4 text-xs font-medium text-[var(--color-text-muted)]">Plan</th>
                  <th className="text-left py-2 px-4 text-xs font-medium text-[var(--color-text-muted)]">Status</th>
                  <th className="text-left py-2 px-4 text-xs font-medium text-[var(--color-text-muted)]">Amount</th>
                  <th className="text-left py-2 pl-4 text-xs font-medium text-[var(--color-text-muted)]">Started</th>
                </tr>
              </thead>
              <tbody>
                {subs.map((s) => (
                  <tr key={s.id} className="border-b border-[var(--color-border)] last:border-0">
                    <td className="py-2 pr-4 text-[var(--color-text-primary)] font-mono text-xs">{s.user_id.slice(0, 8)}...</td>
                    <td className="py-2 px-4 text-[var(--color-text-secondary)] capitalize">{s.plans?.name || '—'}</td>
                    <td className="py-2 px-4">
                      <span className={`text-xs capitalize ${
                        s.status === 'active' ? 'text-[var(--color-success)]' : 'text-[var(--color-text-muted)]'
                      }`}>{s.status}</span>
                    </td>
                    <td className="py-2 px-4 text-[var(--color-text-secondary)]">{s.amount_egp || s.plans?.price_egp || 0} EGP</td>
                    <td className="py-2 pl-4 text-[var(--color-text-muted)] text-xs">
                      {new Date(s.started_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
