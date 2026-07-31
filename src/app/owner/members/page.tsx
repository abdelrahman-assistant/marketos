'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import {
  Users, Search, MoreHorizontal, Eye, Pencil,
  AlertCircle, UserX, ChevronLeft, ChevronRight, ArrowUpDown,
  Shield, ShieldCheck, ShieldHalf, X,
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
  getWorkspaceMembersList,
  updateWorkspaceMemberRole,
  transferWorkspaceOwnership,
  removeWorkspaceMember,
  suspendWorkspaceMember,
  bulkChangeMemberRole,
  bulkRemoveMembers,
} from '@/lib/actions/admin-members'
import type { WorkspaceMemberAdminRow, WorkspaceMemberAdminListParams, MemberRole } from '@/types/admin-members'

const PAGE_SIZE = 20

function RoleBadge({ role }: { role: string }) {
  const styles: Record<string, string> = {
    owner: 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]',
    editor: 'bg-[var(--color-accent)]/10 text-[var(--color-accent)]',
    viewer: 'bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)]',
  }
  const icons: Record<string, any> = {
    owner: ShieldCheck,
    editor: ShieldHalf,
    viewer: Shield,
  }
  const Icon = icons[role] || Shield
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${styles[role] || styles.viewer}`}>
      <Icon className="h-3 w-3" />
      {role}
    </span>
  )
}

function StatusBadge({ accepted }: { accepted: boolean }) {
  if (accepted) {
    return (
      <span className="inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full bg-[var(--color-success)]/10 text-[var(--color-success)]">
        Active
      </span>
    )
  }
  return (
    <span className="inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full bg-[var(--color-warning)]/10 text-[var(--color-warning)]">
      Pending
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

function WorkspaceMemberDetailDrawer({
  member, onClose,
}: {
  member: WorkspaceMemberAdminRow | null; onClose: () => void
}) {
  return (
    <Drawer open={!!member} onClose={onClose} title="Member Details" wide>
      {member && (
        <div className="space-y-4">
          <div>
            <p className="text-xs text-[var(--color-text-muted)] mb-1">Email</p>
            <p className="text-sm text-[var(--color-text-primary)]">{member.email || '—'}</p>
          </div>
          <div>
            <p className="text-xs text-[var(--color-text-muted)] mb-1">Display Name</p>
            <p className="text-sm text-[var(--color-text-secondary)]">{member.display_name || '—'}</p>
          </div>
          <div>
            <p className="text-xs text-[var(--color-text-muted)] mb-1">Workspace</p>
            <p className="text-sm text-[var(--color-text-primary)]">{member.workspace_name || '—'}</p>
          </div>
          <div>
            <p className="text-xs text-[var(--color-text-muted)] mb-1">Role</p>
            <RoleBadge role={member.role} />
          </div>
          <div>
            <p className="text-xs text-[var(--color-text-muted)] mb-1">Status</p>
            <StatusBadge accepted={!!member.accepted_at} />
          </div>
          <div>
            <p className="text-xs text-[var(--color-text-muted)] mb-1">Invited At</p>
            <p className="text-sm text-[var(--color-text-secondary)]">{formatDate(member.invited_at)}</p>
          </div>
          <div>
            <p className="text-xs text-[var(--color-text-muted)] mb-1">Accepted At</p>
            <p className="text-sm text-[var(--color-text-secondary)]">{formatDate(member.accepted_at)}</p>
          </div>
        </div>
      )}
    </Drawer>
  )
}

function TransferOwnershipDialog({
  open, onClose, onConfirm, workspaceName, currentOwnerEmail, newOwnerEmail, loading,
}: {
  open: boolean; onClose: () => void; onConfirm: () => void
  workspaceName: string; currentOwnerEmail: string; newOwnerEmail: string; loading: boolean
}) {
  const [understood, setUnderstood] = useState(false)

  useEffect(() => { setUnderstood(false) }, [open])

  return (
    <ConfirmDialog
      open={open}
      onClose={onClose}
      onConfirm={onConfirm}
      title={`Transfer Ownership of ${workspaceName}`}
      message={`From: ${currentOwnerEmail} → To: ${newOwnerEmail}\n\nThe current owner will become an Editor. This cannot be undone without manual intervention.`}
      confirmLabel="Transfer Ownership"
      variant="warning"
      loading={loading}
    />
  )
}

function ActionsMenu({
  member, onView, onChangeRole, onRemove, onSuspend,
}: {
  member: WorkspaceMemberAdminRow
  onView: (m: WorkspaceMemberAdminRow) => void
  onChangeRole: (m: WorkspaceMemberAdminRow) => void
  onRemove: (m: WorkspaceMemberAdminRow) => void
  onSuspend: (m: WorkspaceMemberAdminRow) => void
}) {
  const [open, setOpen] = useState(false)

  const actions: { label: string; icon: any; onClick: () => void; danger?: boolean }[] = [
    { label: 'View', icon: Eye, onClick: () => { onView(member); setOpen(false) } },
    { label: 'Change Role', icon: Pencil, onClick: () => { onChangeRole(member); setOpen(false) } },
    { label: 'Remove', icon: UserX, onClick: () => { onRemove(member); setOpen(false) }, danger: true },
  ]

  if (member.role !== 'owner') {
    actions.push({ label: 'Suspend', icon: AlertCircle, onClick: () => { onSuspend(member); setOpen(false) }, danger: true })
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

export default function OwnerMembersPage() {
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [members, setMembers] = useState<WorkspaceMemberAdminRow[]>([])
  const [total, setTotal] = useState(0)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [sort, setSort] = useState('invited_at')
  const [order, setOrder] = useState('desc')
  const [page, setPage] = useState(1)
  const [error, setError] = useState<string | null>(null)
  const [detailMember, setDetailMember] = useState<WorkspaceMemberAdminRow | null>(null)
  const [editMember, setEditMember] = useState<WorkspaceMemberAdminRow | null>(null)
  const [editRole, setEditRole] = useState<MemberRole>('editor')
  const [confirmAction, setConfirmAction] = useState<{
    type: string; member?: WorkspaceMemberAdminRow
  } | null>(null)
  const [currentOwnerId, setCurrentOwnerId] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState(false)
  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const totalPages = Math.ceil(total / PAGE_SIZE)

  const fetchMembers = useCallback(async (params: WorkspaceMemberAdminListParams) => {
    setLoading(true)
    setError(null)
    try {
      const result = await getWorkspaceMembersList(params)
      setMembers(result.data)
      setTotal(result.total)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load members')
      setMembers([])
      setTotal(0)
    } finally {
      setLoading(false)
    }
  }, [])

  const loadData = useCallback(() => {
    fetchMembers({
      search: debouncedSearch,
      role: roleFilter,
      status: statusFilter,
      sort,
      order,
      page,
      pageSize: PAGE_SIZE,
    })
  }, [debouncedSearch, roleFilter, statusFilter, sort, order, page, fetchMembers])

  useEffect(() => { loadData() }, [loadData])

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

  function handleFilterChange() { setPage(1) }

  async function handleChangeRole() {
    if (!editMember) return
    setActionLoading(true)
    try {
      if (editMember.role === 'owner' && editRole !== 'owner') {
        setConfirmAction(null)
        return
      }
      if (editRole === 'owner' && editMember.role !== 'owner') {
        const { getWorkspaceOwner } = await import('@/lib/actions/admin-members')
        const ownerId = await getWorkspaceOwner(editMember.workspace_id)
        setCurrentOwnerId(ownerId)
        setConfirmAction({ type: 'transfer', member: editMember })
        setActionLoading(false)
        return
      }
      await updateWorkspaceMemberRole(editMember.workspace_id, editMember.user_id!, editRole)
      toast('success', 'Role updated')
      setEditMember(null)
      loadData()
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Failed to update role')
    } finally {
      setActionLoading(false)
    }
  }

  async function handleTransfer() {
    if (!editMember || !currentOwnerId) return
    setActionLoading(true)
    try {
      await transferWorkspaceOwnership(editMember.workspace_id, currentOwnerId, editMember.user_id!)
      toast('success', 'Ownership transferred')
      setEditMember(null)
      setConfirmAction(null)
      setCurrentOwnerId(null)
      loadData()
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Failed to transfer ownership')
    } finally {
      setActionLoading(false)
    }
  }

  async function handleConfirmAction() {
    if (!confirmAction) return
    setActionLoading(true)
    try {
      if (confirmAction.type === 'remove' && confirmAction.member) {
        await removeWorkspaceMember(confirmAction.member.workspace_id, confirmAction.member.user_id!)
        toast('success', 'Member removed')
      } else if (confirmAction.type === 'suspend' && confirmAction.member) {
        await suspendWorkspaceMember(confirmAction.member.user_id!)
        toast('success', 'Member suspended')
      }
      setConfirmAction(null)
      loadData()
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Action failed')
    } finally {
      setActionLoading(false)
    }
  }

  const stats = [
    { label: 'Total', value: total, color: 'var(--color-text-primary)' },
    { label: 'Owners', value: members.filter((m) => m.role === 'owner').length, color: 'var(--color-primary)' },
    { label: 'Editors', value: members.filter((m) => m.role === 'editor').length, color: 'var(--color-accent)' },
    { label: 'Viewers', value: members.filter((m) => m.role === 'viewer').length, color: 'var(--color-text-muted)' },
  ]

  return (
    <div>
      <OwnerPageHeader title="Workspace Members" description="Manage all team members across workspaces." />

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
              placeholder="Search by email or workspace..."
              className="w-full h-11 pl-9 pr-4 rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] border border-[var(--color-border)] text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => { setRoleFilter(e.target.value); handleFilterChange() }}
            className="h-11 px-3 rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] border border-[var(--color-border)] text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
          >
            <option value="all">All roles</option>
            <option value="owner">Owner</option>
            <option value="editor">Editor</option>
            <option value="viewer">Viewer</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); handleFilterChange() }}
            className="h-11 px-3 rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] border border-[var(--color-border)] text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
          >
            <option value="all">All statuses</option>
            <option value="accepted">Active</option>
            <option value="pending">Pending</option>
          </select>
        </div>
      </Card>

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
      ) : members.length === 0 ? (
        <Card>
          <EmptyState
            icon={Users}
            title={debouncedSearch || roleFilter !== 'all' ? 'No matching members' : 'No workspace members yet'}
            description={
              debouncedSearch || roleFilter !== 'all'
                ? 'Try adjusting your search or filters.'
                : 'Members will appear here once users are invited to workspaces.'
            }
            actionLabel={debouncedSearch || roleFilter !== 'all' ? 'Clear filters' : undefined}
            onAction={() => { setSearch(''); setRoleFilter('all'); setStatusFilter('all'); setDebouncedSearch('') }}
          />
        </Card>
      ) : (
        <Card padding={false}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)]">
                  <th className="text-left py-3 px-4"><SortHeader label="Email" sortKey="email" currentSort={sort} currentOrder={order} onSort={handleSort} /></th>
                  <th className="text-left py-3 px-4 hidden sm:table-cell"><span className="text-xs font-medium text-[var(--color-text-muted)]">Name</span></th>
                  <th className="text-left py-3 px-4 hidden md:table-cell"><SortHeader label="Workspace" sortKey="workspace_name" currentSort={sort} currentOrder={order} onSort={handleSort} /></th>
                  <th className="text-left py-3 px-4"><SortHeader label="Role" sortKey="role" currentSort={sort} currentOrder={order} onSort={handleSort} /></th>
                  <th className="text-left py-3 px-4"><SortHeader label="Status" sortKey="accepted_at" currentSort={sort} currentOrder={order} onSort={handleSort} /></th>
                  <th className="text-left py-3 px-4 hidden lg:table-cell"><SortHeader label="Joined" sortKey="invited_at" currentSort={sort} currentOrder={order} onSort={handleSort} /></th>
                  <th className="w-12 py-3 px-4" />
                </tr>
              </thead>
              <tbody>
                {members.map((m) => (
                  <tr
                    key={`${m.workspace_id}-${m.id}`}
                    className="border-b border-[var(--color-border)] last:border-0 hover:bg-[var(--color-surface-secondary)]/50 transition-colors cursor-pointer"
                    onClick={() => setDetailMember(m)}
                  >
                    <td className="py-3 px-4 font-medium text-[var(--color-text-primary)]">{m.email || '—'}</td>
                    <td className="py-3 px-4 text-xs text-[var(--color-text-secondary)] hidden sm:table-cell">{m.display_name || '—'}</td>
                    <td className="py-3 px-4 text-xs text-[var(--color-text-secondary)] hidden md:table-cell">{m.workspace_name || '—'}</td>
                    <td className="py-3 px-4"><RoleBadge role={m.role} /></td>
                    <td className="py-3 px-4"><StatusBadge accepted={!!m.accepted_at} /></td>
                    <td className="py-3 px-4 text-xs text-[var(--color-text-muted)] hidden lg:table-cell">{formatDate(m.invited_at)}</td>
                    <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                      <ActionsMenu
                        member={m}
                        onView={setDetailMember}
                        onChangeRole={(m2) => { setEditMember(m2); setEditRole(m2.role) }}
                        onRemove={(m2) => setConfirmAction({ type: 'remove', member: m2 })}
                        onSuspend={(m2) => setConfirmAction({ type: 'suspend', member: m2 })}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-[var(--color-border)]">
              <p className="text-xs text-[var(--color-text-muted)]">
                {total} member{total !== 1 ? 's' : ''}
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage(Math.max(1, page - 1))}
                  disabled={page <= 1}
                  className="p-1.5 rounded-[var(--radius-sm)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-xs text-[var(--color-text-secondary)]">{page} / {totalPages}</span>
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

      {/* Detail Drawer */}
      <WorkspaceMemberDetailDrawer member={detailMember} onClose={() => setDetailMember(null)} />

      {/* Change Role Drawer */}
      <Drawer open={!!editMember} onClose={() => setEditMember(null)} title="Change Member Role">
        {editMember && (
          <div className="space-y-4">
            <p className="text-sm text-[var(--color-text-secondary)]">
              Changing role for <strong>{editMember.email}</strong> in <strong>{editMember.workspace_name}</strong>
            </p>
            {editMember.role === 'owner' && (
              <div className="bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/20 rounded-[var(--radius-md)] p-3">
                <p className="text-xs text-[var(--color-warning)]">
                  This member is the workspace owner. Demoting them will transfer ownership. Transfer ownership separately first.
                </p>
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-[var(--color-text-muted)] mb-1">New Role</label>
              <select
                value={editRole}
                onChange={(e) => setEditRole(e.target.value as MemberRole)}
                className="w-full h-11 px-3 rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] border border-[var(--color-border)] text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
              >
                <option value="editor">Editor</option>
                <option value="viewer">Viewer</option>
                <option value="owner">Owner (transfer ownership)</option>
              </select>
            </div>
            {editRole === 'owner' && editMember.role !== 'owner' && (
              <div className="bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/20 rounded-[var(--radius-md)] p-3">
                <p className="text-xs text-[var(--color-warning)]">
                  This will transfer workspace ownership to {editMember.email}. The current owner will become an Editor.
                </p>
              </div>
            )}
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="ghost" onClick={() => setEditMember(null)} disabled={actionLoading}>
                Cancel
              </Button>
              <Button onClick={handleChangeRole} loading={actionLoading}>
                Save Role
              </Button>
            </div>
          </div>
        )}
      </Drawer>

      {/* Transfer Ownership Dialog */}
      {editMember && editRole === 'owner' && confirmAction?.type === 'transfer' && (
        <TransferOwnershipDialog
          open
          onClose={() => { setConfirmAction(null); setEditMember(null) }}
          onConfirm={handleTransfer}
          workspaceName={editMember.workspace_name || 'Workspace'}
          currentOwnerEmail={editMember.email || 'Unknown'}
          newOwnerEmail={editMember.email || 'Unknown'}
          loading={actionLoading}
        />
      )}

      {/* Confirm Dialogs */}
      {confirmAction && confirmAction.type !== 'transfer' && (
        <ConfirmDialog
          open
          onClose={() => setConfirmAction(null)}
          onConfirm={handleConfirmAction}
          title={
            confirmAction.type === 'remove' ? 'Remove Member' :
            'Suspend Member'
          }
          message={
            confirmAction.type === 'remove'
              ? 'Are you sure you want to remove this member from the workspace?'
              : 'Are you sure you want to suspend this member from all workspaces?'
          }
          confirmLabel={
            confirmAction.type === 'remove' ? 'Remove' : 'Suspend'
          }
          variant="danger"
          loading={actionLoading}
        />
      )}
    </div>
  )
}
