'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  CalendarPlus, Check, CheckCircle2, ChevronDown, FileText, ListChecks, Search, User, X,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import { createTask, type TaskStatus } from '@/lib/actions/tasks'
import { getWorkspaceMembers, type MemberWithProfile } from '@/lib/actions/members'
import { isPastDate } from '@/lib/calendar/validation'
import { useI18n } from '@/components/I18nProvider'
import { fmtDate } from '@/lib/format-localized'


interface QuickCreatePopoverProps {
  date: Date
  workspaceId: string
  onClose: () => void
  onAddContent: (date: Date) => void
  onCreated: () => void
}

const STATUS_ORDER: TaskStatus[] = ['todo', 'in_progress', 'done']
const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'To do',
  in_progress: 'In progress',
  done: 'Done',
}

function toDateInput(d: Date) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function dateInputToIso(value: string): string | null {
  if (!value) return null
  return new Date(`${value}T09:00:00`).toISOString()
}

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
}

function MemberAvatar({
  name,
  avatar,
  size = 'h-5 w-5 text-[10px]',
}: {
  name: string
  avatar: string | null
  size?: string
}) {
  if (avatar) {
    // eslint-disable-next-line @next/next/no-img-element -- size arrives as a runtime utility class, so intrinsic dimensions are unknown; tiny decorative avatar.
    return <img src={avatar} alt="" loading="lazy" className={`${size} shrink-0 rounded-full object-cover`} />
  }
  return (
    <span
      className={`${size} flex shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)]/15 font-semibold text-[var(--color-primary)]`}
    >
      {initialsOf(name || '?')}
    </span>
  )
}

function MemberSelect({
  members,
  value,
  onChange,
}: {
  members: MemberWithProfile[]
  value: string
  onChange: (id: string) => void
}) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const selected = members.find((m) => m.user_id === value) || null

  const filtered = useMemo(() => {
    const list = members.filter((m) => m.user_id && (m.display_name || m.email))
    const q = query.trim().toLowerCase()
    if (!q) return list
    return list.filter((m) => `${m.display_name || ''} ${m.email || ''}`.toLowerCase().includes(q))
  }, [members, query])

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`flex h-11 w-full items-center gap-2 rounded-[14px] border px-3 text-left text-sm transition-colors cursor-pointer ${
          open
            ? 'border-[var(--color-primary)] ring-2 ring-[var(--color-primary)]/25'
            : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-border)]/80'
        }`}
      >
        {selected ? (
          <>
            <MemberAvatar name={selected.display_name || selected.email || ''} avatar={selected.avatar_url} />
            <span className="min-w-0 flex-1 truncate text-[var(--color-text-primary)]">
              {selected.display_name || selected.email || t('Member')}
            </span>
          </>
        ) : (
          <>
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)]">
              <User className="h-3 w-3" />
            </span>
            <span className="flex-1 text-[var(--color-text-muted)]">{t('Unassigned')}</span>
          </>
        )}
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[var(--color-text-muted)] transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={t('Assignee')}
          className="absolute left-0 right-0 top-full z-30 mt-1.5 overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-xl)] animate-in fade-in-0 zoom-in-95 duration-150"
        >
          <div className="border-b border-[var(--color-border)] p-2">
            <div className="flex items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] px-2.5">
              <Search className="h-3.5 w-3.5 shrink-0 text-[var(--color-text-muted)]" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('Search members…')}
                className="h-8 w-full bg-transparent text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none"
              />
            </div>
          </div>
          <ul className="max-h-56 overflow-y-auto p-1.5">
            <li>
              <button
                type="button"
                role="option"
                aria-selected={value === ''}
                onClick={() => {
                  onChange('')
                  setOpen(false)
                }}
                className="flex w-full items-center gap-2 rounded-[var(--radius-sm)] px-2 py-1.5 text-left text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-colors cursor-pointer"
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)]">
                  <User className="h-3 w-3" />
                </span>
                <span className="flex-1">{t('Unassigned')}</span>
                {value === '' && <Check className="h-4 w-4 text-[var(--color-primary)]" />}
              </button>
            </li>
            {filtered.map((m) => {
              const id = m.user_id!
              const name = m.display_name || m.email || t('Member')
              return (
                <li key={m.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={value === id}
                    onClick={() => {
                      onChange(id)
                      setOpen(false)
                    }}
                    className="flex w-full items-center gap-2 rounded-[var(--radius-sm)] px-2 py-1.5 text-left text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-colors cursor-pointer"
                  >
                    <MemberAvatar name={name} avatar={m.avatar_url} />
                    <span className="min-w-0 flex-1 truncate">{name}</span>
                    {value === id && <Check className="h-4 w-4 shrink-0 text-[var(--color-primary)]" />}
                  </button>
                </li>
              )
            })}
            {filtered.length === 0 && (
              <li className="px-2 py-3 text-center text-xs text-[var(--color-text-muted)]">
                {t('No members found')}
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  )
}

export function QuickCreatePopover({
  date,
  workspaceId,
  onClose,
  onAddContent,
  onCreated,
}: QuickCreatePopoverProps) {
  const { t } = useI18n()
  const { toast } = useToast()
  const [mode, setMode] = useState<'choose' | 'task'>('choose')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [status, setStatus] = useState<TaskStatus>('todo')
  const [assigneeId, setAssigneeId] = useState('')
  const [dueDate, setDueDate] = useState(toDateInput(date))
  const [members, setMembers] = useState<MemberWithProfile[]>([])
  const [membersError, setMembersError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

   
  useEffect(() => {
    // Sync form state from the date prop when it changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDueDate(toDateInput(date))
  }, [date])

  const dayLabel = fmtDate(date, { weekday: 'long', month: 'long', day: 'numeric' })

  const openTaskMode = async () => {
    setMode('task')
    if (members.length > 0 || membersError) return
    try {
      setMembers(await getWorkspaceMembers(workspaceId))
    } catch (err) {
      setMembersError(err instanceof Error ? err.message : t('Failed to load members'))
    }
  }

  const handleCreateTask = async () => {
    if (!title.trim()) {
      toast('error', t('Task title is required'))
      return
    }
    setSaving(true)
    try {
      const dueIso = dateInputToIso(dueDate)
      if (dueIso && isPastDate(dueIso)) throw new Error(t('Cannot create a task with a past due date'))
      await createTask(workspaceId, {
        title,
        description,
        status,
        due_date: dueIso,
        assignee_id: assigneeId || null,
      })
      toast('success', t('Task created'))
      onCreated()
      onClose()
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('Failed to create task'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-[12vh]" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('Quick create')}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-xl)] animate-in fade-in-0 zoom-in-95 duration-150"
      >
        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-[var(--color-border)]">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-[var(--radius-md)] bg-[var(--color-primary)]/10">
              <CalendarPlus className="h-4 w-4 text-[var(--color-primary)]" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[var(--color-text-primary)]">
                {mode === 'choose' ? t('Quick create') : t('New task')}
              </p>
              <p className="text-[11px] text-[var(--color-text-muted)]">{dayLabel}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label={t('Close')}
            className="p-1.5 rounded-[var(--radius-sm)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {mode === 'choose' ? (
          <div className="p-4 space-y-2">
            <button
              type="button"
              onClick={() => onAddContent(date)}
              className="flex w-full items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] p-3.5 text-left hover:border-[var(--color-primary)]/40 hover:bg-[var(--color-primary)]/5 transition-all cursor-pointer"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)]/10">
                <FileText className="h-4.5 w-4.5 text-[var(--color-primary)]" />
              </span>
              <span>
                <span className="block text-sm font-medium text-[var(--color-text-primary)]">{t('Add Content')}</span>
                <span className="block text-xs text-[var(--color-text-muted)]">
                  {t('Planned date prefilled for')} {dayLabel}
                </span>
              </span>
            </button>
            <button
              type="button"
              onClick={openTaskMode}
              className="flex w-full items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] p-3.5 text-left hover:border-[var(--color-primary)]/40 hover:bg-[var(--color-primary)]/5 transition-all cursor-pointer"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-info)]/10">
                <ListChecks className="h-4.5 w-4.5 text-[var(--color-info)]" />
              </span>
              <span>
                <span className="block text-sm font-medium text-[var(--color-text-primary)]">{t('Add Task')}</span>
                <span className="block text-xs text-[var(--color-text-muted)]">
                  {t('Due date prefilled for')} {dayLabel}
                </span>
              </span>
            </button>
          </div>
        ) : (
          <div className="p-4 space-y-3.5">
            <Input
              label={t('Title')}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('What needs to be done?')}
              autoFocus
            />
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-secondary)]">
                {t('Description')}
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t('Add details…')}
                rows={3}
                className="w-full resize-none rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2.5 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] transition-all duration-150 ease-out focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-secondary)]">
                {t('Assignee')}
              </label>
              <MemberSelect members={members} value={assigneeId} onChange={setAssigneeId} />
              {membersError && (
                <p className="mt-1 text-[10px] text-[var(--color-danger)]">{t('Could not load members:')} {membersError}</p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-secondary)]">
                  {t('Status')}
                </label>
                <div className="relative">
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as TaskStatus)}
                    className="h-11 w-full cursor-pointer appearance-none rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 pr-8 text-sm text-[var(--color-text-primary)] transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent"
                  >
                     {STATUS_ORDER.map((s) => (
                      <option key={s} value={s}>{t(STATUS_LABELS[s])}</option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]" />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-secondary)]">
                  {t('Due date')}
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="h-11 w-full rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm text-[var(--color-text-primary)] transition-all duration-150 ease-out focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <Button variant="ghost" onClick={() => setMode('choose')} disabled={saving}>
                {t('Back')}
              </Button>
              <Button variant="primary" onClick={handleCreateTask} loading={saving}>
                <CheckCircle2 className="h-4 w-4" />
                {t('Create task')}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
