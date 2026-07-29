'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import {
  Building2, Search, Plus, MoreHorizontal, Eye, Pencil,
  AlertCircle, CheckCircle, XCircle, Archive, RotateCcw,
  Ban, ChevronLeft, ChevronRight, ArrowUpDown,
} from 'lucide-react'
import { useToast } from '@/components/ui/Toast'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Skeleton, SkeletonCard } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { OwnerPageHeader } from '../OwnerPageHeader'
import { Drawer } from '@/components/ui/Drawer'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { WorkspaceDetailDrawer } from './WorkspaceDetailDrawer'
import {
  getWorkspacesList,
  createWorkspace,
  updateWorkspace,
  suspendWorkspace,
  restoreWorkspace,
  archiveWorkspace,
  restoreArchivedWorkspace,
  getPlansForFilter,
  type WorkspaceListRow,
  type WorkspaceListParams,
} from '@/lib/actions/admin-workspaces'

const PAGE_SIZE = 20

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    active: 'bg-[var(--color-success)]/10 text-[var(--color-success)]',
    suspended: 'bg-[var(--color-warning)]/10 text-[var(--color-warning)]',
    archived: 'bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)]',
  }
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${styles[status] || styles.active}`}>
      {status === 'active' && <CheckCircle className="h-3 w-3" />}
      {status === 'suspended' && <Ban className="h-3 w-3" />}
      {status === 'archived' && <XCircle className="h-3 w-3" />}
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
  workspace, onView, onEdit, onSuspend, onRestore, onArchive, onRestoreArchive,
}: {
  workspace: WorkspaceListRow
  onView: (w: WorkspaceListRow) => void
  onEdit: (w: WorkspaceListRow) => void
  onSuspend: (w: WorkspaceListRow) => void
  onRestore: (w: WorkspaceListRow) => void
  onArchive: (w: WorkspaceListRow) => void
  onRestoreArchive: (w: WorkspaceListRow) => void
}) {
  const [open, setOpen] = useState(false)

  type ActionItem = { label: string; icon: any; onClick: () => void; danger?: boolean }

  const actions: ActionItem[] = [
    { label: 'View details', icon: Eye, onClick: () => { onView(workspace); setOpen(false) } },
    { label: 'Edit', icon: Pencil, onClick: () => { onEdit(workspace); setOpen(false) } },
  ]

  if (workspace.status === 'active') {
    actions.push({ label: 'Suspend', icon: Ban, onClick: () => { onSuspend(workspace); setOpen(false) }, danger: true })
    actions.push({ label: 'Archive', icon: Archive, onClick: () => { onArchive(workspace); setOpen(false) }, danger: true })
  }
  if (workspace.status === 'suspended') {
    actions.push({ label: 'Unsuspend', icon: RotateCcw, onClick: () => { onRestore(workspace); setOpen(false) } })
    actions.push({ label: 'Archive', icon: Archive, onClick: () => { onArchive(workspace); setOpen(false) }, danger: true })
  }
  if (workspace.status === 'archived') {
    actions.push({ label: 'Restore', icon: RotateCcw, onClick: () => { onRestoreArchive(workspace); setOpen(false) } })
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="p-1.5 rounded-[var(--radius-sm)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-colors cursor-pointer"
        aria-label="Actions"
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full mt-1 z-50 w-44 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-[var(--radius-md)] shadow-[var(--shadow-md)] py-1">
            {actions.map((a) => (
              <button
                key={a.label}
                onClick={a.onClick}
                className={`flex w-full items-center gap-2 px-3 py-2 text-sm transition-colors cursor-pointer ${
                  a.danger
                    ? 'text-[var(--color-danger)] hover:bg-[var(--color-danger)]/10'
                    : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]'
                }`}
              >
                <a.icon className="h-4 w-4" />
                {a.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function formatDate(dateStr: string | null) {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  const now = new Date()
  const diff = now.getTime() - d.getTime()
  const days = Math.floor(diff / 86400000)
  if (days === 0) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days < 7) return `${days}d ago`
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export default function OwnerWorkspacesPage() {
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [workspaces, setWorkspaces] = useState<WorkspaceListRow[]>([])
  const [total, setTotal] = useState(0)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [plan, setPlan] = useState('all')
  const [plans, setPlans] = useState<string[]>([])
  const [sort, setSort] = useState('created_at')
  const [order, setOrder] = useState('desc')
  const [page, setPage] = useState(1)
  const [error, setError] = useState<string | null>(null)
  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const totalPages = Math.ceil(total / PAGE_SIZE)

  const fetchWorkspaces = useCallback(async (params: WorkspaceListParams) => {
    setLoading(true)
    setError(null)
    try {
      const result = await getWorkspacesList(params)
      setWorkspaces(result.data)
      setTotal(result.total)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load workspaces')
      setWorkspaces([])
      setTotal(0)
    } finally {
      setLoading(false)
    }
  }, [])

  const loadData = useCallback(() => {
    fetchWorkspaces({ search: debouncedSearch, status, plan, sort, order, page, pageSize: PAGE_SIZE })
  }, [debouncedSearch, status, plan, sort, order, page, fetchWorkspaces])

  useEffect(() => {
    loadData()
  }, [loadData])

  useEffect(() => {
    getPlansForFilter().then(setPlans).catch(() => setPlans(['Free', 'Starter', 'Pro']))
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

  // Dialogs state
  const [detailWs, setDetailWs] = useState<WorkspaceListRow | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [editWs, setEditWs] = useState<WorkspaceListRow | null>(null)
  const [confirmAction, setConfirmAction] = useState<{
    type: string; workspace: WorkspaceListRow
  } | null>(null)

  // Create dialog state
  const [createName, setCreateName] = useState('')
  const [createEmail, setCreateEmail] = useState('')
  const [createError, setCreateError] = useState('')
  const [creating, setCreating] = useState(false)

  // Edit dialog state
  const [editName, setEditName] = useState('')
  const [editError, setEditError] = useState('')
  const [editing, setEditing] = useState(false)

  // Confirm action
  const [actionLoading, setActionLoading] = useState(false)

  async function handleCreate() {
    if (!createName.trim()) { setCreateError('Workspace name is required'); return }
    if (!createEmail.trim() || !createEmail.includes('@')) { setCreateError('Valid owner email is required'); return }
    setCreating(true)
    setCreateError('')
    try {
      await createWorkspace(createName, createEmail)
      setShowCreate(false)
      setCreateName('')
      setCreateEmail('')
      toast('success', 'Workspace created')
      loadData()
    } catch (e) {
      setCreateError(e instanceof Error ? e.message : 'Failed')
    } finally {
      setCreating(false)
    }
  }

  async function handleEdit() {
    if (!editWs) return
    if (!editName.trim()) { setEditError('Workspace name is required'); return }
    setEditing(true)
    setEditError('')
    try {
      await updateWorkspace(editWs.id, editName)
      setEditWs(null)
      toast('success', 'Workspace updated')
      loadData()
    } catch (e) {
      setEditError(e instanceof Error ? e.message : 'Failed')
    } finally {
      setEditing(false)
    }
  }

  async function handleConfirmAction() {
    if (!confirmAction) return
    const { type, workspace } = confirmAction
    setActionLoading(true)
    try {
      if (type === 'suspend') await suspendWorkspace(workspace.id)
      else if (type === 'unsuspend') await restoreWorkspace(workspace.id)
      else if (type === 'archive') await archiveWorkspace(workspace.id)
      else if (type === 'restore') await restoreArchivedWorkspace(workspace.id)
      setConfirmAction(null)
      toast('success', `Workspace ${type === 'suspend' ? 'suspended' : type === 'unsuspend' ? 'restored' : type === 'archive' ? 'archived' : 'restored'}`)
      loadData()
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Action failed')
    } finally {
      setActionLoading(false)
    }
  }

  const confirmLabels: Record<string, { title: string; message: string; label: string }> = {
    suspend: { title: 'Suspend workspace', message: 'This will prevent all users from accessing this workspace.', label: 'Suspend' },
    unsuspend: { title: 'Unsuspend workspace', message: 'Restore full access to this workspace.', label: 'Unsuspend' },
    archive: { title: 'Archive workspace', message: 'The workspace and all its data will be hidden. This can be undone.', label: 'Archive' },
    restore: { title: 'Restore workspace', message: 'Restore this workspace from archive.', label: 'Restore' },
  }

  const confirmVariant: Record<string, 'danger' | 'warning'> = {
    suspend: 'warning',
    unsuspend: 'warning',
    archive: 'danger',
    restore: 'warning',
  }

  const stats = [
    { label: 'Total', value: total, color: 'var(--color-text-primary)' },
    { label: 'Active', value: workspaces.filter((w) => w.status === 'active').length, color: 'var(--color-success)' },
    { label: 'Suspended', value: workspaces.filter((w) => w.status === 'suspended').length, color: 'var(--color-warning)' },
    { label: 'Archived', value: workspaces.filter((w) => w.status === 'archived').length, color: 'var(--color-text-muted)' },
  ]

  return (
    <div>
      <div className="flex items-start justify-between mb-6">
        <OwnerPageHeader title="Workspaces" description="Monitor and manage all customer workspaces." />
        <Button onClick={() => setShowCreate(true)}>
          <Plus className="h-4 w-4" /> Create
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {stats.map((s) => (
          <Card key={s.label}>
            <p className="text-xs text-[var(--color-text-muted)] mb-1">{s.label}</p>
            <p className="text-xl font-bold" style={{ color: s.color }}>{s.value}</p>
          </Card>
        ))}
      </div>

      {/* Search + Filters */}
      <Card className="mb-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-text-muted)]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search workspaces..."
              className="w-full h-11 pl-9 pr-4 rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] border border-[var(--color-border)] text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
            />
          </div>
          <select
            value={status}
            onChange={(e) => { setStatus(e.target.value); handleFilterChange() }}
            className="h-11 px-3 rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] border border-[var(--color-border)] text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="archived">Archived</option>
          </select>
          <select
            value={plan}
            onChange={(e) => { setPlan(e.target.value); handleFilterChange() }}
            className="h-11 px-3 rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] border border-[var(--color-border)] text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
          >
            <option value="all">All plans</option>
            {plans.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
      </Card>

      {/* Table */}
      {loading ? (
        <div className="space-y-3">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : error ? (
        <Card>
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <AlertCircle className="h-8 w-8 text-[var(--color-danger)] mb-3" />
            <p className="text-sm text-[var(--color-danger)] mb-4">{error}</p>
            <Button variant="secondary" onClick={loadData}>Retry</Button>
          </div>
        </Card>
      ) : workspaces.length === 0 ? (
        <Card>
          <EmptyState
            icon={Building2}
            title={debouncedSearch || status !== 'all' || plan !== 'all' ? 'No matching workspaces' : 'No workspaces yet'}
            description={
              debouncedSearch || status !== 'all' || plan !== 'all'
                ? 'Try adjusting your search or filters.'
                : 'Workspaces will appear here once customers start using the platform.'
            }
            actionLabel={debouncedSearch || status !== 'all' || plan !== 'all' ? 'Clear filters' : undefined}
            onAction={() => { setSearch(''); setStatus('all'); setPlan('all'); setDebouncedSearch('') }}
          />
        </Card>
      ) : (
        <Card padding={false}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)]">
                  <th className="text-left py-3 px-4"><SortHeader label="Name" sortKey="name" currentSort={sort} currentOrder={order} onSort={handleSort} /></th>
                  <th className="text-left py-3 px-4 hidden sm:table-cell"><SortHeader label="Owner" sortKey="owner" currentSort={sort} currentOrder={order} onSort={handleSort} /></th>
                  <th className="text-center py-3 px-4 hidden md:table-cell"><span className="text-xs font-medium text-[var(--color-text-muted)]">Members</span></th>
                  <th className="text-center py-3 px-4 hidden md:table-cell"><span className="text-xs font-medium text-[var(--color-text-muted)]">Posts</span></th>
                  <th className="text-left py-3 px-4"><SortHeader label="Plan" sortKey="plan" currentSort={sort} currentOrder={order} onSort={handleSort} /></th>
                  <th className="text-left py-3 px-4"><SortHeader label="Status" sortKey="status" currentSort={sort} currentOrder={order} onSort={handleSort} /></th>
                  <th className="text-left py-3 px-4 hidden lg:table-cell"><SortHeader label="Created" sortKey="created_at" currentSort={sort} currentOrder={order} onSort={handleSort} /></th>
                  <th className="text-left py-3 px-4 hidden lg:table-cell"><SortHeader label="Activity" sortKey="activity" currentSort={sort} currentOrder={order} onSort={handleSort} /></th>
                  <th className="w-12 py-3 px-4" />
                </tr>
              </thead>
              <tbody>
                {workspaces.map((w) => (
                  <tr
                    key={w.id}
                    className="border-b border-[var(--color-border)] last:border-0 hover:bg-[var(--color-surface-secondary)]/50 transition-colors cursor-pointer"
                    onClick={() => setDetailWs(w)}
                  >
                    <td className="py-3 px-4 font-medium text-[var(--color-text-primary)]">{w.name}</td>
                    <td className="py-3 px-4 text-xs text-[var(--color-text-secondary)] hidden sm:table-cell">
                      {w.owner_name || w.owner_email || '—'}
                    </td>
                    <td className="py-3 px-4 text-center text-[var(--color-text-primary)] hidden md:table-cell">{w.member_count}</td>
                    <td className="py-3 px-4 text-center text-[var(--color-text-primary)] hidden md:table-cell">{w.content_count}</td>
                    <td className="py-3 px-4"><PlanBadge plan={w.plan} /></td>
                    <td className="py-3 px-4"><StatusBadge status={w.status} /></td>
                    <td className="py-3 px-4 text-xs text-[var(--color-text-muted)] hidden lg:table-cell">{formatDate(w.created_at)}</td>
                    <td className="py-3 px-4 text-xs text-[var(--color-text-muted)] hidden lg:table-cell">{formatDate(w.activity_at)}</td>
                    <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                      <ActionsMenu
                        workspace={w}
                        onView={setDetailWs}
                        onEdit={(ws) => { setEditWs(ws); setEditName(ws.name); setEditError('') }}
                        onSuspend={(ws) => setConfirmAction({ type: 'suspend', workspace: ws })}
                        onRestore={(ws) => setConfirmAction({ type: 'unsuspend', workspace: ws })}
                        onArchive={(ws) => setConfirmAction({ type: 'archive', workspace: ws })}
                        onRestoreArchive={(ws) => setConfirmAction({ type: 'restore', workspace: ws })}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-[var(--color-border)]">
              <p className="text-xs text-[var(--color-text-muted)]">
                {total} workspace{total !== 1 ? 's' : ''}
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage(Math.max(1, page - 1))}
                  disabled={page <= 1}
                  className="p-1.5 rounded-[var(--radius-sm)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-xs text-[var(--color-text-secondary)]">
                  {page} / {totalPages}
                </span>
                <button
                  onClick={() => setPage(Math.min(totalPages, page + 1))}
                  disabled={page >= totalPages}
                  className="p-1.5 rounded-[var(--radius-sm)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Create Dialog */}
      <Drawer open={showCreate} onClose={() => setShowCreate(false)} title="Create Workspace">
        <div className="space-y-4">
          <Input
            label="Workspace Name"
            value={createName}
            onChange={(e) => setCreateName(e.target.value)}
            placeholder="e.g. Acme Marketing"
          />
          <Input
            label="Owner Email"
            value={createEmail}
            onChange={(e) => setCreateEmail(e.target.value)}
            placeholder="owner@example.com"
            type="email"
          />
          {createError && (
            <p className="text-xs text-[var(--color-danger)]">{createError}</p>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setShowCreate(false)} disabled={creating}>
              Cancel
            </Button>
            <Button onClick={handleCreate} loading={creating}>
              Create Workspace
            </Button>
          </div>
        </div>
      </Drawer>

      {/* Edit Dialog */}
      <Drawer open={!!editWs} onClose={() => setEditWs(null)} title="Edit Workspace">
        {editWs && (
          <div className="space-y-4">
            <Input
              label="Workspace Name"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
            />
            {editError && (
              <p className="text-xs text-[var(--color-danger)]">{editError}</p>
            )}
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="ghost" onClick={() => setEditWs(null)} disabled={editing}>
                Cancel
              </Button>
              <Button onClick={handleEdit} loading={editing}>
                Save Changes
              </Button>
            </div>
          </div>
        )}
      </Drawer>

      {/* Confirm Dialog */}
      {confirmAction && (
        <ConfirmDialog
          open
          onClose={() => setConfirmAction(null)}
          onConfirm={handleConfirmAction}
          title={confirmLabels[confirmAction.type].title}
          message={confirmLabels[confirmAction.type].message}
          confirmLabel={confirmLabels[confirmAction.type].label}
          variant={confirmVariant[confirmAction.type]}
          loading={actionLoading}
        />
      )}

      {/* Detail Drawer */}
      <WorkspaceDetailDrawer
        workspaceId={detailWs?.id || null}
        onClose={() => setDetailWs(null)}
      />
    </div>
  )
}
