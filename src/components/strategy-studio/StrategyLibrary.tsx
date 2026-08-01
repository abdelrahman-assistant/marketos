'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Search, Plus, Target, MoreHorizontal, CalendarDays, ArrowUpDown,
  ArrowUp, ArrowDown, FileText, CheckCircle, X,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import {
  listStrategies, createStrategy, publishStrategy, archiveStrategy, restoreStrategy,
} from '@/lib/actions/strategy'
import type { Strategy } from '@/types'

const statusPill: Record<string, string> = {
  draft: 'bg-[var(--color-warning)]/10 text-[var(--color-warning)]',
  published: 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]',
  archived: 'bg-[var(--color-text-muted)]/10 text-[var(--color-text-muted)]',
}

const EMOJIS = ['🎯', '🚀', '💡', '🔥', '⭐', '🧠', '🎨', '📈', '💼', '🛍️', '📣', '🧲', '🌱', '🤝', '💎', '🏆', '📝', '🧭', '🌍', '❤️', '✨', '🎤', '🛠️', '📚']

type FilterStatus = 'all' | 'draft' | 'published' | 'archived'
type SortKey = 'updated' | 'name' | 'created'

function extractPreview(content: Record<string, unknown> | null): string {
  if (!content) return ''
  let out = ''
  const walk = (nodes: unknown): boolean => {
    if (out.length >= 140) return false
    if (Array.isArray(nodes)) {
      for (const node of nodes) {
        if (!walk(node)) return false
      }
      return true
    }
    if (nodes && typeof nodes === 'object') {
      const n = nodes as { type?: string; text?: string; content?: unknown[] }
      if (n.type === 'taskList' || n.type === 'bulletList' || n.type === 'orderedList') return true
      if (typeof n.text === 'string' && n.text.trim()) {
        out += (out ? ' ' : '') + n.text.trim()
        return true
      }
      return walk(n.content)
    }
    return true
  }
  walk((content as { content?: unknown[] }).content)
  return out.length > 140 ? out.slice(0, 137) + '…' : out
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days}d ago`
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

interface StrategyLibraryProps {
  workspaceId: string
  initialStrategies: Strategy[]
  initialError?: string | null
}

export function StrategyLibrary({ workspaceId, initialStrategies, initialError = null }: StrategyLibraryProps) {
  const router = useRouter()
  const { toast } = useToast()
  const [strategies, setStrategies] = useState<Strategy[]>(initialStrategies)
  const [error, setError] = useState<string | null>(initialError)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<FilterStatus>('all')
  const [sort, setSort] = useState<SortKey>('updated')
  const [filterOpen, setFilterOpen] = useState(false)
  const [sortOpen, setSortOpen] = useState(false)
  const [menuFor, setMenuFor] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const [newName, setNewName] = useState('')
  const [newEmoji, setNewEmoji] = useState('🎯')

  useEffect(() => {
    if (!menuFor) return
    const handler = () => setMenuFor(null)
    document.addEventListener('click', handler)
    return () => document.removeEventListener('click', handler)
  }, [menuFor])

  const filtered = useMemo(() => {
    let list = strategies
    if (filter !== 'all') list = list.filter((s) => s.status === filter)
    if (search.trim()) {
      const q = search.trim().toLowerCase()
      list = list.filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          extractPreview(s.content).toLowerCase().includes(q) ||
          s.brand_name.toLowerCase().includes(q),
      )
    }
    const sorted = [...list]
    if (sort === 'name') sorted.sort((a, b) => a.title.localeCompare(b.title))
    else if (sort === 'created') sorted.sort((a, b) => b.created_at.localeCompare(a.created_at))
    else sorted.sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    return sorted
  }, [strategies, filter, search, sort])

  const handleCreate = useCallback(async () => {
    setCreating(true)
    try {
      const strategy = await createStrategy(workspaceId, {
        title: newName.trim() || 'Untitled strategy',
        emoji: newEmoji,
      })
      toast('success', 'Strategy created')
      router.push(`/strategy/${strategy.id}`)
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to create strategy')
      setCreating(false)
    }
  }, [workspaceId, newName, newEmoji, router, toast])

  const applyStatus = useCallback((id: string, status: Strategy['status']) => {
    setStrategies((prev) =>
      prev.map((s) =>
        s.id === id
          ? { ...s, status, updated_at: new Date().toISOString(), archived_at: status === 'archived' ? new Date().toISOString() : null }
          : s,
      ),
    )
  }, [])

  const handlePublish = useCallback(
    async (id: string) => {
      try {
        await publishStrategy(id)
        applyStatus(id, 'published')
        toast('success', 'Strategy published')
      } catch (err) {
        toast('error', err instanceof Error ? err.message : 'Failed to publish strategy')
      }
    },
    [applyStatus, toast],
  )

  const handleArchive = useCallback(
    async (id: string) => {
      try {
        await archiveStrategy(id)
        applyStatus(id, 'archived')
        toast('success', 'Strategy archived')
      } catch (err) {
        toast('error', err instanceof Error ? err.message : 'Failed to archive strategy')
      }
    },
    [applyStatus, toast],
  )

  const handleRestore = useCallback(
    async (id: string) => {
      try {
        await restoreStrategy(id)
        applyStatus(id, 'draft')
        toast('success', 'Strategy restored')
      } catch (err) {
        toast('error', err instanceof Error ? err.message : 'Failed to restore strategy')
      }
    },
    [applyStatus, toast],
  )

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <p className="text-sm text-[var(--color-danger)] mb-4">{error}</p>
        <Button
          variant="secondary"
          onClick={() => {
            listStrategies(workspaceId).then((data) => {
              setStrategies(data)
              setError(null)
            }).catch((err) => setError(err instanceof Error ? err.message : 'Failed to load strategies'))
          }}
        >
          Retry
        </Button>
      </div>
    )
  }

  const showEmpty = strategies.length === 0

  return (
    <div className="pb-24">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-[var(--color-text-primary)]">Strategies</h1>
        <Button variant="primary" className="h-10" onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" />
          New Strategy
        </Button>
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search strategies…"
            className="h-10 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] pl-9 pr-3 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] transition-shadow"
          />
        </div>

        <FilterDropdown
          open={filterOpen}
          onOpenChange={setFilterOpen}
          value={filter}
          options={[
            { value: 'all', label: 'All statuses' },
            { value: 'draft', label: 'Draft' },
            { value: 'published', label: 'Published' },
            { value: 'archived', label: 'Archived' },
          ]}
          onSelect={(v) => setFilter(v as FilterStatus)}
        />

        <FilterDropdown
          open={sortOpen}
          onOpenChange={setSortOpen}
          value={sort}
          options={[
            { value: 'updated', label: 'Last edited', icon: ArrowUpDown },
            { value: 'name', label: 'Name', icon: ArrowDown },
            { value: 'created', label: 'Created', icon: ArrowUp },
          ]}
          onSelect={(v) => setSort(v as SortKey)}
        />
      </div>

      {showEmpty ? (
        <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
          <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-[var(--radius-xl)] bg-gradient-to-br from-[var(--color-primary)]/10 to-[var(--color-primary)]/25">
            <Target className="h-10 w-10 text-[var(--color-primary)]" />
          </div>
          <h3 className="text-xl font-semibold text-[var(--color-text-primary)] mb-2">
            No strategies yet
          </h3>
          <p className="text-sm text-[var(--color-text-muted)] max-w-sm mb-6">
            Plan your brand before creating content.
          </p>
          <Button variant="primary" className="h-11 px-6" onClick={() => setCreateOpen(true)}>
            <Plus className="h-5 w-5" />
            Create Strategy
          </Button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
          <Search className="mb-4 h-8 w-8 text-[var(--color-text-muted)]" />
          <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-2">
            No strategies found
          </h3>
          <p className="text-sm text-[var(--color-text-muted)]">
            Try a different search or filter.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((s) => (
            <div
              key={s.id}
              onClick={() => router.push(`/strategy/${s.id}`)}
              className="group relative flex cursor-pointer flex-col rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-sm)] transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[var(--shadow-md)] hover:border-[var(--color-primary)]/40"
            >
              <div className="mb-4 flex items-start justify-between gap-2">
                <div className="flex h-12 w-12 items-center justify-center rounded-[var(--radius-md)] bg-gradient-to-br from-[var(--color-surface-secondary)] to-[var(--color-primary)]/10 text-2xl">
                  {s.emoji}
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    setMenuFor(menuFor === s.id ? null : s.id)
                  }}
                  className="relative z-10 cursor-pointer rounded-[var(--radius-sm)] p-1.5 text-[var(--color-text-muted)] opacity-0 transition-opacity hover:bg-[var(--color-surface-secondary)] group-hover:opacity-100"
                  aria-label="Strategy menu"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </button>
              </div>

              <h3 className="mb-1 truncate text-[15px] font-semibold text-[var(--color-text-primary)]">
                {s.title || 'Untitled strategy'}
              </h3>

              <div className="mb-2.5 flex items-center gap-2">
                <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${statusPill[s.status] || statusPill.draft}`}>
                  {s.status}
                </span>
                {s.brand_name && (
                  <span className="truncate text-xs text-[var(--color-text-muted)]">{s.brand_name}</span>
                )}
              </div>

              <p className="mb-4 line-clamp-2 min-h-[2.5rem] text-[13px] leading-relaxed text-[var(--color-text-secondary)]">
                {extractPreview(s.content) || 'No content yet — open the studio to start writing.'}
              </p>

              <div className="mt-auto flex items-center gap-1.5 border-t border-[var(--color-border)] pt-3 text-xs text-[var(--color-text-muted)]">
                <CalendarDays className="h-3.5 w-3.5" />
                Edited {timeAgo(s.updated_at)}
              </div>

              {menuFor === s.id && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute right-12 top-16 z-20 w-44 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-1.5 shadow-[var(--shadow-lg)]"
                >
                  {s.status !== 'published' && (
                    <MenuAction
                      label={s.status === 'archived' ? 'Restore' : 'Publish'}
                      icon={CheckCircle}
                      onClick={() => (s.status === 'archived' ? handleRestore(s.id) : handlePublish(s.id))}
                    />
                  )}
                  {s.status !== 'archived' && (
                    <MenuAction
                      label="Archive"
                      icon={FileText}
                      danger
                      onClick={() => handleArchive(s.id)}
                    />
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {strategies.length > 0 && (
        <div className="fixed bottom-6 right-6 z-30">
          <Button variant="primary" className="h-12 rounded-full px-6 shadow-lg" onClick={() => setCreateOpen(true)}>
            <Plus className="h-5 w-5" />
            New Strategy
          </Button>
        </div>
      )}

      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setCreateOpen(false)}>
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" aria-hidden />
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-[var(--radius-lg)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-xl)]"
          >
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[var(--color-text-primary)]">
                New Strategy
              </h3>
              <button
                onClick={() => setCreateOpen(false)}
                className="cursor-pointer p-2 rounded-[var(--radius-sm)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] transition-colors"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <label className="mb-1.5 block text-sm font-medium text-[var(--color-text-secondary)]">
              Strategy name
            </label>
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreate()
              }}
              placeholder="e.g. Q3 Growth Strategy"
              autoFocus
              className="mb-4 h-12 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] transition-shadow"
            />

            <label className="mb-1.5 block text-sm font-medium text-[var(--color-text-secondary)]">
              Icon
            </label>
            <div className="mb-5 grid grid-cols-8 gap-1">
              {EMOJIS.map((e) => (
                <button
                  key={e}
                  onClick={() => setNewEmoji(e)}
                  className={`cursor-pointer rounded-[var(--radius-sm)] p-1.5 text-xl transition-colors hover:bg-[var(--color-surface-secondary)] ${e === newEmoji ? 'bg-[var(--color-primary)]/10 ring-2 ring-[var(--color-primary)]' : ''}`}
                >
                  {e}
                </button>
              ))}
            </div>

            <Button variant="primary" className="w-full h-11" loading={creating} onClick={handleCreate}>
              <Plus className="h-4 w-4" />
              Create Strategy
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

function FilterDropdown({
  open,
  onOpenChange,
  value,
  options,
  onSelect,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  value: string
  options: { value: string; label: string; icon?: React.ComponentType<{ className?: string }> }[]
  onSelect: (v: string) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const selected = options.find((o) => o.value === value)

  useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onOpenChange(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open, onOpenChange])

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => onOpenChange(!open)}
        className="flex h-10 cursor-pointer items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 text-sm font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-surface-hover)] transition-colors"
      >
        <ArrowUpDown className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
        {selected?.label}
      </button>
      {open && (
        <div className="absolute left-0 top-11 z-40 w-44 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-1.5 shadow-[var(--shadow-lg)]">
          {options.map((o) => {
            const Icon = o.icon
            return (
              <button
                key={o.value}
                onClick={() => {
                  onSelect(o.value)
                  onOpenChange(false)
                }}
                className={`flex w-full cursor-pointer items-center gap-2 rounded-[var(--radius-sm)] px-2.5 py-2 text-left text-sm transition-colors ${
                  o.value === value
                    ? 'bg-[var(--color-primary)]/10 text-[var(--color-primary)] font-medium'
                    : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]'
                }`}
              >
                {Icon && <Icon className="h-3.5 w-3.5" />}
                {o.label}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

function MenuAction({
  label,
  icon: Icon,
  onClick,
  danger,
}: {
  label: string
  icon: React.ComponentType<{ className?: string }>
  onClick: () => void
  danger?: boolean
}) {
  return (
    <button
      onClick={onClick}
      className={`flex w-full cursor-pointer items-center gap-2 rounded-[var(--radius-sm)] px-2.5 py-2 text-left text-sm transition-colors ${
        danger
          ? 'text-[var(--color-danger)] hover:bg-[var(--color-danger)]/10'
          : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]'
      }`}
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
    </button>
  )
}
