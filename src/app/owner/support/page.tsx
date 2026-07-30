'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import {
  MessageSquare, Search, MoreHorizontal, Eye,
  AlertCircle, ChevronLeft, ChevronRight, ArrowUpDown,
  Send, X,
} from 'lucide-react'
import { useToast } from '@/components/ui/Toast'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Skeleton, SkeletonCard } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { OwnerPageHeader } from '../OwnerPageHeader'
import { Drawer } from '@/components/ui/Drawer'
import {
  getSupportTicketsList,
  getSupportTicketDetail,
  createSupportMessage,
  updateSupportTicket,
  closeSupportTicket,
} from '@/lib/actions/admin-support'
import type { SupportTicket, SupportTicketListParams, SupportTicketStatus, SupportTicketPriority, SupportMessage } from '@/types/admin-support'

const PAGE_SIZE = 20

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    open: 'bg-[var(--color-info)]/10 text-[var(--color-info)]',
    pending: 'bg-[var(--color-warning)]/10 text-[var(--color-warning)]',
    resolved: 'bg-[var(--color-success)]/10 text-[var(--color-success)]',
    closed: 'bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)]',
  }
  return (
    <span className={`inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full ${styles[status] || styles.open}`}>
      {status}
    </span>
  )
}

function PriorityBadge({ priority }: { priority: string }) {
  const styles: Record<string, string> = {
    low: 'bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)]',
    medium: 'bg-[var(--color-info)]/10 text-[var(--color-info)]',
    high: 'bg-[var(--color-warning)]/10 text-[var(--color-warning)]',
    critical: 'bg-[var(--color-danger)]/10 text-[var(--color-danger)]',
  }
  return (
    <span className={`inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full ${styles[priority] || styles.medium}`}>
      {priority}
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

function formatDateTime(dateStr: string) {
  return new Date(dateStr).toLocaleString('en-US', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

function SupportTicketDetailDrawer({
  ticketId, onClose, onUpdate,
}: {
  ticketId: string | null; onClose: () => void; onUpdate: () => void
}) {
  const { toast } = useToast()
  const [ticket, setTicket] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [replyMessage, setReplyMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!ticketId) return
    setLoading(true)
    getSupportTicketDetail(ticketId)
      .then(setTicket)
      .catch(() => setTicket(null))
      .finally(() => setLoading(false))
  }, [ticketId])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [ticket?.messages])

  async function handleReply() {
    if (!ticketId || !replyMessage.trim()) return
    setSending(true)
    try {
      await createSupportMessage(ticketId, replyMessage.trim())
      setReplyMessage('')
      toast('success', 'Reply sent')
      const updated = await getSupportTicketDetail(ticketId)
      setTicket(updated)
      onUpdate()
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Failed to send reply')
    } finally {
      setSending(false)
    }
  }

  async function handleStatusChange(newStatus: SupportTicketStatus) {
    if (!ticketId) return
    setUpdatingStatus(true)
    try {
      await updateSupportTicket(ticketId, { status: newStatus })
      toast('success', `Status changed to ${newStatus}`)
      const updated = await getSupportTicketDetail(ticketId)
      setTicket(updated)
      onUpdate()
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Failed to update status')
    } finally {
      setUpdatingStatus(false)
    }
  }

  async function handlePriorityChange(newPriority: SupportTicketPriority) {
    if (!ticketId) return
    try {
      await updateSupportTicket(ticketId, { priority: newPriority })
      toast('success', `Priority changed to ${newPriority}`)
      const updated = await getSupportTicketDetail(ticketId)
      setTicket(updated)
      onUpdate()
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Failed to update priority')
    }
  }

  async function handleClose() {
    if (!ticketId) return
    setUpdatingStatus(true)
    try {
      await closeSupportTicket(ticketId)
      toast('success', 'Ticket closed')
      const updated = await getSupportTicketDetail(ticketId)
      setTicket(updated)
      onUpdate()
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Failed to close ticket')
    } finally {
      setUpdatingStatus(false)
    }
  }

  return (
    <Drawer open={!!ticketId} onClose={onClose} title={ticket?.subject || 'Ticket Details'} wide>
      {loading ? (
        <div className="space-y-3">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : ticket ? (
        <div className="flex flex-col h-full">
          {/* Ticket Info */}
          <div className="space-y-3 pb-4 border-b border-[var(--color-border)] mb-4">
            <div className="flex items-center gap-2">
              <StatusBadge status={ticket.status} />
              <PriorityBadge priority={ticket.priority} />
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-[var(--color-text-muted)]">User</p>
                <p className="text-[var(--color-text-primary)]">{ticket.user_id?.slice(0, 8) || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--color-text-muted)]">Workspace</p>
                <p className="text-[var(--color-text-secondary)]">{ticket.workspaces?.name || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--color-text-muted)]">Created</p>
                <p className="text-[var(--color-text-secondary)]">{formatDateTime(ticket.created_at)}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--color-text-muted)]">Updated</p>
                <p className="text-[var(--color-text-secondary)]">{formatDateTime(ticket.updated_at)}</p>
              </div>
            </div>

            {/* Actions: Status, Priority, Close */}
            <div className="flex flex-wrap gap-2 pt-2">
              <select
                value={ticket.status}
                onChange={(e) => handleStatusChange(e.target.value as SupportTicketStatus)}
                disabled={updatingStatus}
                className="h-9 px-2 rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] border border-[var(--color-border)] text-xs text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
              >
                <option value="open">Open</option>
                <option value="pending">Pending</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
              <select
                value={ticket.priority}
                onChange={(e) => handlePriorityChange(e.target.value as SupportTicketPriority)}
                className="h-9 px-2 rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] border border-[var(--color-border)] text-xs text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
              {ticket.status !== 'closed' && (
                <Button variant="ghost" onClick={handleClose} loading={updatingStatus} className="h-9 text-xs">
                  <X className="h-3 w-3" /> Close
                </Button>
              )}
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto space-y-3 mb-4 min-h-0">
            {(ticket.messages || []).length === 0 ? (
              <p className="text-sm text-[var(--color-text-muted)] text-center py-8">No messages yet.</p>
            ) : (
              (ticket.messages || []).map((msg: SupportMessage) => (
                <div
                  key={msg.id}
                  className="bg-[var(--color-surface-secondary)] rounded-[var(--radius-md)] p-3"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium text-[var(--color-text-primary)]">
                      {msg.sender_id?.slice(0, 8) || 'Unknown'}
                    </span>
                    <span className="text-xs text-[var(--color-text-muted)]">
                      {formatDateTime(msg.created_at)}
                    </span>
                  </div>
                  <p className="text-sm text-[var(--color-text-secondary)] whitespace-pre-wrap">
                    {msg.message}
                  </p>
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Reply Input */}
          {ticket.status !== 'closed' && (
            <div className="border-t border-[var(--color-border)] pt-4">
              <div className="flex gap-2">
                <textarea
                  value={replyMessage}
                  onChange={(e) => setReplyMessage(e.target.value)}
                  placeholder="Type your reply..."
                  rows={2}
                  className="flex-1 rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] border border-[var(--color-border)] px-3 py-2 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] resize-none"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      handleReply()
                    }
                  }}
                />
                <Button onClick={handleReply} loading={sending} className="self-end">
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <p className="text-sm text-[var(--color-text-muted)]">Failed to load ticket.</p>
      )}
    </Drawer>
  )
}

function ActionsMenu({
  ticket, onView,
}: {
  ticket: SupportTicket; onView: (t: SupportTicket) => void
}) {
  const [open, setOpen] = useState(false)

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
          <div className="absolute right-0 top-full mt-1 z-50 w-36 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-[var(--radius-md)] shadow-[var(--shadow-md)] py-1">
            <button
              onClick={() => { onView(ticket); setOpen(false) }}
              className="flex w-full items-center gap-2 px-3 py-2 text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-colors cursor-pointer"
            >
              <Eye className="h-4 w-4" />
              View
            </button>
          </div>
        </>
      )}
    </div>
  )
}

export default function OwnerSupportPage() {
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [tickets, setTickets] = useState<SupportTicket[]>([])
  const [total, setTotal] = useState(0)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [sort, setSort] = useState('created_at')
  const [order, setOrder] = useState('desc')
  const [page, setPage] = useState(1)
  const [error, setError] = useState<string | null>(null)
  const [detailTicketId, setDetailTicketId] = useState<string | null>(null)
  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const totalPages = Math.ceil(total / PAGE_SIZE)

  const fetchTickets = useCallback(async (params: SupportTicketListParams) => {
    setLoading(true)
    setError(null)
    try {
      const result = await getSupportTicketsList(params)
      setTickets(result.data)
      setTotal(result.total)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load tickets')
      setTickets([])
      setTotal(0)
    } finally {
      setLoading(false)
    }
  }, [])

  const loadData = useCallback(() => {
    fetchTickets({
      search: debouncedSearch,
      status: statusFilter,
      priority: priorityFilter,
      sort,
      order,
      page,
      pageSize: PAGE_SIZE,
    })
  }, [debouncedSearch, statusFilter, priorityFilter, sort, order, page, fetchTickets])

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

  const stats = [
    { label: 'Open', value: tickets.filter((t) => t.status === 'open').length, color: 'var(--color-info)' },
    { label: 'Pending', value: tickets.filter((t) => t.status === 'pending').length, color: 'var(--color-warning)' },
    { label: 'Resolved', value: tickets.filter((t) => t.status === 'resolved').length, color: 'var(--color-success)' },
    { label: 'Closed', value: tickets.filter((t) => t.status === 'closed').length, color: 'var(--color-text-muted)' },
  ]

  return (
    <div>
      <OwnerPageHeader title="Support" description="User support tickets and inquiries." />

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
              placeholder="Search tickets..."
              className="w-full h-11 pl-9 pr-4 rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] border border-[var(--color-border)] text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); handleFilterChange() }}
            className="h-11 px-3 rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] border border-[var(--color-border)] text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
          >
            <option value="all">All statuses</option>
            <option value="open">Open</option>
            <option value="pending">Pending</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>
          <select
            value={priorityFilter}
            onChange={(e) => { setPriorityFilter(e.target.value); handleFilterChange() }}
            className="h-11 px-3 rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] border border-[var(--color-border)] text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
          >
            <option value="all">All priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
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
      ) : tickets.length === 0 ? (
        <Card>
          <EmptyState
            icon={MessageSquare}
            title={debouncedSearch || statusFilter !== 'all' ? 'No matching tickets' : 'No support tickets yet'}
            description={
              debouncedSearch || statusFilter !== 'all'
                ? 'Try adjusting your search or filters.'
                : 'Support tickets will appear here once users submit inquiries.'
            }
            actionLabel={debouncedSearch || statusFilter !== 'all' ? 'Clear filters' : undefined}
            onAction={() => { setSearch(''); setStatusFilter('all'); setPriorityFilter('all'); setDebouncedSearch('') }}
          />
        </Card>
      ) : (
        <Card padding={false}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)]">
                  <th className="text-left py-3 px-4"><SortHeader label="Subject" sortKey="subject" currentSort={sort} currentOrder={order} onSort={handleSort} /></th>
                  <th className="text-left py-3 px-4 hidden sm:table-cell"><span className="text-xs font-medium text-[var(--color-text-muted)]">User</span></th>
                  <th className="text-left py-3 px-4 hidden md:table-cell"><span className="text-xs font-medium text-[var(--color-text-muted)]">Workspace</span></th>
                  <th className="text-left py-3 px-4"><SortHeader label="Status" sortKey="status" currentSort={sort} currentOrder={order} onSort={handleSort} /></th>
                  <th className="text-left py-3 px-4"><SortHeader label="Priority" sortKey="priority" currentSort={sort} currentOrder={order} onSort={handleSort} /></th>
                  <th className="text-left py-3 px-4 hidden lg:table-cell"><SortHeader label="Date" sortKey="created_at" currentSort={sort} currentOrder={order} onSort={handleSort} /></th>
                  <th className="w-12 py-3 px-4" />
                </tr>
              </thead>
              <tbody>
                {tickets.map((t) => (
                  <tr
                    key={t.id}
                    className="border-b border-[var(--color-border)] last:border-0 hover:bg-[var(--color-surface-secondary)]/50 transition-colors cursor-pointer"
                    onClick={() => setDetailTicketId(t.id)}
                  >
                    <td className="py-3 px-4 font-medium text-[var(--color-text-primary)] max-w-[200px] truncate">{t.subject}</td>
                    <td className="py-3 px-4 text-xs text-[var(--color-text-secondary)] hidden sm:table-cell">{t.user_email || t.user_id?.slice(0, 8) || '—'}</td>
                    <td className="py-3 px-4 text-xs text-[var(--color-text-secondary)] hidden md:table-cell">{t.workspace_name || '—'}</td>
                    <td className="py-3 px-4"><StatusBadge status={t.status} /></td>
                    <td className="py-3 px-4"><PriorityBadge priority={t.priority} /></td>
                    <td className="py-3 px-4 text-xs text-[var(--color-text-muted)] hidden lg:table-cell">{formatDate(t.created_at)}</td>
                    <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                      <ActionsMenu
                        ticket={t}
                        onView={(t2) => setDetailTicketId(t2.id)}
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
                {total} ticket{total !== 1 ? 's' : ''}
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

      {/* Ticket Detail Drawer */}
      <SupportTicketDetailDrawer
        ticketId={detailTicketId}
        onClose={() => setDetailTicketId(null)}
        onUpdate={loadData}
      />
    </div>
  )
}
