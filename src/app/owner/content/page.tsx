'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import {
  FileText, Search, MoreHorizontal, Eye, Pencil,
  AlertCircle, Trash2, RotateCcw, ChevronLeft, ChevronRight,
  ArrowUpDown, X,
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
import {
  getContentList,
  getContentDetail,
  updateContent,
  deleteContent,
  restoreContent,
  bulkDeleteContent,
  bulkRestoreContent,
} from '@/lib/actions/admin-content'
import type { ContentAdminRow, ContentAdminListParams, ContentUpdateData } from '@/types/admin-content'

const PAGE_SIZE = 20

function StatusBadge({ status, deleted }: { status: string; deleted: boolean }) {
  if (deleted) {
    return (
      <span className="inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)]">
        Deleted
      </span>
    )
  }
  const styles: Record<string, string> = {
    published: 'bg-[var(--color-success)]/10 text-[var(--color-success)]',
    scheduled: 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]',
    ready: 'bg-[var(--color-accent)]/10 text-[var(--color-accent)]',
    draft: 'bg-[var(--color-warning)]/10 text-[var(--color-warning)]',
    idea: 'bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)]',
    failed: 'bg-[var(--color-danger)]/10 text-[var(--color-danger)]',
  }
  return (
    <span className={`inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full ${styles[status] || styles.draft}`}>
      {status}
    </span>
  )
}

function PlatformBadge({ platform }: { platform: string | null }) {
  if (!platform) return <span className="text-xs text-[var(--color-text-muted)]">—</span>
  return (
    <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)]">
      {platform}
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

function ContentDetailDrawer({ contentId, onClose }: { contentId: string | null; onClose: () => void }) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!contentId) return
    setLoading(true)
    getContentDetail(contentId)
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false))
  }, [contentId])

  return (
    <Drawer open={!!contentId} onClose={onClose} title="Content Details" wide>
      {loading ? (
        <div className="space-y-3">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : data ? (
        <div className="space-y-4">
          <div>
            <p className="text-xs text-[var(--color-text-muted)] mb-1">Title</p>
            <p className="text-sm font-medium text-[var(--color-text-primary)]">{data.title || 'Untitled'}</p>
          </div>
          <div>
            <p className="text-xs text-[var(--color-text-muted)] mb-1">Body</p>
            <p className="text-sm text-[var(--color-text-secondary)] whitespace-pre-wrap">{data.caption || '—'}</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-xs text-[var(--color-text-muted)] mb-1">Platform</p>
              <PlatformBadge platform={data.platform} />
            </div>
            <div>
              <p className="text-xs text-[var(--color-text-muted)] mb-1">Status</p>
              <StatusBadge status={data.status} deleted={!!data.deleted_at} />
            </div>
          </div>
          <div>
            <p className="text-xs text-[var(--color-text-muted)] mb-1">Workspace</p>
            <p className="text-sm text-[var(--color-text-secondary)]">{data.workspaces?.name || '—'}</p>
          </div>
          {data.scheduled_at && (
            <div>
              <p className="text-xs text-[var(--color-text-muted)] mb-1">Scheduled At</p>
              <p className="text-sm text-[var(--color-text-secondary)]">{new Date(data.scheduled_at).toLocaleString()}</p>
            </div>
          )}
          {data.published_at && (
            <div>
              <p className="text-xs text-[var(--color-text-muted)] mb-1">Published At</p>
              <p className="text-sm text-[var(--color-text-secondary)]">{new Date(data.published_at).toLocaleString()}</p>
            </div>
          )}
          <div>
            <p className="text-xs text-[var(--color-text-muted)] mb-1">Created At</p>
            <p className="text-sm text-[var(--color-text-secondary)]">{new Date(data.created_at).toLocaleString()}</p>
          </div>
        </div>
      ) : (
        <p className="text-sm text-[var(--color-text-muted)]">Failed to load content details.</p>
      )}
    </Drawer>
  )
}

function ContentEditDrawer({
  contentId, onClose, onSaved,
}: {
  contentId: string | null; onClose: () => void; onSaved: () => void
}) {
  const { toast } = useToast()
  const [title, setTitle] = useState('')
  const [caption, setCaption] = useState('')
  const [platform, setPlatform] = useState('instagram')
  const [status, setStatus] = useState('draft')
  const [scheduledAt, setScheduledAt] = useState('')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!contentId) return
    setLoading(true)
    getContentDetail(contentId)
      .then((d) => {
        if (d) {
          setTitle(d.title || '')
          setCaption(d.caption || '')
          setPlatform(d.platform || 'instagram')
          setStatus(d.status || 'draft')
          setScheduledAt(d.scheduled_at ? d.scheduled_at.slice(0, 16) : '')
        }
      })
      .catch(() => setError('Failed to load content'))
      .finally(() => setLoading(false))
  }, [contentId])

  async function handleSave() {
    if (!contentId) return
    if (!title.trim()) { setError('Title is required'); return }
    setSaving(true)
    setError('')
    try {
      const updates: ContentUpdateData = {
        title: title.trim(),
        caption: caption.trim(),
        platform,
        status,
        scheduled_at: scheduledAt ? new Date(scheduledAt).toISOString() : null,
      }
      await updateContent(contentId, updates)
      toast('success', 'Content updated')
      onSaved()
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to update')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Drawer open={!!contentId} onClose={onClose} title="Edit Content">
      {loading ? (
        <div className="space-y-3">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : (
        <div className="space-y-4">
          <Input
            label="Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Content title"
          />
          <div>
            <label className="block text-xs font-medium text-[var(--color-text-muted)] mb-1">Body</label>
            <textarea
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Content body"
              rows={4}
              className="w-full rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] border border-[var(--color-border)] px-3 py-2 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] resize-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--color-text-muted)] mb-1">Platform</label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="w-full h-11 px-3 rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] border border-[var(--color-border)] text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
              >
                <option value="instagram">Instagram</option>
                <option value="facebook">Facebook</option>
                <option value="twitter">Twitter</option>
                <option value="linkedin">LinkedIn</option>
                <option value="tiktok">TikTok</option>
                <option value="threads">Threads</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--color-text-muted)] mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full h-11 px-3 rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] border border-[var(--color-border)] text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
              >
                <option value="draft">Draft</option>
                <option value="idea">Idea</option>
                <option value="ready">Ready</option>
                <option value="scheduled">Scheduled</option>
              </select>
            </div>
          </div>
          <Input
            label="Scheduled At"
            type="datetime-local"
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
          />
          {error && (
            <p className="text-xs text-[var(--color-danger)]">{error}</p>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={handleSave} loading={saving}>
              Save Changes
            </Button>
          </div>
        </div>
      )}
    </Drawer>
  )
}

function ContentBulkActionsBar({
  count, onDelete, onRestore, onClear,
}: {
  count: number; onDelete: () => void; onRestore: () => void; onClear: () => void
}) {
  if (count === 0) return null
  return (
    <div className="flex items-center justify-between px-4 py-3 bg-[var(--color-primary)]/5 border-b border-[var(--color-border)]">
      <p className="text-sm text-[var(--color-text-primary)]">
        {count} item{count !== 1 ? 's' : ''} selected
      </p>
      <div className="flex items-center gap-2">
        <Button variant="danger" onClick={onDelete}>
          <Trash2 className="h-4 w-4" /> Delete Selected
        </Button>
        <Button variant="secondary" onClick={onRestore}>
          <RotateCcw className="h-4 w-4" /> Restore Selected
        </Button>
        <button
          onClick={onClear}
          className="p-1.5 rounded-[var(--radius-sm)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-colors cursor-pointer"
          aria-label="Clear selection"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

function ActionsMenu({
  content,
  onView,
  onEdit,
  onDelete,
  onRestore,
}: {
  content: ContentAdminRow
  onView: (c: ContentAdminRow) => void
  onEdit: (c: ContentAdminRow) => void
  onDelete: (c: ContentAdminRow) => void
  onRestore: (c: ContentAdminRow) => void
}) {
  const [open, setOpen] = useState(false)

  const actions: { label: string; icon: any; onClick: () => void; danger?: boolean }[] = [
    { label: 'View', icon: Eye, onClick: () => { onView(content); setOpen(false) } },
    { label: 'Edit', icon: Pencil, onClick: () => { onEdit(content); setOpen(false) } },
  ]

  if (content.deleted_at) {
    actions.push({ label: 'Restore', icon: RotateCcw, onClick: () => { onRestore(content); setOpen(false) } })
  } else {
    actions.push({ label: 'Delete', icon: Trash2, onClick: () => { onDelete(content); setOpen(false) }, danger: true })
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

export default function OwnerContentPage() {
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [content, setContent] = useState<ContentAdminRow[]>([])
  const [total, setTotal] = useState(0)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [platformFilter, setPlatformFilter] = useState('all')
  const [sort, setSort] = useState('created_at')
  const [order, setOrder] = useState('desc')
  const [page, setPage] = useState(1)
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [detailContentId, setDetailContentId] = useState<string | null>(null)
  const [editContentId, setEditContentId] = useState<string | null>(null)
  const [confirmAction, setConfirmAction] = useState<{
    type: string; content?: ContentAdminRow
  } | null>(null)
  const [actionLoading, setActionLoading] = useState(false)
  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const totalPages = Math.ceil(total / PAGE_SIZE)

  const fetchContent = useCallback(async (params: ContentAdminListParams) => {
    setLoading(true)
    setError(null)
    try {
      const result = await getContentList(params)
      setContent(result.data)
      setTotal(result.total)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load content')
      setContent([])
      setTotal(0)
    } finally {
      setLoading(false)
    }
  }, [])

  const loadData = useCallback(() => {
    fetchContent({
      search: debouncedSearch,
      status: statusFilter,
      platform: platformFilter,
      sort,
      order,
      page,
      pageSize: PAGE_SIZE,
    })
  }, [debouncedSearch, statusFilter, platformFilter, sort, order, page, fetchContent])

  useEffect(() => {
    loadData()
  }, [loadData])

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

  function handleSelectAll(checked: boolean) {
    if (checked) {
      setSelected(new Set(content.map((c) => c.id)))
    } else {
      setSelected(new Set())
    }
  }

  function handleSelectOne(id: string, checked: boolean) {
    const next = new Set(selected)
    if (checked) next.add(id)
    else next.delete(id)
    setSelected(next)
  }

  async function handleConfirmAction() {
    if (!confirmAction) return
    setActionLoading(true)
    try {
      if (confirmAction.type === 'delete' && confirmAction.content) {
        await deleteContent(confirmAction.content.id)
        toast('success', 'Content deleted')
      } else if (confirmAction.type === 'restore' && confirmAction.content) {
        await restoreContent(confirmAction.content.id)
        toast('success', 'Content restored')
      } else if (confirmAction.type === 'bulk_delete') {
        await bulkDeleteContent(Array.from(selected))
        toast('success', `${selected.size} items deleted`)
        setSelected(new Set())
      } else if (confirmAction.type === 'bulk_restore') {
        await bulkRestoreContent(Array.from(selected))
        toast('success', `${selected.size} items restored`)
        setSelected(new Set())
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
    { label: 'Published', value: content.filter((c) => c.status === 'published' && !c.deleted_at).length, color: 'var(--color-success)' },
    { label: 'Scheduled', value: content.filter((c) => c.status === 'scheduled' && !c.deleted_at).length, color: 'var(--color-primary)' },
    { label: 'Draft', value: content.filter((c) => c.status === 'draft' && !c.deleted_at).length, color: 'var(--color-warning)' },
    { label: 'Deleted', value: content.filter((c) => c.deleted_at).length, color: 'var(--color-text-muted)' },
  ]

  return (
    <div>
      <OwnerPageHeader title="Content" description="Manage all user content across workspaces." />

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 mb-6">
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
              placeholder="Search content title and body..."
              className="w-full h-11 pl-9 pr-4 rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] border border-[var(--color-border)] text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); handleFilterChange() }}
            className="h-11 px-3 rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] border border-[var(--color-border)] text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
          >
            <option value="all">All statuses</option>
            <option value="idea">Idea</option>
            <option value="draft">Draft</option>
            <option value="ready">Ready</option>
            <option value="scheduled">Scheduled</option>
            <option value="published">Published</option>
            <option value="failed">Failed</option>
            <option value="deleted">Deleted</option>
          </select>
          <select
            value={platformFilter}
            onChange={(e) => { setPlatformFilter(e.target.value); handleFilterChange() }}
            className="h-11 px-3 rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] border border-[var(--color-border)] text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
          >
            <option value="all">All platforms</option>
            <option value="instagram">Instagram</option>
            <option value="facebook">Facebook</option>
            <option value="twitter">Twitter</option>
            <option value="linkedin">LinkedIn</option>
            <option value="tiktok">TikTok</option>
            <option value="threads">Threads</option>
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
      ) : content.length === 0 ? (
        <Card>
          <EmptyState
            icon={FileText}
            title={debouncedSearch || statusFilter !== 'all' || platformFilter !== 'all' ? 'No matching content' : 'No content yet'}
            description={
              debouncedSearch || statusFilter !== 'all' || platformFilter !== 'all'
                ? 'Try adjusting your search or filters.'
                : 'Content will appear here once users start creating posts.'
            }
            actionLabel={debouncedSearch || statusFilter !== 'all' || platformFilter !== 'all' ? 'Clear filters' : undefined}
            onAction={() => { setSearch(''); setStatusFilter('all'); setPlatformFilter('all'); setDebouncedSearch('') }}
          />
        </Card>
      ) : (
        <Card padding={false}>
          <div className="overflow-x-auto">
            {/* Bulk Actions Bar */}
            <ContentBulkActionsBar
              count={selected.size}
              onDelete={() => setConfirmAction({ type: 'bulk_delete' })}
              onRestore={() => setConfirmAction({ type: 'bulk_restore' })}
              onClear={() => setSelected(new Set())}
            />

            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)]">
                  <th className="py-3 px-4 w-10">
                    <input
                      type="checkbox"
                      checked={content.length > 0 && selected.size === content.length}
                      onChange={(e) => handleSelectAll(e.target.checked)}
                      className="rounded-[var(--radius-sm)] border-[var(--color-border)] text-[var(--color-primary)] focus:ring-[var(--color-primary)] cursor-pointer"
                    />
                  </th>
                  <th className="text-left py-3 px-4"><SortHeader label="Title" sortKey="title" currentSort={sort} currentOrder={order} onSort={handleSort} /></th>
                  <th className="text-left py-3 px-4 hidden sm:table-cell"><span className="text-xs font-medium text-[var(--color-text-muted)]">Workspace</span></th>
                  <th className="text-left py-3 px-4"><SortHeader label="Platform" sortKey="platform" currentSort={sort} currentOrder={order} onSort={handleSort} /></th>
                  <th className="text-left py-3 px-4"><SortHeader label="Status" sortKey="status" currentSort={sort} currentOrder={order} onSort={handleSort} /></th>
                  <th className="text-left py-3 px-4 hidden lg:table-cell"><SortHeader label="Scheduled" sortKey="scheduled_at" currentSort={sort} currentOrder={order} onSort={handleSort} /></th>
                  <th className="text-left py-3 px-4 hidden lg:table-cell"><SortHeader label="Created" sortKey="created_at" currentSort={sort} currentOrder={order} onSort={handleSort} /></th>
                  <th className="w-12 py-3 px-4" />
                </tr>
              </thead>
              <tbody>
                {content.map((c) => (
                  <tr
                    key={c.id}
                    className={`border-b border-[var(--color-border)] last:border-0 hover:bg-[var(--color-surface-secondary)]/50 transition-colors cursor-pointer ${
                      c.deleted_at ? 'opacity-60' : ''
                    }`}
                    onClick={() => setDetailContentId(c.id)}
                  >
                    <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selected.has(c.id)}
                        onChange={(e) => handleSelectOne(c.id, e.target.checked)}
                        className="rounded-[var(--radius-sm)] border-[var(--color-border)] text-[var(--color-primary)] focus:ring-[var(--color-primary)] cursor-pointer"
                      />
                    </td>
                    <td className="py-3 px-4 font-medium text-[var(--color-text-primary)] max-w-[200px] truncate">
                      {c.title || 'Untitled'}
                    </td>
                    <td className="py-3 px-4 text-xs text-[var(--color-text-secondary)] hidden sm:table-cell">{c.workspace_name || '—'}</td>
                    <td className="py-3 px-4"><PlatformBadge platform={c.platform} /></td>
                    <td className="py-3 px-4"><StatusBadge status={c.status} deleted={!!c.deleted_at} /></td>
                    <td className="py-3 px-4 text-xs text-[var(--color-text-muted)] hidden lg:table-cell">{formatDate(c.scheduled_at)}</td>
                    <td className="py-3 px-4 text-xs text-[var(--color-text-muted)] hidden lg:table-cell">{formatDate(c.created_at)}</td>
                    <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                      <ActionsMenu
                        content={c}
                        onView={(c2) => setDetailContentId(c2.id)}
                        onEdit={(c2) => { setEditContentId(c2.id); setDetailContentId(null) }}
                        onDelete={(c2) => setConfirmAction({ type: 'delete', content: c2 })}
                        onRestore={(c2) => setConfirmAction({ type: 'restore', content: c2 })}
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
                {total} item{total !== 1 ? 's' : ''}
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

      {/* Detail Drawer */}
      <ContentDetailDrawer
        contentId={detailContentId}
        onClose={() => setDetailContentId(null)}
      />

      {/* Edit Drawer */}
      <ContentEditDrawer
        contentId={editContentId}
        onClose={() => setEditContentId(null)}
        onSaved={loadData}
      />

      {/* Confirm Dialog */}
      {confirmAction && (
        <ConfirmDialog
          open
          onClose={() => setConfirmAction(null)}
          onConfirm={handleConfirmAction}
          title={
            confirmAction.type === 'delete' ? 'Delete Content' :
            confirmAction.type === 'restore' ? 'Restore Content' :
            confirmAction.type === 'bulk_delete' ? 'Delete Selected' :
            'Restore Selected'
          }
          message={
            confirmAction.type === 'delete' ? 'Are you sure you want to delete this content? It can be restored later.' :
            confirmAction.type === 'restore' ? 'Restore this content from deletion?' :
            confirmAction.type === 'bulk_delete' ? `Delete ${selected.size} items? They can be restored later.` :
            `Restore ${selected.size} items?`
          }
          confirmLabel={
            confirmAction.type === 'delete' ? 'Delete' :
            confirmAction.type === 'restore' ? 'Restore' :
            confirmAction.type === 'bulk_delete' ? 'Delete All' :
            'Restore All'
          }
          variant={
            confirmAction.type === 'bulk_delete' || confirmAction.type === 'delete' ? 'danger' : 'warning'
          }
          loading={actionLoading}
        />
      )}
    </div>
  )
}
