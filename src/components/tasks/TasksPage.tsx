'use client'

import { type DragEvent, useEffect, useMemo, useState } from 'react'
import {
  Calendar, CheckCircle2, ChevronDown, LayoutGrid, List, Pencil, Plus, Search, Trash2, User, X,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { EmptyState } from '@/components/ui/EmptyState'
import { Input } from '@/components/ui/Input'
import { Skeleton } from '@/components/ui/Skeleton'
import { useToast } from '@/components/ui/Toast'
import {
  createTask, deleteTask, listTasks, updateTask,
  type TaskRow, type TaskStatus, type TaskWithAssignee,
} from '@/lib/actions/tasks'
import { getWorkspaceMembers, type MemberWithProfile } from '@/lib/actions/members'
import { hasPermission } from '@/lib/permissions'
import type { WorkspaceRole } from '@/types/roles'
import { useI18n } from '@/components/I18nProvider'
import { fmtDate } from '@/lib/format-localized'


interface TasksPageProps {
  workspaceId: string
  currentRole: WorkspaceRole | null
  currentUserId: string
  initialTasks?: TaskWithAssignee[]
  initialMembers?: MemberWithProfile[]
}

type ViewMode = 'list' | 'board'
type StatusFilter = 'all' | TaskStatus

const STATUS_META: Record<TaskStatus, { label: string; dot: string; badge: string }> = {
  todo: { label: 'Todo', dot: 'bg-[var(--color-text-muted)]', badge: 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)]' },
  in_progress: { label: 'In Progress', dot: 'bg-[var(--color-info)]', badge: 'bg-[var(--color-info)]/10 text-[var(--color-info)]' },
  done: { label: 'Done', dot: 'bg-[var(--color-success)]', badge: 'bg-[var(--color-success)]/10 text-[var(--color-success)]' },
}

const STATUS_ORDER: TaskStatus[] = ['todo', 'in_progress', 'done']

function formatDueDate(iso: string): string {
  return fmtDate(iso, { month: 'short', day: 'numeric', year: 'numeric' })
}

function isOverdue(iso: string): boolean {
  return new Date(iso).getTime() < new Date(new Date().toDateString()).getTime()
}

function dateInputValue(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function dateInputToIso(value: string): string | null {
  if (!value) return null
  return new Date(`${value}T00:00:00`).toISOString()
}

export function TasksPage({ workspaceId, currentRole, currentUserId, initialTasks, initialMembers }: TasksPageProps) {
  const { t } = useI18n()
  const [tasks, setTasks] = useState<TaskWithAssignee[]>(initialTasks ?? [])
  const [members, setMembers] = useState<MemberWithProfile[]>(initialMembers ?? [])
  const [loading, setLoading] = useState(!initialTasks)
  const [view, setView] = useState<ViewMode>('list')
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [showEditor, setShowEditor] = useState(false)
  const [editing, setEditing] = useState<TaskWithAssignee | null>(null)
  const [deleting, setDeleting] = useState<TaskWithAssignee | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [dragOverStatus, setDragOverStatus] = useState<TaskStatus | null>(null)
  const { toast } = useToast()

  const isManager = hasPermission(currentRole, 'tasks:update:any')

  useEffect(() => {
    // Server already sent the data with the page: no client round trips.
    if (initialTasks) {
      // Silent refresh (no skeleton) in case the page came from the router cache.
      listTasks(workspaceId).then(setTasks).catch(() => {})
      getWorkspaceMembers(workspaceId).then(setMembers).catch(() => {})
      return
    }
    listTasks(workspaceId)
      .then(setTasks)
      .catch((err) => toast('error', err instanceof Error ? err.message : t('Failed to load tasks')))
      .finally(() => setLoading(false))
    getWorkspaceMembers(workspaceId)
      .then(setMembers)
      .catch(() => {})
  }, [workspaceId, toast, t, initialTasks])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return tasks.filter((task) => {
      if (statusFilter !== 'all' && task.status !== statusFilter) return false
      if (!q) return true
      return (
        task.title.toLowerCase().includes(q) ||
        task.description.toLowerCase().includes(q) ||
        (task.assignee_name ?? '').toLowerCase().includes(q)
      )
    })
  }, [tasks, query, statusFilter])

  const canEditTask = (task: TaskWithAssignee) => isManager || task.assignee_id === currentUserId
  const canDeleteTask = () => isManager

  const handleStatusChange = async (task: TaskWithAssignee, status: TaskStatus) => {
    if (!canEditTask(task)) return
    const previous = tasks
    setTasks((current) => current.map((t) => (t.id === task.id ? { ...t, status } : t)))
    try {
      await updateTask(task.id, { status })
    } catch (err) {
      setTasks(previous)
      toast('error', err instanceof Error ? err.message : t('Failed to update task'))
    }
  }

  const handleCardDragStart = (e: DragEvent<HTMLDivElement>, task: TaskWithAssignee) => {
    if (!canEditTask(task)) return
    setDraggingId(task.id)
    e.dataTransfer.setData('text/plain', task.id)
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleColumnDrop = (e: DragEvent<HTMLDivElement>, status: TaskStatus) => {
    e.preventDefault()
    setDragOverStatus(null)
    const id = e.dataTransfer.getData('text/plain')
    setDraggingId(null)
    if (!id) return
    const task = tasks.find((t) => t.id === id)
    if (!task || task.status === status || !canEditTask(task)) return
    handleStatusChange(task, status)
  }

  const handleDelete = async () => {
    if (!deleting) return
    setDeleteLoading(true)
    try {
      await deleteTask(deleting.id)
      setTasks((current) => current.filter((t) => t.id !== deleting.id))
      toast('success', t('Task deleted'))
      setDeleting(null)
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('Failed to delete task'))
    } finally {
      setDeleteLoading(false)
    }
  }

  const handleSaved = (saved: TaskRow, mode: 'created' | 'updated') => {
    const member = members.find((m) => m.user_id === saved.assignee_id)
    const decorated: TaskWithAssignee = {
      ...saved,
      assignee_name: member?.display_name || null,
      assignee_avatar: member?.avatar_url || null,
    }
    setTasks((current) => {
      if (mode === 'created') return [decorated, ...current]
      return current.map((t) => (t.id === decorated.id ? decorated : t))
    })
    setShowEditor(false)
    setEditing(null)
  }

  if (loading && tasks.length === 0) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">{t('Tasks')}</h1>
          <p className="mt-0.5 text-sm text-[var(--color-text-muted)]">
            {tasks.length} {tasks.length === 1 ? t('task') : t('tasks')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] p-0.5">
            <button
              onClick={() => setView('list')}
              className={`flex cursor-pointer items-center gap-1.5 rounded-[var(--radius-sm)] px-3 py-1.5 text-xs font-medium transition-colors ${
                view === 'list'
                  ? 'bg-[var(--color-primary)] text-white'
                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
              }`}
              aria-label={t('List view')}
            >
              <List className="h-3.5 w-3.5" />
              {t('List')}
            </button>
            <button
              onClick={() => setView('board')}
              className={`flex cursor-pointer items-center gap-1.5 rounded-[var(--radius-sm)] px-3 py-1.5 text-xs font-medium transition-colors ${
                view === 'board'
                  ? 'bg-[var(--color-primary)] text-white'
                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
              }`}
              aria-label={t('Board view')}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              {t('Board')}
            </button>
          </div>
          {hasPermission(currentRole, 'tasks:create') && (
            <Button onClick={() => { setEditing(null); setShowEditor(true) }}>
              <Plus className="h-4 w-4" />
              {t('New task')}
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-52 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]" />
          <Input
            placeholder={t('Search tasks or assignee…')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex items-center gap-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] p-0.5">
          {(['all', ...STATUS_ORDER] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`cursor-pointer rounded-[var(--radius-sm)] px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                statusFilter === s
                  ? 'bg-[var(--color-primary)] text-white'
                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              {s === 'all' ? t('All') : t(STATUS_META[s].label)}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title={tasks.length === 0 ? t('No tasks yet') : t('No tasks match your filters')}
          description={
            tasks.length === 0
              ? isManager
                ? t('Create your first task to start tracking work.')
                : t('Tasks assigned to you will show up here.')
              : t('Try a different search or status filter.')
          }
        />
      ) : view === 'list' ? (
        <div className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)]">
          <div className="hidden grid-cols-[minmax(0,1fr)_140px_160px_120px_96px] gap-4 border-b border-[var(--color-border)] px-5 py-3 text-xs font-semibold text-[var(--color-text-muted)] md:grid">
            <span>{t('Task')}</span>
            <span>{t('Status')}</span>
            <span>{t('Assignee')}</span>
            <span>{t('Due date')}</span>
            <span className="text-right">{t('Actions')}</span>
          </div>
          {filtered.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              editable={canEditTask(task)}
              canDelete={canDeleteTask()}
              onStatusChange={(status) => handleStatusChange(task, status)}
              onEdit={() => { setEditing(task); setShowEditor(true) }}
              onDelete={() => setDeleting(task)}
            />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {STATUS_ORDER.map((status) => (
            <div
              key={status}
              onDragOver={(e) => {
                e.preventDefault()
                e.dataTransfer.dropEffect = 'move'
                setDragOverStatus(status)
              }}
              onDragLeave={() => setDragOverStatus((current) => (current === status ? null : current))}
              onDrop={(e) => handleColumnDrop(e, status)}
              className={`rounded-[var(--radius-lg)] border p-3 transition-colors ${
                dragOverStatus === status && draggingId
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/5'
                  : 'border-[var(--color-border)] bg-[var(--color-surface-secondary)]/50'
              }`}
            >
              <div className="mb-3 flex items-center gap-2 px-1">
                <span className={`h-2 w-2 rounded-full ${STATUS_META[status].dot}`} />
                <span className="text-xs font-semibold text-[var(--color-text-primary)]">
                   {t(STATUS_META[status].label)}
                 </span>
                 <span className="ml-auto rounded-full bg-[var(--color-surface)] px-2 py-0.5 text-[10px] font-medium text-[var(--color-text-muted)]">
                  {filtered.filter((t) => t.status === status).length}
                </span>
              </div>
              <div className="space-y-2">
                {filtered.filter((t) => t.status === status).map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    editable={canEditTask(task)}
                    dragging={draggingId === task.id}
                    onDragStart={(e) => handleCardDragStart(e, task)}
                    onDragEnd={() => setDraggingId(null)}
                    onStatusChange={(next) => handleStatusChange(task, next)}
                    onEdit={() => { setEditing(task); setShowEditor(true) }}
                  />
                ))}
                {filtered.filter((t) => t.status === status).length === 0 && (
                  <p className="rounded-[var(--radius-md)] border border-dashed border-[var(--color-border)] px-3 py-6 text-center text-xs text-[var(--color-text-muted)]">
                    {t('No tasks')}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showEditor && (
        <TaskEditorModal
          workspaceId={workspaceId}
          currentRole={currentRole}
          task={editing}
          members={members}
          onClose={() => { setShowEditor(false); setEditing(null) }}
          onSaved={handleSaved}
        />
      )}

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title={t('Delete task?')}
        message={deleting ? `"${deleting.title}" will be deleted permanently.` : ''}
        confirmLabel={t('Delete task')}
        loading={deleteLoading}
      />
    </div>
  )
}

function AssigneeAvatar({ name, avatar }: { name: string | null; avatar: string | null }) {
  const initials = (name ?? 'Unassigned')
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join('')
    .toUpperCase()
  return avatar ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={avatar} alt={name ?? ''} className="h-5 w-5 rounded-full object-cover" />
  ) : (
    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--color-primary)] text-[9px] font-bold text-white">
      {initials || <User className="h-3 w-3" />}
    </span>
  )
}

function TaskRow({
  task,
  editable,
  canDelete,
  onStatusChange,
  onEdit,
  onDelete,
}: {
  task: TaskWithAssignee
  editable: boolean
  canDelete: boolean
  onStatusChange: (status: TaskStatus) => void
  onEdit: () => void
  onDelete: () => void
}) {
  const { t } = useI18n()
  const meta = STATUS_META[task.status]
  return (
    <div className="grid grid-cols-1 gap-3 border-b border-[var(--color-border)] px-5 py-3.5 last:border-b-0 md:grid-cols-[minmax(0,1fr)_140px_160px_120px_96px] md:items-center">
      <div className="min-w-0">
        <p className={`truncate text-sm font-medium ${task.status === 'done' ? 'text-[var(--color-text-muted)] line-through' : 'text-[var(--color-text-primary)]'}`}>
          {task.title}
        </p>
        {task.description && (
          <p className="mt-0.5 truncate text-xs text-[var(--color-text-muted)]">{task.description}</p>
        )}
      </div>
      <div>
        {editable ? (
          <StatusSelect value={task.status} onChange={onStatusChange} />
        ) : (
          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${meta.badge}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
            {t(meta.label)}
          </span>
        )}
      </div>
      <div className="flex items-center gap-2 text-xs text-[var(--color-text-secondary)]">
        {task.assignee_id ? (
          <>
            <AssigneeAvatar name={task.assignee_name} avatar={task.assignee_avatar} />
            {task.assignee_name}
          </>
        ) : (
          <span className="text-[var(--color-text-muted)]">{t('Unassigned')}</span>
        )}
      </div>
      <div>
        {task.due_date ? (
          <span
            className={`flex items-center gap-1.5 text-xs ${
              task.status === 'done' || !isOverdue(task.due_date)
                ? 'text-[var(--color-text-secondary)]'
                : 'font-medium text-[var(--color-danger)]'
            }`}
          >
            {task.status === 'done' ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Calendar className="h-3.5 w-3.5" />}
            {formatDueDate(task.due_date)}
          </span>
        ) : (
          <span className="text-xs text-[var(--color-text-muted)]">—</span>
        )}
      </div>
      <div className="flex items-center justify-start gap-1 md:justify-end">
        {editable && (
          <button onClick={onEdit} className="cursor-pointer rounded-[var(--radius-sm)] p-1.5 text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)]" aria-label={t('Edit task')}>
            <Pencil className="h-4 w-4" />
          </button>
        )}
        {canDelete && (
          <button onClick={onDelete} className="cursor-pointer rounded-[var(--radius-sm)] p-1.5 text-[var(--color-text-muted)] hover:bg-[var(--color-danger)]/10 hover:text-[var(--color-danger)]" aria-label={t('Delete task')}>
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  )
}

function TaskCard({
  task,
  editable,
  dragging,
  onDragStart,
  onDragEnd,
  onStatusChange,
  onEdit,
}: {
  task: TaskWithAssignee
  editable: boolean
  dragging: boolean
  onDragStart: (e: DragEvent<HTMLDivElement>) => void
  onDragEnd: () => void
  onStatusChange: (status: TaskStatus) => void
  onEdit: () => void
}) {
  const { t } = useI18n()
  return (
    <div
      draggable={editable}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      className={`rounded-[var(--radius-md)] border bg-[var(--color-surface)] p-3 shadow-sm transition-opacity ${
        dragging ? 'border-[var(--color-primary)] opacity-50' : 'border-[var(--color-border)]'
      } ${editable ? 'cursor-grab active:cursor-grabbing' : ''}`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className={`min-w-0 text-sm font-medium ${task.status === 'done' ? 'text-[var(--color-text-muted)] line-through' : 'text-[var(--color-text-primary)]'}`}>
          {task.title}
        </p>
        {editable && (
          <button onClick={onEdit} className="cursor-pointer rounded-[var(--radius-sm)] p-1 text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)]" aria-label={t('Edit task')}>
            <Pencil className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      {task.description && (
        <p className="mt-1 line-clamp-2 text-xs text-[var(--color-text-muted)]">{task.description}</p>
      )}
      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs text-[var(--color-text-secondary)]">
          {task.assignee_id ? (
            <>
              <AssigneeAvatar name={task.assignee_name} avatar={task.assignee_avatar} />
              <span className="max-w-24 truncate">{task.assignee_name}</span>
            </>
          ) : (
            <span className="text-[var(--color-text-muted)]">{t('Unassigned')}</span>
          )}
        </div>
        {task.due_date && (
          <span
            className={`flex items-center gap-1 text-[11px] ${
              task.status === 'done' || !isOverdue(task.due_date)
                ? 'text-[var(--color-text-muted)]'
                : 'font-medium text-[var(--color-danger)]'
            }`}
          >
            <Calendar className="h-3 w-3" />
            {formatDueDate(task.due_date)}
          </span>
        )}
      </div>
      <div className="mt-3 border-t border-[var(--color-border)] pt-2">
        {editable ? (
          <StatusSelect value={task.status} onChange={onStatusChange} />
        ) : (
          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${STATUS_META[task.status].badge}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${STATUS_META[task.status].dot}`} />
            {t(STATUS_META[task.status].label)}
          </span>
        )}
      </div>
    </div>
  )
}

function StatusSelect({ value, onChange }: { value: TaskStatus; onChange: (status: TaskStatus) => void }) {
  const { t } = useI18n()
  return (
    <div className="relative inline-flex">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as TaskStatus)}
        className="cursor-pointer appearance-none rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] py-1.5 pl-3 pr-8 text-xs font-medium text-[var(--color-text-secondary)] focus:outline-none"
        aria-label={t('Task status')}
      >
        {STATUS_ORDER.map((s) => (
          <option key={s} value={s}>
            {t(STATUS_META[s].label)}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--color-text-muted)]" />
    </div>
  )
}

function TaskEditorModal({
  workspaceId,
  currentRole,
  task,
  members,
  onClose,
  onSaved,
}: {
  workspaceId: string
  currentRole: WorkspaceRole | null
  task: TaskWithAssignee | null
  members: MemberWithProfile[]
  onClose: () => void
  onSaved: (task: TaskRow, mode: 'created' | 'updated') => void
}) {
  const { t } = useI18n()
  const [title, setTitle] = useState(task?.title ?? '')
  const [description, setDescription] = useState(task?.description ?? '')
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? 'todo')
  const [dueDate, setDueDate] = useState(dateInputValue(task?.due_date ?? null))
  const [assigneeId, setAssigneeId] = useState<string>(task?.assignee_id ?? '')
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()

  const isNew = !task
  const canReassign = hasPermission(currentRole, 'tasks:update:any')

  const memberOptions = useMemo(
    () => members.filter((m) => m.user_id).sort((a, b) => (a.display_name ?? '').localeCompare(b.display_name ?? '')),
    [members],
  )

  const handleSave = async () => {
    if (!title.trim()) {
      toast('error', t('Title is required'))
      return
    }
    setLoading(true)
    try {
      if (isNew) {
        const created = await createTask(workspaceId, {
          title,
          description,
          status,
          due_date: dateInputToIso(dueDate),
          assignee_id: assigneeId || null,
        })
        toast('success', t('Task created'))
        onSaved(created, 'created')
      } else {
        const updated = await updateTask(task.id, {
          title,
          description,
          status,
          due_date: dateInputToIso(dueDate),
          assignee_id: canReassign ? assigneeId || null : undefined,
        })
        toast('success', t('Task updated'))
        onSaved(updated, 'updated')
      }
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('Failed to save task'))
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black" onClick={onClose}>
      <div
        className="mx-4 w-full max-w-md rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">
            {isNew ? t('New task') : t('Edit task')}
          </h2>
          <button onClick={onClose} className="cursor-pointer text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-secondary)]">{t('Title')}</label>
            <Input placeholder={t('Task title')} value={title} onChange={(e) => setTitle(e.target.value)} autoFocus />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-secondary)]">{t('Description')}</label>
            <textarea
              placeholder={t('Add details…')}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full resize-none rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-3 py-2 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-secondary)]">{t('Status')}</label>
              <div className="relative">
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as TaskStatus)}
                  className="w-full cursor-pointer appearance-none rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none"
                >
                  {STATUS_ORDER.map((s) => (
                    <option key={s} value={s}>{t(STATUS_META[s].label)}</option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]" />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-secondary)]">{t('Due date')}</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)]"
              />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-secondary)]">{t('Assignee')}</label>
            <div className="relative">
              <select
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                disabled={!isNew && !canReassign}
                className="w-full cursor-pointer appearance-none rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
              >
                <option value="">{t('Unassigned')}</option>
                {memberOptions.map((m) => (
                  <option key={m.id} value={m.user_id!}>
                     {m.display_name || m.email || t('Member')}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]" />
            </div>
            {!isNew && !canReassign && (
              <p className="mt-1 text-[10px] text-[var(--color-text-muted)]">{t('Only managers can reassign tasks.')}</p>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={onClose}>{t('Cancel')}</Button>
            <Button onClick={handleSave} loading={loading}>
              {isNew ? <Plus className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
               {isNew ? t('Create task') : t('Save changes')}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
