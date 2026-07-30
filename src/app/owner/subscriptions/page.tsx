'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import {
  CreditCard, Search, MoreHorizontal, Eye,
  AlertCircle, CheckCircle, Ban, XCircle,
  ChevronLeft, ChevronRight, ArrowUpDown,
} from 'lucide-react'
import { useToast } from '@/components/ui/Toast'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Skeleton, SkeletonCard } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { OwnerPageHeader } from '../OwnerPageHeader'
import { Drawer } from '@/components/ui/Drawer'
import {
  getSubscriptionsList,
  getSubscriptionDetail,
  getSubscriptionStats,
  adminChangePlan,
  adminCancelSubscription,
  adminReactivateSubscription,
  type SubscriptionListRow,
  type SubscriptionDetail,
  type SubscriptionStats,
} from '@/lib/actions/admin-subscriptions'
import { getPlansForFilter, getPlansList, type PlanListRow } from '@/lib/actions/admin-plans'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'

const PAGE_SIZE = 20

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    active: 'bg-[var(--color-success)]/10 text-[var(--color-success)]',
    trial: 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]',
    canceled: 'bg-[var(--color-warning)]/10 text-[var(--color-warning)]',
    expired: 'bg-[var(--color-danger)]/10 text-[var(--color-danger)]',
    pending: 'bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)]',
  }
  const icons: Record<string, any> = {
    active: CheckCircle, trial: CheckCircle, canceled: Ban, expired: XCircle, pending: AlertCircle,
  }
  const Icon = icons[status] || AlertCircle
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${styles[status] || styles.pending}`}>
      <Icon className="h-3 w-3" />
      {status}
    </span>
  )
}

function SortHeader({ label, sortKey, currentSort, currentOrder, onSort }: {
  label: string; sortKey: string; currentSort: string; currentOrder: string; onSort: (key: string) => void
}) {
  const active = currentSort === sortKey
  return (
    <button
      onClick={() => onSort(sortKey)}
      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors cursor-pointer"
    >
      {label}
      <ArrowUpDown className={`h-3 w-3 transition-opacity ${active ? 'opacity-100' : 'opacity-40'}`} />
    </button>
  )
}

function ActionsMenu({ sub, onView, onChangePlan, onCancel, onReactivate }: {
  sub: SubscriptionListRow
  onView: (s: SubscriptionListRow) => void
  onChangePlan: (s: SubscriptionListRow) => void
  onCancel: (s: SubscriptionListRow) => void
  onReactivate: (s: SubscriptionListRow) => void
}) {
  const [open, setOpen] = useState(false)

  const actions: { label: string; icon: any; onClick: () => void; danger?: boolean }[] = [
    { label: 'View details', icon: Eye, onClick: () => { onView(sub); setOpen(false) } },
    { label: 'Change plan', icon: CreditCard, onClick: () => { onChangePlan(sub); setOpen(false) } },
  ]

  if (sub.status === 'active' || sub.status === 'trial') {
    actions.push({ label: 'Cancel', icon: Ban, onClick: () => { onCancel(sub); setOpen(false) }, danger: true })
  } else if (sub.status === 'canceled') {
    actions.push({ label: 'Reactivate', icon: CheckCircle, onClick: () => { onReactivate(sub); setOpen(false) } })
  }

  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)}
        className="p-1 rounded-[var(--radius-sm)] hover:bg-[var(--color-surface-secondary)] transition-colors cursor-pointer">
        <MoreHorizontal className="h-4 w-4 text-[var(--color-text-muted)]" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full mt-1 z-20 min-w-[140px] bg-[var(--color-surface-primary)] border border-[var(--color-border)] rounded-[var(--radius-md)] shadow-lg py-1">
            {actions.map((a) => (
              <button key={a.label} onClick={a.onClick}
                className={`w-full flex items-center gap-2 px-3 py-2 text-xs transition-colors cursor-pointer ${
                  a.danger ? 'text-[var(--color-danger)] hover:bg-[var(--color-danger)]/10' : 'text-[var(--color-text-primary)] hover:bg-[var(--color-surface-secondary)]'
                }`}>
                <a.icon className="h-3.5 w-3.5" />
                {a.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function SkeletonTable() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
      </div>
      <Card padding={false}>
        <div className="divide-y divide-[var(--color-border)]">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 p-4">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-12 ml-auto" />
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}

export default function OwnerSubscriptionsPage() {
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [subscriptions, setSubscriptions] = useState<SubscriptionListRow[]>([])
  const [total, setTotal] = useState(0)
  const [stats, setStats] = useState<SubscriptionStats>({ total: 0, active: 0, trial: 0, canceled: 0, expired: 0 })
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [planFilter, setPlanFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [plans, setPlans] = useState<string[]>([])
  const [sort, setSort] = useState('started_at')
  const [order, setOrder] = useState('desc')
  const [page, setPage] = useState(1)
  const [error, setError] = useState<string | null>(null)
  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const totalPages = Math.ceil(total / PAGE_SIZE)

  useEffect(() => {
    getSubscriptionStats().then(setStats).catch(() => {})
    getPlansForFilter().then(setPlans).catch(() => { setPlans([]); toast('warning', 'Could not load plans') })
  }, [])

  const fetchSubscriptions = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await getSubscriptionsList({
        search: debouncedSearch, plan: planFilter, status: statusFilter,
        sort, order, page, pageSize: PAGE_SIZE,
      })
      setSubscriptions(result.data)
      setTotal(result.total)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load subscriptions')
      setSubscriptions([])
      setTotal(0)
    } finally { setLoading(false) }
  }, [debouncedSearch, planFilter, statusFilter, sort, order, page])

  const loadData = useCallback(() => { fetchSubscriptions() }, [fetchSubscriptions])

  useEffect(() => { loadData() }, [loadData])

  useEffect(() => {
    clearTimeout(searchTimer.current)
    searchTimer.current = setTimeout(() => { setDebouncedSearch(search); setPage(1) }, 300)
    return () => clearTimeout(searchTimer.current)
  }, [search])

  function handleSort(key: string) {
    if (sort === key) { setOrder(order === 'asc' ? 'desc' : 'asc') }
    else { setSort(key); setOrder('desc') }
    setPage(1)
  }

  const [detailSub, setDetailSub] = useState<string | null>(null)
  const [changePlanSub, setChangePlanSub] = useState<SubscriptionListRow | null>(null)
  const [cancelSub, setCancelSub] = useState<SubscriptionListRow | null>(null)
  const [reactivateSub, setReactivateSub] = useState<SubscriptionListRow | null>(null)

  return (
    <div>
      <div className="flex items-start justify-between mb-6">
        <OwnerPageHeader title="Subscriptions" description="Monitor and manage all platform subscriptions." />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <Card><p className="text-xs text-[var(--color-text-muted)] mb-1">Total</p><p className="text-xl font-bold text-[var(--color-text-primary)]">{stats.total}</p></Card>
        <Card><p className="text-xs text-[var(--color-text-muted)] mb-1">Active</p><p className="text-xl font-bold text-[var(--color-success)]">{stats.active}</p></Card>
        <Card><p className="text-xs text-[var(--color-text-muted)] mb-1">Trial</p><p className="text-xl font-bold text-[var(--color-primary)]">{stats.trial}</p></Card>
        <Card><p className="text-xs text-[var(--color-text-muted)] mb-1">Canceled</p><p className="text-xl font-bold text-[var(--color-warning)]">{stats.canceled}</p></Card>
      </div>

      <Card className="mb-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-text-muted)]" />
            <input value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by email..."
              className="w-full h-9 pl-9 pr-3 text-sm bg-[var(--color-surface-secondary)] border border-[var(--color-border)] rounded-[var(--radius-md)] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]" />
          </div>
          <select value={planFilter} onChange={(e) => { setPlanFilter(e.target.value); setPage(1) }}
            className="h-9 px-3 text-sm bg-[var(--color-surface-secondary)] border border-[var(--color-border)] rounded-[var(--radius-md)] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]">
            <option value="all">All plans</option>
            {plans.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}
            className="h-9 px-3 text-sm bg-[var(--color-surface-secondary)] border border-[var(--color-border)] rounded-[var(--radius-md)] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]">
            <option value="all">All status</option>
            <option value="active">Active</option>
            <option value="trial">Trial</option>
            <option value="canceled">Canceled</option>
            <option value="expired">Expired</option>
          </select>
        </div>
      </Card>

      {error ? (
        <Card>
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <AlertCircle className="h-8 w-8 text-[var(--color-danger)]" />
            <p className="text-sm text-[var(--color-danger)]">{error}</p>
            <Button onClick={loadData}>Retry</Button>
          </div>
        </Card>
      ) : loading ? (
        <SkeletonTable />
      ) : subscriptions.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="No subscriptions found"
          description={search || planFilter !== 'all' || statusFilter !== 'all' ? 'Try adjusting your filters.' : 'No users have subscribed yet.'}
          actionLabel={search || planFilter !== 'all' || statusFilter !== 'all' ? 'Clear filters' : undefined}
          onAction={() => { setSearch(''); setPlanFilter('all'); setStatusFilter('all'); setDebouncedSearch('') }}
        />
      ) : (
        <>
          <Card padding={false}>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--color-border)]">
                    <th className="text-left py-3 px-4">Customer</th>
                    <th className="text-left py-3 px-4">Plan</th>
                    <th className="text-left py-3 px-4">
                      <SortHeader label="Status" sortKey="status" currentSort={sort} currentOrder={order} onSort={handleSort} />
                    </th>
                    <th className="text-left py-3 px-4 hidden md:table-cell">Amount</th>
                    <th className="text-left py-3 px-4 hidden lg:table-cell">
                      <SortHeader label="Started" sortKey="started_at" currentSort={sort} currentOrder={order} onSort={handleSort} />
                    </th>
                    <th className="text-left py-3 px-4 hidden lg:table-cell">
                      <SortHeader label="Expires" sortKey="expires_at" currentSort={sort} currentOrder={order} onSort={handleSort} />
                    </th>
                    <th className="text-right py-3 px-4 w-10" />
                  </tr>
                </thead>
                <tbody>
                  {subscriptions.map((s) => (
                    <tr key={s.id} className="border-b border-[var(--color-border)] last:border-0 hover:bg-[var(--color-surface-secondary)]/50 transition-colors">
                      <td className="py-3 px-4">
                        <span className="text-[var(--color-text-primary)]">{s.user_email || s.user_id.slice(0, 8)}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-xs font-medium capitalize text-[var(--color-text-primary)]">{s.plan_name}</span>
                      </td>
                      <td className="py-3 px-4"><StatusBadge status={s.status} /></td>
                      <td className="py-3 px-4 hidden md:table-cell text-[var(--color-text-primary)]">
                        {s.amount_egp ? `${s.amount_egp} EGP` : '—'}
                      </td>
                      <td className="py-3 px-4 hidden lg:table-cell text-xs text-[var(--color-text-muted)]">
                        {new Date(s.started_at).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4 hidden lg:table-cell text-xs text-[var(--color-text-muted)]">
                        {s.expires_at ? new Date(s.expires_at).toLocaleDateString() : '—'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <ActionsMenu
                          sub={s}
                          onView={(s) => setDetailSub(s.id)}
                          onChangePlan={(s) => setChangePlanSub(s)}
                          onCancel={(s) => setCancelSub(s)}
                          onReactivate={(s) => setReactivateSub(s)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="flex items-center justify-between mt-4">
            <p className="text-xs text-[var(--color-text-muted)]">{total} subscription{total !== 1 ? 's' : ''}</p>
            <div className="flex items-center gap-2">
              <Button variant="ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="text-xs text-[var(--color-text-muted)]">Page {page} of {totalPages || 1}</span>
              <Button variant="ghost" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </>
      )}

      <SubscriptionDetailDrawer subId={detailSub} onClose={() => setDetailSub(null)} />
      <ChangePlanDrawer sub={changePlanSub} onClose={() => setChangePlanSub(null)} onSaved={() => { setChangePlanSub(null); loadData() }} />

      <ConfirmDialog
        open={!!cancelSub}
        onClose={() => setCancelSub(null)}
        onConfirm={async () => {
          if (!cancelSub) return
          try {
            await adminCancelSubscription(cancelSub.id)
            setCancelSub(null)
            toast('success', 'Subscription canceled')
            loadData()
          } catch (e) {
            toast('error', e instanceof Error ? e.message : 'Failed')
          }
        }}
        title="Cancel subscription"
        message="This will mark the subscription as canceled."
        confirmLabel="Cancel"
        variant="danger"
      />

      <ConfirmDialog
        open={!!reactivateSub}
        onClose={() => setReactivateSub(null)}
        onConfirm={async () => {
          if (!reactivateSub) return
          try {
            await adminReactivateSubscription(reactivateSub.id)
            setReactivateSub(null)
            toast('success', 'Subscription reactivated')
            loadData()
          } catch (e) {
            toast('error', e instanceof Error ? e.message : 'Failed')
          }
        }}
        title="Reactivate subscription"
        message="This will restore the subscription to active status."
        confirmLabel="Reactivate"
        variant="warning"
      />
    </div>
  )
}

function SubscriptionDetailDrawer({ subId, onClose }: { subId: string | null; onClose: () => void }) {
  const [data, setData] = useState<SubscriptionDetail | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!subId) { setData(null); return }
    setLoading(true)
    getSubscriptionDetail(subId).then((d) => { setData(d); setLoading(false) }).catch(() => setLoading(false))
  }, [subId])

  return (
    <Drawer open={!!subId} onClose={onClose} title="Subscription Details" wide>
      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-5 w-full" />)}
        </div>
      ) : data ? (
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-[var(--color-primary)]/10 flex items-center justify-center">
              <CreditCard className="h-5 w-5 text-[var(--color-primary)]" />
            </div>
            <div>
              <p className="text-sm font-medium text-[var(--color-text-primary)]">{data.user_email || data.user_id}</p>
              <StatusBadge status={data.status} />
            </div>
          </div>

          <Card>
            <div className="divide-y divide-[var(--color-border)]">
              <div className="flex items-start gap-3 py-2 px-4">
                <CreditCard className="h-4 w-4 text-[var(--color-text-muted)] mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-[var(--color-text-muted)]">Plan</p>
                  <p className="text-sm text-[var(--color-text-primary)] capitalize">{data.plan_name} — {data.plan_price} EGP</p>
                </div>
              </div>
              <div className="flex items-start gap-3 py-2 px-4">
                <AlertCircle className="h-4 w-4 text-[var(--color-text-muted)] mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-[var(--color-text-muted)]">Amount</p>
                  <p className="text-sm text-[var(--color-text-primary)]">{data.amount_egp ? `${data.amount_egp} EGP` : '—'}</p>
                </div>
              </div>
              <div className="flex items-start gap-3 py-2 px-4">
                <CheckCircle className="h-4 w-4 text-[var(--color-text-muted)] mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-[var(--color-text-muted)]">Started</p>
                  <p className="text-sm text-[var(--color-text-primary)]">{new Date(data.started_at).toLocaleString()}</p>
                </div>
              </div>
              {data.trial_ends_at && (
                <div className="flex items-start gap-3 py-2 px-4">
                  <AlertCircle className="h-4 w-4 text-[var(--color-text-muted)] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-[var(--color-text-muted)]">Trial ends</p>
                    <p className="text-sm text-[var(--color-text-primary)]">{new Date(data.trial_ends_at).toLocaleString()}</p>
                  </div>
                </div>
              )}
              {data.expires_at && (
                <div className="flex items-start gap-3 py-2 px-4">
                  <AlertCircle className="h-4 w-4 text-[var(--color-text-muted)] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-[var(--color-text-muted)]">Expires</p>
                    <p className="text-sm text-[var(--color-text-primary)]">{new Date(data.expires_at).toLocaleString()}</p>
                  </div>
                </div>
              )}
              {data.canceled_at && (
                <div className="flex items-start gap-3 py-2 px-4">
                  <Ban className="h-4 w-4 text-[var(--color-text-muted)] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-[var(--color-text-muted)]">Canceled</p>
                    <p className="text-sm text-[var(--color-text-primary)]">{new Date(data.canceled_at).toLocaleString()}</p>
                  </div>
                </div>
              )}
            </div>
          </Card>

          {data.events && data.events.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-[var(--color-text-primary)] mb-3">Event History</h3>
              <Card>
                <div className="divide-y divide-[var(--color-border)]">
                  {data.events.map((e) => (
                    <div key={`${e.event_type}-${e.created_at}`} className="flex items-center justify-between py-2 px-4">
                      <div>
                        <p className="text-xs text-[var(--color-text-primary)] font-medium">{e.event_type.replace(/_/g, ' ')}</p>
                        {e.from_status && e.to_status && (
                          <p className="text-xs text-[var(--color-text-muted)]">{e.from_status} → {e.to_status}</p>
                        )}
                      </div>
                      <p className="text-xs text-[var(--color-text-muted)]">{new Date(e.created_at).toLocaleDateString()}</p>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}
        </div>
      ) : (
        <div className="flex items-center justify-center py-12">
          <p className="text-sm text-[var(--color-text-muted)]">No data</p>
        </div>
      )}
    </Drawer>
  )
}

function ChangePlanDrawer({ sub, onClose, onSaved }: {
  sub: SubscriptionListRow | null; onClose: () => void; onSaved: () => void
}) {
  const { toast } = useToast()
  const [plans, setPlans] = useState<PlanListRow[]>([])
  const [selectedPlanId, setSelectedPlanId] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!sub) return
    getPlansList({ status: 'active', pageSize: 50 })
      .then((result) => {
        setPlans(result.data)
        setSelectedPlanId(result.data[0]?.id || '')
      })
      .catch(() => toast('warning', 'Could not load plans'))
  }, [sub])

  async function handleSave() {
    if (!sub || !selectedPlanId) return
    setSaving(true)
    try {
      await adminChangePlan(sub.id, selectedPlanId)
      toast('success', 'Plan changed')
      onSaved()
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Failed')
    } finally { setSaving(false) }
  }

  return (
    <Drawer open={!!sub} onClose={onClose} title="Change plan">
      {sub && (
        <div className="space-y-4">
          <p className="text-sm text-[var(--color-text-secondary)]">
            Change subscription for <strong>{sub.user_email || sub.user_id}</strong>
          </p>
          <p className="text-xs text-[var(--color-text-muted)]">
            Current plan: <span className="capitalize">{sub.plan_name}</span>
          </p>
          <div>
            <label className="text-xs font-medium text-[var(--color-text-muted)] mb-1 block">New plan</label>
            <select value={selectedPlanId} onChange={(e) => setSelectedPlanId(e.target.value)}
              className="w-full h-9 px-3 text-sm bg-[var(--color-surface-secondary)] border border-[var(--color-border)] rounded-[var(--radius-md)] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]">
              {plans.map((p) => (
                <option key={p.id} value={p.id}>{p.name} — {p.price_egp === 0 ? 'Free' : `${p.price_egp} EGP`}</option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={onClose}>Cancel</Button>
            <Button onClick={handleSave} loading={saving}>Change plan</Button>
          </div>
        </div>
      )}
    </Drawer>
  )
}
