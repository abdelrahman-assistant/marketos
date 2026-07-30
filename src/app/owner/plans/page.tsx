'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import {
  Box, Search, Plus, MoreHorizontal, Eye, Pencil,
  AlertCircle, CheckCircle, XCircle, Archive, RotateCcw,
  ChevronLeft, ChevronRight, ArrowUpDown,
} from 'lucide-react'
import { useToast } from '@/components/ui/Toast'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Skeleton, SkeletonCard } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { OwnerPageHeader } from '../OwnerPageHeader'
import { Drawer } from '@/components/ui/Drawer'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import {
  getPlansList,
  getPlanDetail,
  createPlan,
  updatePlan,
  archivePlan,
  restorePlan,
  type PlanListRow,
} from '@/lib/actions/admin-plans'

const PAGE_SIZE = 20

function formatPrice(price: number) {
  return price === 0 ? 'Free' : `${price} EGP`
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

function ActionsMenu({ plan, onView, onEdit, onArchive, onRestore }: {
  plan: PlanListRow
  onView: (p: PlanListRow) => void
  onEdit: (p: PlanListRow) => void
  onArchive: (p: PlanListRow) => void
  onRestore: (p: PlanListRow) => void
}) {
  const [open, setOpen] = useState(false)

  const actions: { label: string; icon: any; onClick: () => void; danger?: boolean }[] = [
    { label: 'View details', icon: Eye, onClick: () => { onView(plan); setOpen(false) } },
    { label: 'Edit', icon: Pencil, onClick: () => { onEdit(plan); setOpen(false) } },
  ]

  if (plan.is_active) {
    actions.push({ label: 'Archive', icon: Archive, onClick: () => { onArchive(plan); setOpen(false) }, danger: true })
  } else {
    actions.push({ label: 'Restore', icon: RotateCcw, onClick: () => { onRestore(plan); setOpen(false) } })
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="p-1 rounded-[var(--radius-sm)] hover:bg-[var(--color-surface-secondary)] transition-colors cursor-pointer"
      >
        <MoreHorizontal className="h-4 w-4 text-[var(--color-text-muted)]" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full mt-1 z-20 min-w-[140px] bg-[var(--color-surface-primary)] border border-[var(--color-border)] rounded-[var(--radius-md)] shadow-lg py-1">
            {actions.map((a) => (
              <button
                key={a.label}
                onClick={a.onClick}
                className={`w-full flex items-center gap-2 px-3 py-2 text-xs transition-colors cursor-pointer ${
                  a.danger
                    ? 'text-[var(--color-danger)] hover:bg-[var(--color-danger)]/10'
                    : 'text-[var(--color-text-primary)] hover:bg-[var(--color-surface-secondary)]'
                }`}
              >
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
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 p-4">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-4 w-12" />
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-4 w-12 ml-auto" />
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}

export default function OwnerPlansPage() {
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [plans, setPlans] = useState<PlanListRow[]>([])
  const [total, setTotal] = useState(0)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [sort, setSort] = useState('sort_order')
  const [order, setOrder] = useState('asc')
  const [page, setPage] = useState(1)
  const [error, setError] = useState<string | null>(null)
  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const totalPages = Math.ceil(total / PAGE_SIZE)

  const fetchPlans = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await getPlansList({ search: debouncedSearch, status, sort, order, page, pageSize: PAGE_SIZE })
      setPlans(result.data)
      setTotal(result.total)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load plans')
      setPlans([])
      setTotal(0)
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, status, sort, order, page])

  const loadData = useCallback(() => { fetchPlans() }, [fetchPlans])

  useEffect(() => { loadData() }, [loadData])

  useEffect(() => {
    clearTimeout(searchTimer.current)
    searchTimer.current = setTimeout(() => { setDebouncedSearch(search); setPage(1) }, 300)
    return () => clearTimeout(searchTimer.current)
  }, [search])

  function handleSort(key: string) {
    if (sort === key) { setOrder(order === 'asc' ? 'desc' : 'asc') }
    else { setSort(key); setOrder('asc') }
    setPage(1)
  }

  function handleFilterChange() { setPage(1) }

  const [editPlan, setEditPlan] = useState<PlanListRow | null>(null)
  const [confirmAction, setConfirmAction] = useState<{ type: string; plan: PlanListRow } | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [showDetail, setShowDetail] = useState<string | null>(null)

  const stats = [
    { label: 'Total', value: total, color: 'var(--color-text-primary)' },
    { label: 'Active', value: plans.filter((p) => p.is_active).length, color: 'var(--color-success)' },
    { label: 'Archived', value: plans.filter((p) => !p.is_active).length, color: 'var(--color-text-muted)' },
    { label: 'Subscribers', value: plans.reduce((a, p) => a + p.subscriber_count, 0), color: 'var(--color-primary)' },
  ]

  return (
    <div>
      <div className="flex items-start justify-between mb-6">
        <OwnerPageHeader title="Plans" description="Manage subscription plans and pricing." />
        <Button onClick={() => setShowCreate(true)}>
          <Plus className="h-4 w-4" /> Create
        </Button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {stats.map((s) => (
          <Card key={s.label}>
            <p className="text-xs text-[var(--color-text-muted)] mb-1">{s.label}</p>
            <p className="text-xl font-bold" style={{ color: s.color }}>{s.value}</p>
          </Card>
        ))}
      </div>

      <Card className="mb-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-text-muted)]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search plans..."
              className="w-full h-9 pl-9 pr-3 text-sm bg-[var(--color-surface-secondary)] border border-[var(--color-border)] rounded-[var(--radius-md)] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
            />
          </div>
          <select
            value={status}
            onChange={(e) => { setStatus(e.target.value); handleFilterChange() }}
            className="h-9 px-3 text-sm bg-[var(--color-surface-secondary)] border border-[var(--color-border)] rounded-[var(--radius-md)] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
          >
            <option value="all">All status</option>
            <option value="active">Active</option>
            <option value="archived">Archived</option>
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
      ) : plans.length === 0 ? (
        <EmptyState
          icon={Box}
          title="No plans found"
          description={search || status !== 'all' ? 'Try adjusting your filters.' : 'Create your first pricing plan.'}
          actionLabel={search || status !== 'all' ? 'Clear filters' : 'Create plan'}
          onAction={search || status !== 'all' ? () => { setSearch(''); setStatus('all'); setDebouncedSearch('') } : () => setShowCreate(true)}
        />
      ) : (
        <>
          <Card padding={false}>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--color-border)]">
                    <th className="text-left py-3 px-4">
                      <SortHeader label="Name" sortKey="name" currentSort={sort} currentOrder={order} onSort={handleSort} />
                    </th>
                    <th className="text-left py-3 px-4">
                      <SortHeader label="Price" sortKey="price_egp" currentSort={sort} currentOrder={order} onSort={handleSort} />
                    </th>
                    <th className="text-center py-3 px-4 hidden sm:table-cell">Trial</th>
                    <th className="text-center py-3 px-4 hidden md:table-cell">
                      <SortHeader label="Subscribers" sortKey="subscriber_count" currentSort={sort} currentOrder={order} onSort={handleSort} />
                    </th>
                    <th className="text-left py-3 px-4">
                      <SortHeader label="Order" sortKey="sort_order" currentSort={sort} currentOrder={order} onSort={handleSort} />
                    </th>
                    <th className="text-right py-3 px-4 w-10" />
                  </tr>
                </thead>
                <tbody>
                  {plans.map((p) => (
                    <tr key={p.id} className={`border-b border-[var(--color-border)] last:border-0 hover:bg-[var(--color-surface-secondary)]/50 transition-colors ${!p.is_active ? 'opacity-60' : ''}`}>
                      <td className="py-3 px-4">
                        <span className="text-[var(--color-text-primary)] font-medium capitalize">{p.name}</span>
                        {!p.is_active && <span className="ml-2 text-xs text-[var(--color-text-muted)]">(archived)</span>}
                      </td>
                      <td className="py-3 px-4 text-[var(--color-text-primary)]">{formatPrice(p.price_egp)}</td>
                      <td className="py-3 px-4 text-center hidden sm:table-cell text-xs text-[var(--color-text-muted)]">{p.trial_days > 0 ? `${p.trial_days} days` : '—'}</td>
                      <td className="py-3 px-4 text-center hidden md:table-cell text-[var(--color-text-primary)]">{p.subscriber_count}</td>
                      <td className="py-3 px-4 text-xs text-[var(--color-text-muted)]">{p.sort_order}</td>
                      <td className="py-3 px-4 text-right">
                        <ActionsMenu
                          plan={p}
                          onView={(p) => setShowDetail(p.id)}
                          onEdit={(p) => setEditPlan(p)}
                          onArchive={(p) => setConfirmAction({ type: 'archive', plan: p })}
                          onRestore={(p) => setConfirmAction({ type: 'restore', plan: p })}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="flex items-center justify-between mt-4">
            <p className="text-xs text-[var(--color-text-muted)]">
              {total} plan{total !== 1 ? 's' : ''}
            </p>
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

      <PlanDetailDrawer planId={showDetail} onClose={() => setShowDetail(null)} />
      <PlanFormDrawer open={!!editPlan} onClose={() => setEditPlan(null)} plan={editPlan} onSaved={() => { setEditPlan(null); loadData() }} />
      <PlanFormDrawer open={showCreate} onClose={() => setShowCreate(false)} onSaved={() => { setShowCreate(false); loadData() }} />

      <ConfirmDialog
        open={!!confirmAction}
        onClose={() => setConfirmAction(null)}
        onConfirm={async () => {
          if (!confirmAction) return
          try {
            if (confirmAction.type === 'archive') await archivePlan(confirmAction.plan.id)
            else if (confirmAction.type === 'restore') await restorePlan(confirmAction.plan.id)
            setConfirmAction(null)
            toast('success', `Plan ${confirmAction.type === 'archive' ? 'archived' : 'restored'}`)
            loadData()
          } catch (e) {
            toast('error', e instanceof Error ? e.message : 'Action failed')
          }
        }}
        title={confirmAction?.type === 'archive' ? 'Archive plan' : 'Restore plan'}
        message={confirmAction?.type === 'archive' ? 'Archived plans will no longer be available for new subscriptions.' : 'Restore this plan for new subscriptions.'}
        confirmLabel={confirmAction?.type === 'archive' ? 'Archive' : 'Restore'}
        variant={confirmAction?.type === 'archive' ? 'danger' : 'warning'}
      />
    </div>
  )
}

function PlanDetailDrawer({ planId, onClose }: { planId: string | null; onClose: () => void }) {
  const [data, setData] = useState<any>(null)

  useEffect(() => {
    if (!planId) { setData(null); return }
    getPlanDetail(planId).then(setData).catch(() => setData(null))
  }, [planId])

  return (
    <Drawer open={!!planId} onClose={onClose} title="Plan Details" wide>
      {data ? (
        <div className="space-y-6">
          <div>
            <p className="text-lg font-bold text-[var(--color-text-primary)] capitalize">{data.name}</p>
            <p className="text-2xl font-bold mt-1">
              {data.price_egp === 0 ? 'Free' : `${data.price_egp} EGP`}
              {data.price_egp > 0 && <span className="text-xs font-normal text-[var(--color-text-muted)]">/mo</span>}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Card>
              <p className="text-xs text-[var(--color-text-muted)] mb-1">Active</p>
              <p className="text-lg font-bold text-[var(--color-success)]">{data.is_active ? 'Yes' : 'No'}</p>
            </Card>
            <Card>
              <p className="text-xs text-[var(--color-text-muted)] mb-1">Trial</p>
              <p className="text-lg font-bold text-[var(--color-text-primary)]">{data.trial_days || 0} days</p>
            </Card>
            <Card>
              <p className="text-xs text-[var(--color-text-muted)] mb-1">Order</p>
              <p className="text-lg font-bold text-[var(--color-text-primary)]">{data.sort_order || 0}</p>
            </Card>
            <Card>
              <p className="text-xs text-[var(--color-text-muted)] mb-1">Subscribers</p>
              <p className="text-lg font-bold text-[var(--color-text-primary)]">{data.subscriber_count}</p>
            </Card>
          </div>

          {data.features && data.features.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-[var(--color-text-primary)] mb-3">Features</h3>
              <Card>
                <div className="divide-y divide-[var(--color-border)]">
                  {data.features.map((f: any) => (
                    <div key={f.feature_key} className="flex items-center justify-between py-2 px-4">
                      <span className="text-sm text-[var(--color-text-secondary)]">{f.feature_key.replace(/_/g, ' ')}</span>
                      <span className="text-sm text-[var(--color-text-primary)] font-medium">{JSON.stringify(f.feature_value)}</span>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}
        </div>
      ) : (
        <div className="flex items-center justify-center py-12">
          <Skeleton className="h-32 w-full" />
        </div>
      )}
    </Drawer>
  )
}

function PlanFormDrawer({ open, onClose, plan, onSaved }: {
  open: boolean; onClose: () => void; plan?: PlanListRow | null; onSaved: () => void
}) {
  const { toast } = useToast()
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [trialDays, setTrialDays] = useState('7')
  const [sortOrder, setSortOrder] = useState('0')
  const [isActive, setIsActive] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    if (plan) {
      setName(plan.name)
      setPrice(String(plan.price_egp))
      setTrialDays(String(plan.trial_days))
      setSortOrder(String(plan.sort_order))
      setIsActive(plan.is_active)
    } else {
      setName(''); setPrice(''); setTrialDays('7'); setSortOrder('0'); setIsActive(true)
    }
    setError('')
  }, [open, plan])

  async function handleSave() {
    if (!name.trim()) { setError('Plan name is required'); return }
    const priceNum = parseInt(price) || 0
    if (priceNum < 0) { setError('Price must be >= 0'); return }

    setSaving(true)
    setError('')
    try {
      if (plan) {
        await updatePlan(plan.id, {
          name: name.trim(), price_egp: priceNum,
          trial_days: parseInt(trialDays) || 0, sort_order: parseInt(sortOrder) || 0, is_active: isActive,
        })
        toast('success', 'Plan updated')
      } else {
        await createPlan({
          name: name.trim(), price_egp: priceNum, is_active: isActive,
          trial_days: parseInt(trialDays) || 0, sort_order: parseInt(sortOrder) || 0, features: {},
        })
        toast('success', 'Plan created')
      }
      onSaved()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save')
    } finally { setSaving(false) }
  }

  return (
    <Drawer open={open} onClose={onClose} title={plan ? 'Edit plan' : 'Create plan'}>
      <div className="space-y-4">
        <div>
          <label className="text-xs font-medium text-[var(--color-text-muted)] mb-1 block">Name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. starter"
            className="w-full h-9 px-3 text-sm bg-[var(--color-surface-secondary)] border border-[var(--color-border)] rounded-[var(--radius-md)] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]" />
        </div>
        <div>
          <label className="text-xs font-medium text-[var(--color-text-muted)] mb-1 block">Price (EGP)</label>
          <input type="number" min="0" value={price} onChange={(e) => setPrice(e.target.value)}
            className="w-full h-9 px-3 text-sm bg-[var(--color-surface-secondary)] border border-[var(--color-border)] rounded-[var(--radius-md)] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium text-[var(--color-text-muted)] mb-1 block">Trial days</label>
            <input type="number" min="0" value={trialDays} onChange={(e) => setTrialDays(e.target.value)}
              className="w-full h-9 px-3 text-sm bg-[var(--color-surface-secondary)] border border-[var(--color-border)] rounded-[var(--radius-md)] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]" />
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--color-text-muted)] mb-1 block">Sort order</label>
            <input type="number" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)}
              className="w-full h-9 px-3 text-sm bg-[var(--color-surface-secondary)] border border-[var(--color-border)] rounded-[var(--radius-md)] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <input type="checkbox" id="isActive" checked={isActive} onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 accent-[var(--color-primary)]" />
          <label htmlFor="isActive" className="text-sm text-[var(--color-text-primary)]">Active</label>
        </div>
        {error && <p className="text-xs text-[var(--color-danger)]">{error}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave} loading={saving}>Save</Button>
        </div>
      </div>
    </Drawer>
  )
}
