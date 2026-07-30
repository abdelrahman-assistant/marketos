'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import {
  Users, Search, MoreHorizontal, Eye, Pencil,
  AlertCircle, CheckCircle, Ban, ChevronLeft, ChevronRight, ArrowUpDown,
} from 'lucide-react'
import { useToast } from '@/components/ui/Toast'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Skeleton, SkeletonCard } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { OwnerPageHeader } from '../OwnerPageHeader'
import { Drawer } from '@/components/ui/Drawer'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { UserDetailDrawer } from './UserDetailDrawer'
import {
  getUsersList,
  updateUser,
  updateUserPlan,
  suspendUser,
  unsuspendUser,
  getPlansForFilter,
  getPlansForAdmin,
  type UserListRow,
  type UserListParams,
  type PlanOption,
} from '@/lib/actions/admin-users'

const PAGE_SIZE = 20

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    active: 'bg-[var(--color-success)]/10 text-[var(--color-success)]',
    suspended: 'bg-[var(--color-warning)]/10 text-[var(--color-warning)]',
  }
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${styles[status] || styles.active}`}>
      {status === 'active' && <CheckCircle className="h-3 w-3" />}
      {status === 'suspended' && <Ban className="h-3 w-3" />}
      {status}
    </span>
  )
}

function PlanBadge({ plan }: { plan: string }) {
  const styles: Record<string, string> = {
    Pro: 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]',
    Starter: 'bg-[var(--color-accent)]/10 text-[var(--color-accent)]',
  }
  return (
    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${styles[plan] || 'bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)]'}`}>
      {plan}
    </span>
  )
}

function SortHeader({
  label, sortKey, currentSort, currentOrder, onSort,
}: {
  label: string; sortKey: string; currentSort: string; currentOrder: string; onSort: (key: string) => void
}) {
  const active = currentSort === sortKey
  return (
    <button
      onClick={() => onSort(sortKey)}
      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors cursor-pointer"
      aria-label={`Sort by ${label}${active ? ` (${currentOrder === 'asc' ? 'ascending' : 'descending'})` : ''}`}
    >
      {label}
      <ArrowUpDown className={`h-3 w-3 transition-opacity ${active ? 'opacity-100' : 'opacity-40'}`} />
    </button>
  )
}

function ActionsMenu({
  user, onView, onEdit, onSuspend, onUnsuspend,
}: {
  user: UserListRow
  onView: (u: UserListRow) => void
  onEdit: (u: UserListRow) => void
  onSuspend: (u: UserListRow) => void
  onUnsuspend: (u: UserListRow) => void
}) {
  const [open, setOpen] = useState(false)

  type ActionItem = { label: string; icon: any; onClick: () => void; danger?: boolean }

  const actions: ActionItem[] = [
    { label: 'View details', icon: Eye, onClick: () => { onView(user); setOpen(false) } },
    { label: 'Edit', icon: Pencil, onClick: () => { onEdit(user); setOpen(false) } },
  ]

  if (user.status === 'active') {
    actions.push({ label: 'Suspend', icon: Ban, onClick: () => { onSuspend(user); setOpen(false) }, danger: true })
  } else {
    actions.push({ label: 'Unsuspend', icon: CheckCircle, onClick: () => { onUnsuspend(user); setOpen(false) } })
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

function UserSkeleton() {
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
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-4 w-12 ml-auto" />
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}

export default function OwnerUsersPage() {
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [users, setUsers] = useState<UserListRow[]>([])
  const [total, setTotal] = useState(0)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [plan, setPlan] = useState('all')
  const [plans, setPlans] = useState<string[]>([])
  const [sort, setSort] = useState('created_at')
  const [order, setOrder] = useState('desc')
  const [page, setPage] = useState(1)
  const [error, setError] = useState<string | null>(null)
  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const totalPages = Math.ceil(total / PAGE_SIZE)

  const fetchUsers = useCallback(async (params: UserListParams) => {
    setLoading(true)
    setError(null)
    try {
      const result = await getUsersList(params)
      setUsers(result.data)
      setTotal(result.total)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load users')
      setUsers([])
      setTotal(0)
    } finally {
      setLoading(false)
    }
  }, [])

  const loadData = useCallback(() => {
    fetchUsers({ search: debouncedSearch, plan, sort, order, page, pageSize: PAGE_SIZE })
  }, [debouncedSearch, plan, sort, order, page, fetchUsers])

  useEffect(() => {
    loadData()
  }, [loadData])

  useEffect(() => {
    getPlansForFilter().then(setPlans).catch(() => setPlans(['Free', 'Starter', 'Pro']))
    getPlansForAdmin().then(setAvailablePlans).catch(() => {})
  }, [])

  useEffect(() => {
    clearTimeout(searchTimer.current)
    searchTimer.current = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(1)
    }, 300)
    return () => clearTimeout(searchTimer.current)
  }, [search])

  function handleSort(key: string) {
    if (sort === key) {
      setOrder(order === 'asc' ? 'desc' : 'asc')
    } else {
      setSort(key)
      setOrder('desc')
    }
    setPage(1)
  }

  function handleFilterChange() {
    setPage(1)
  }

  const [detailUserId, setDetailUserId] = useState<string | null>(null)
  const [editUser, setEditUser] = useState<UserListRow | null>(null)
  const [confirmAction, setConfirmAction] = useState<{
    type: string; user: UserListRow
  } | null>(null)

  const [editName, setEditName] = useState('')
  const [editPlan, setEditPlan] = useState('')
  const [availablePlans, setAvailablePlans] = useState<PlanOption[]>([
    { id: 'free', name: 'Free', price_egp: 0 },
    { id: 'starter', name: 'Starter', price_egp: 300 },
    { id: 'pro', name: 'Pro', price_egp: 600 },
  ])
  const [editError, setEditError] = useState('')
  const [editing, setEditing] = useState(false)

  const [actionLoading, setActionLoading] = useState(false)

  async function handleEdit() {
    if (!editUser) return
    if (!editName.trim()) { setEditError('Display name is required'); return }
    if (!editPlan) { setEditError('Plan is required'); return }
    setEditing(true)
    setEditError('')
    try {
      await Promise.all([
        updateUser(editUser.id, editName),
        updateUserPlan(editUser.id, editPlan),
      ])
      setEditUser(null)
      toast('success', 'User updated')
      loadData()
    } catch (e) {
      setEditError(e instanceof Error ? e.message : 'Failed')
    } finally {
      setEditing(false)
    }
  }

  async function handleConfirmAction() {
    if (!confirmAction) return
    const { type, user } = confirmAction
    setActionLoading(true)
    try {
      if (type === 'suspend') await suspendUser(user.id)
      else if (type === 'unsuspend') await unsuspendUser(user.id)
      setConfirmAction(null)
      toast('success', type === 'suspend' ? 'User suspended' : 'User unsuspended')
      loadData()
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Action failed')
    } finally {
      setActionLoading(false)
    }
  }

  const confirmLabels: Record<string, { title: string; message: string; label: string }> = {
    suspend: { title: 'Suspend user', message: 'This will mark the user as suspended. They may be prevented from logging in.', label: 'Suspend' },
    unsuspend: { title: 'Unsuspend user', message: 'Restore full access for this user.', label: 'Unsuspend' },
  }

  const confirmVariant: Record<string, 'danger' | 'warning'> = {
    suspend: 'warning',
    unsuspend: 'warning',
  }

  const stats = [
    { label: 'Total', value: total, color: 'var(--color-text-primary)' },
    { label: 'Active', value: users.filter((u) => u.status === 'active').length, color: 'var(--color-success)' },
    { label: 'Suspended', value: users.filter((u) => u.status === 'suspended').length, color: 'var(--color-warning)' },
    { label: 'With Pro', value: users.filter((u) => u.plan === 'Pro').length, color: 'var(--color-primary)' },
  ]

  return (
    <div>
      <div className="flex items-start justify-between mb-6">
        <OwnerPageHeader title="Users" description="Manage all platform users." />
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
              placeholder="Search by email or name..."
              className="w-full h-9 pl-9 pr-3 text-sm bg-[var(--color-surface-secondary)] border border-[var(--color-border)] rounded-[var(--radius-md)] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
            />
          </div>
          <select
            value={plan}
            onChange={(e) => { setPlan(e.target.value); handleFilterChange() }}
            className="h-9 px-3 text-sm bg-[var(--color-surface-secondary)] border border-[var(--color-border)] rounded-[var(--radius-md)] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
          >
            <option value="all">All plans</option>
            {plans.map((p) => <option key={p} value={p}>{p}</option>)}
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
        <UserSkeleton />
      ) : users.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No users found"
          description={search || plan !== 'all' ? 'Try adjusting your filters.' : 'No users have registered yet.'}
          actionLabel={search || plan !== 'all' ? 'Clear filters' : undefined}
          onAction={search || plan !== 'all' ? () => { setSearch(''); setPlan('all'); setDebouncedSearch('') } : undefined}
        />
      ) : (
        <>
          <Card padding={false}>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--color-border)]">
                    <th className="text-left py-3 px-4">
                      <SortHeader label="Email" sortKey="email" currentSort={sort} currentOrder={order} onSort={handleSort} />
                    </th>
                    <th className="text-left py-3 px-4 hidden sm:table-cell">
                      <SortHeader label="Name" sortKey="name" currentSort={sort} currentOrder={order} onSort={handleSort} />
                    </th>
                    <th className="text-center py-3 px-4 hidden md:table-cell">
                      <SortHeader label="Workspaces" sortKey="workspaces" currentSort={sort} currentOrder={order} onSort={handleSort} />
                    </th>
                    <th className="text-left py-3 px-4 hidden lg:table-cell">
                      <SortHeader label="Plan" sortKey="plan" currentSort={sort} currentOrder={order} onSort={handleSort} />
                    </th>
                    <th className="text-left py-3 px-4">
                      <SortHeader label="Status" sortKey="status" currentSort={sort} currentOrder={order} onSort={handleSort} />
                    </th>
                    <th className="text-left py-3 px-4 hidden lg:table-cell">
                      <SortHeader label="Joined" sortKey="created_at" currentSort={sort} currentOrder={order} onSort={handleSort} />
                    </th>
                    <th className="text-right py-3 px-4 w-10" />
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} className="border-b border-[var(--color-border)] last:border-0 hover:bg-[var(--color-surface-secondary)]/50 transition-colors">
                      <td className="py-3 px-4">
                        <span className="text-[var(--color-text-primary)]">{u.email || '—'}</span>
                      </td>
                      <td className="py-3 px-4 hidden sm:table-cell text-[var(--color-text-secondary)]">{u.display_name || '—'}</td>
                      <td className="py-3 px-4 text-center hidden md:table-cell text-[var(--color-text-primary)]">{u.workspace_count}</td>
                      <td className="py-3 px-4 hidden lg:table-cell"><PlanBadge plan={u.plan} /></td>
                      <td className="py-3 px-4"><StatusBadge status={u.status} /></td>
                      <td className="py-3 px-4 hidden lg:table-cell text-xs text-[var(--color-text-muted)]">{new Date(u.created_at).toLocaleDateString()}</td>
                      <td className="py-3 px-4 text-right">
                        <ActionsMenu
                          user={u}
                          onView={(u) => setDetailUserId(u.id)}
                          onEdit={(u) => {
                            setEditUser(u)
                            setEditName(u.display_name || '')
                            const match = availablePlans.find((p) => p.name === u.plan)
                            setEditPlan(match?.id || '')
                          }}
                          onSuspend={(u) => setConfirmAction({ type: 'suspend', user: u })}
                          onUnsuspend={(u) => setConfirmAction({ type: 'unsuspend', user: u })}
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
              {total} user{total !== 1 ? 's' : ''}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="text-xs text-[var(--color-text-muted)]">
                Page {page} of {totalPages || 1}
              </span>
              <Button
                variant="ghost"
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </>
      )}

      <UserDetailDrawer
        userId={detailUserId}
        onClose={() => setDetailUserId(null)}
      />

      <Drawer open={!!editUser} onClose={() => setEditUser(null)} title="Edit user">
        <div className="space-y-4">
          <div>
            <label className="text-xs font-medium text-[var(--color-text-muted)] mb-1 block">Email</label>
            <p className="text-sm text-[var(--color-text-primary)]">{editUser?.email || '—'}</p>
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--color-text-muted)] mb-1 block">Display name</label>
            <input
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full h-9 px-3 text-sm bg-[var(--color-surface-secondary)] border border-[var(--color-border)] rounded-[var(--radius-md)] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
              placeholder="Display name"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--color-text-muted)] mb-1 block">Plan</label>
            <select
              value={editPlan}
              onChange={(e) => setEditPlan(e.target.value)}
              className="w-full h-9 px-3 text-sm bg-[var(--color-surface-secondary)] border border-[var(--color-border)] rounded-[var(--radius-md)] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
            >
              <option value="">Select a plan</option>
              {availablePlans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — EGP {p.price_egp.toLocaleString()}
                </option>
              ))}
            </select>
          </div>
          {editError && <p className="text-xs text-[var(--color-danger)]">{editError}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setEditUser(null)}>Cancel</Button>
            <Button onClick={handleEdit} loading={editing}>Save</Button>
          </div>
        </div>
      </Drawer>

      <ConfirmDialog
        open={!!confirmAction}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleConfirmAction}
        title={confirmAction ? confirmLabels[confirmAction.type]?.title || '' : ''}
        message={confirmAction ? confirmLabels[confirmAction.type]?.message || '' : ''}
        confirmLabel={confirmAction ? confirmLabels[confirmAction.type]?.label || '' : ''}
        loading={actionLoading}
        variant={confirmAction ? confirmVariant[confirmAction.type] || 'warning' : 'warning'}
      />
    </div>
  )
}
