'use client'

import { type DragEvent, useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ClipboardList, FilePlus2, Lightbulb, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Drawer } from '@/components/ui/Drawer'
import { Input } from '@/components/ui/Input'
import { Skeleton } from '@/components/ui/Skeleton'
import { useToast } from '@/components/ui/Toast'
import { useI18n } from '@/components/I18nProvider'
import { PlatformTile, PLATFORM_BRANDS } from '@/components/platform-icons'
import { createIdea, deleteIdea, ideaToPost, listIdeas, updateIdea, type IdeaRow, type IdeaStatus } from '@/lib/actions/ideas'
import { listTasks, updateTask, type TaskStatus, type TaskWithAssignee } from '@/lib/actions/tasks'
import { wsContentPath, wsPath } from '@/lib/workspace-paths'
import type { Content } from '@/types'

const COLUMNS: { key: IdeaStatus; label: string }[] = [
  { key: 'unassigned', label: 'Unassigned' },
  { key: 'todo', label: 'To do' },
  { key: 'in_progress', label: 'In progress' },
  { key: 'done', label: 'Done' },
]

const PLATFORMS: Content['platform'][] = ['bluesky', 'mastodon', 'linkedin', 'telegram', 'discord']

type Card =
  | { kind: 'idea'; id: string; title: string; notes: string; status: IdeaStatus; platform: string | null; due: string | null; contentId: string | null }
  | { kind: 'task'; id: string; title: string; notes: string; status: IdeaStatus; platform: null; due: string | null; contentId: null }

interface Props {
  workspaceId: string
  initialIdeas?: IdeaRow[]
  initialTasks?: TaskWithAssignee[]
}

export function IdeasBoard({ workspaceId, initialIdeas, initialTasks }: Props) {
  const { t } = useI18n()
  const { toast } = useToast()
  const router = useRouter()
  const [ideas, setIdeas] = useState<IdeaRow[] | null>(initialIdeas ?? null)
  const [tasks, setTasks] = useState<TaskWithAssignee[]>(initialTasks ?? [])
  const [title, setTitle] = useState('')
  const [adding, setAdding] = useState(false)
  const [picked, setPicked] = useState<IdeaStatus | null>(null)
  const [dragId, setDragId] = useState<string | null>(null)
  const [editing, setEditing] = useState<IdeaRow | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editNotes, setEditNotes] = useState('')
  const [editPlatform, setEditPlatform] = useState('')
  const [editDue, setEditDue] = useState('')
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState<IdeaRow | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  const load = useCallback(async () => {
    const [a, b] = await Promise.all([listIdeas(workspaceId), listTasks(workspaceId)])
    if (a.ok) setIdeas(a.data)
    else {
      setIdeas((prev) => prev ?? [])
      toast('error', a.error)
    }
    if (b.ok) setTasks(b.data)
  }, [workspaceId, toast])

  useEffect(() => {
    if (!initialIdeas) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- initial client fetch when SSR data is unavailable
      void load()
    }
  }, [initialIdeas, load])

  const cards = useMemo<Card[]>(() => {
    const ic: Card[] = (ideas ?? []).map((i) => ({
      kind: 'idea', id: i.id, title: i.title, notes: i.notes, status: i.status, platform: i.platform, due: i.due_date, contentId: i.content_id,
    }))
    const tc: Card[] = tasks.map((k) => ({
      kind: 'task', id: k.id, title: k.title, notes: k.description, status: k.status as IdeaStatus, platform: null, due: k.due_date, contentId: null,
    }))
    return [...ic, ...tc]
  }, [ideas, tasks])

  // Mobile opens on the first column that has cards, until the user picks a tab.
  const active: IdeaStatus = picked ?? COLUMNS.find((c) => cards.some((k) => k.status === c.key))?.key ?? 'unassigned'
  const setActive = setPicked

  async function handleAdd() {
    const value = title.trim()
    if (!value || adding) return
    setAdding(true)
    const r = await createIdea(workspaceId, { title: value, status: active })
    setAdding(false)
    if (!r.ok) return toast('error', r.error)
    setIdeas((prev) => [r.data, ...(prev ?? [])])
    setTitle('')
  }

  async function move(card: Card, status: IdeaStatus) {
    if (card.status === status) return
    if (card.kind === 'task') {
      if (status === 'unassigned') return toast('error', t('Tasks cannot be unassigned'))
      const prev = tasks
      setTasks((list) => list.map((k) => (k.id === card.id ? { ...k, status: status as TaskStatus } : k)))
      const r = await updateTask(card.id, { status: status as TaskStatus })
      if (!r.ok) {
        setTasks(prev)
        toast('error', r.error)
      }
      return
    }
    const prev = ideas
    setIdeas((list) => (list ?? []).map((i) => (i.id === card.id ? { ...i, status } : i)))
    const r = await updateIdea(card.id, { status })
    if (!r.ok) {
      setIdeas(prev)
      toast('error', r.error)
    }
  }

  async function turnIntoPost(card: Card) {
    if (card.kind !== 'idea' || busy) return
    setBusy(card.id)
    const r = await ideaToPost(card.id)
    setBusy(null)
    if (!r.ok) return toast('error', r.error)
    router.push(wsContentPath(workspaceId, r.data.content_id))
  }

  function openEdit(card: Card) {
    if (card.kind === 'task') {
      router.push(wsPath(workspaceId, 'tasks'))
      return
    }
    const idea = (ideas ?? []).find((i) => i.id === card.id)
    if (!idea) return
    setEditing(idea)
    setEditTitle(idea.title)
    setEditNotes(idea.notes)
    setEditPlatform(idea.platform ?? '')
    setEditDue(idea.due_date ? idea.due_date.slice(0, 10) : '')
  }

  async function saveEdit() {
    if (!editing || !editTitle.trim()) return
    setSaving(true)
    const r = await updateIdea(editing.id, {
      title: editTitle, notes: editNotes, platform: editPlatform || null,
      due_date: editDue ? new Date(`${editDue}T10:00:00`).toISOString() : null,
    })
    setSaving(false)
    if (!r.ok) return toast('error', r.error)
    setIdeas((list) => (list ?? []).map((i) => (i.id === r.data.id ? r.data : i)))
    setEditing(null)
  }

  async function confirmDelete() {
    if (!deleting) return
    const r = await deleteIdea(deleting.id)
    if (!r.ok) return toast('error', r.error)
    setIdeas((list) => (list ?? []).filter((i) => i.id !== deleting.id))
    setDeleting(null)
  }

  function onDrop(e: DragEvent, status: IdeaStatus) {
    e.preventDefault()
    const card = cards.find((c) => `${c.kind}:${c.id}` === dragId)
    setDragId(null)
    if (card) void move(card, status)
  }

  const fmt = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

  return (
    <div className="w-full space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">{t('Create')}</h1>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">{t('Capture ideas, turn them into posts.')}</p>
        </div>
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); void handleAdd() }}
        className="flex flex-col gap-2 rounded-[16px] border border-[var(--color-border)] bg-[var(--color-surface)] p-3 sm:flex-row sm:items-center"
      >
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <Lightbulb className="h-4 w-4 shrink-0 text-[var(--color-text-muted)]" />
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={200}
            placeholder={t('Write a new idea...')}
            aria-label={t('New idea')}
            className="h-10 min-w-0 flex-1 bg-transparent text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none"
          />
        </div>
        <Button type="submit" size="sm" loading={adding} disabled={!title.trim()}>
          <Plus className="h-4 w-4" />
          {t('New idea')}
        </Button>
      </form>

      {/* Mobile column tabs */}
      <div className="flex gap-1 overflow-x-auto rounded-[14px] bg-[var(--color-surface-secondary)] p-1 md:hidden" role="tablist">
        {COLUMNS.map((c) => (
          <button
            key={c.key}
            role="tab"
            aria-selected={active === c.key}
            onClick={() => setActive(c.key)}
            className={`flex-1 cursor-pointer whitespace-nowrap rounded-[10px] px-3 py-2 text-xs font-semibold ${
              active === c.key ? 'bg-[var(--color-surface)] text-[var(--color-text-primary)] shadow-sm' : 'text-[var(--color-text-secondary)]'
            }`}
          >
            {t(c.label)} <span className="text-[var(--color-text-muted)]">{cards.filter((k) => k.status === c.key).length}</span>
          </button>
        ))}
      </div>

      {ideas === null ? (
        <div className="grid gap-4 md:grid-cols-4">
          {COLUMNS.map((c) => <Skeleton key={c.key} className="h-48 w-full" />)}
        </div>
      ) : (
        <div className="grid items-start gap-4 md:grid-cols-4">
          {COLUMNS.map((col) => {
            const items = cards.filter((k) => k.status === col.key)
            return (
              <section
                key={col.key}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => onDrop(e, col.key)}
                className={`min-h-[120px] rounded-[16px] bg-[var(--color-surface-secondary)]/60 p-2.5 ${active === col.key ? 'block' : 'hidden'} md:block`}
              >
                <h2 className="mb-2 flex items-center justify-between px-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-secondary)]">
                  <span>{t(col.label)}</span>
                  <span className="rounded-full bg-[var(--color-surface)] px-2 py-0.5 text-[11px] text-[var(--color-text-muted)]">{items.length}</span>
                </h2>
                <div className="space-y-2">
                  {items.length === 0 && (
                    <p className="px-2 py-6 text-center text-xs text-[var(--color-text-muted)]">{t('Nothing here yet')}</p>
                  )}
                  {items.map((card) => (
                    <article
                      key={`${card.kind}:${card.id}`}
                      draggable
                      onDragStart={() => setDragId(`${card.kind}:${card.id}`)}
                      onDragEnd={() => setDragId(null)}
                      className={`group rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] p-3 transition-shadow hover:shadow-md ${
                        dragId === `${card.kind}:${card.id}` ? 'opacity-50' : ''
                      }`}
                    >
                      <button type="button" onClick={() => openEdit(card)} className="block w-full cursor-pointer text-start">
                        <div className="flex items-start gap-2">
                          {card.kind === 'task' && <ClipboardList className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-info)]" />}
                          <p className="min-w-0 flex-1 break-words text-sm font-medium text-[var(--color-text-primary)]">{card.title}</p>
                        </div>
                        {card.notes && (
                          <p className="mt-1 line-clamp-2 break-words text-xs text-[var(--color-text-secondary)]">{card.notes}</p>
                        )}
                      </button>
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        {card.kind === 'task' && (
                          <span className="rounded-full bg-[var(--color-info)]/10 px-2 py-0.5 text-[10px] font-semibold text-[var(--color-info)]">{t('Task')}</span>
                        )}
                        {card.platform && card.platform in PLATFORM_BRANDS && (
                          <PlatformTile platform={card.platform as Content['platform']} className="h-5 w-5 rounded-[6px]" />
                        )}
                        {card.due && <span className="text-[11px] text-[var(--color-text-muted)]">{fmt(card.due)}</span>}
                        {card.kind === 'idea' && card.contentId && (
                          <span className="rounded-full bg-[var(--color-success)]/10 px-2 py-0.5 text-[10px] font-semibold text-[var(--color-success)]">{t('Post created')}</span>
                        )}
                      </div>
                      <div className="mt-2.5 flex items-center gap-2 border-t border-[var(--color-border)] pt-2.5">
                        <select
                          value={card.status}
                          onChange={(e) => void move(card, e.target.value as IdeaStatus)}
                          aria-label={t('Move to')}
                          className="h-8 min-w-0 flex-1 cursor-pointer rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface)] px-2 text-xs text-[var(--color-text-secondary)]"
                        >
                          {COLUMNS.filter((c) => card.kind === 'idea' || c.key !== 'unassigned').map((c) => (
                            <option key={c.key} value={c.key}>{t(c.label)}</option>
                          ))}
                        </select>
                        {card.kind === 'idea' && (
                          <>
                            <button
                              type="button"
                              onClick={() => void turnIntoPost(card)}
                              disabled={busy === card.id}
                              title={card.contentId ? t('Open post') : t('Turn into post')}
                              aria-label={card.contentId ? t('Open post') : t('Turn into post')}
                              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[10px] text-[var(--color-primary)] hover:bg-[var(--color-primary)]/10 disabled:opacity-50"
                            >
                              <FilePlus2 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleting((ideas ?? []).find((i) => i.id === card.id) ?? null)}
                              title={t('Delete')}
                              aria-label={t('Delete')}
                              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[10px] text-[var(--color-text-muted)] hover:bg-[var(--color-danger)]/10 hover:text-[var(--color-danger)]"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )
          })}
        </div>
      )}

      <Drawer open={editing !== null} onClose={() => setEditing(null)} title={t('Edit idea')}>
        <div className="space-y-4">
          <Input label={t('Title')} value={editTitle} onChange={(e) => setEditTitle(e.target.value)} maxLength={200} />
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-secondary)]">{t('Notes')}</label>
            <textarea
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
              rows={5}
              maxLength={4000}
              className="w-full rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-secondary)]">{t('Platform')}</label>
            <select
              value={editPlatform}
              onChange={(e) => setEditPlatform(e.target.value)}
              className="h-11 w-full cursor-pointer rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm text-[var(--color-text-primary)]"
            >
              <option value="">{t('Any')}</option>
              {PLATFORMS.map((p) => <option key={p} value={p}>{PLATFORM_BRANDS[p].label}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-secondary)]">{t('Planned date')}</label>
            <input
              type="date"
              value={editDue}
              onChange={(e) => setEditDue(e.target.value)}
              className="h-11 w-full rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm text-[var(--color-text-primary)]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setEditing(null)}>{t('Cancel')}</Button>
            <Button onClick={() => void saveEdit()} loading={saving} disabled={!editTitle.trim()}>{t('Save')}</Button>
          </div>
        </div>
      </Drawer>

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title={t('Delete idea?')}
        message={deleting ? `"${deleting.title}"` : ''}
        confirmLabel={t('Delete')}
      />
    </div>
  )
}
