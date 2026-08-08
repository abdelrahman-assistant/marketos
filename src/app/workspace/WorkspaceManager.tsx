'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  ArrowRight, ChevronDown, FileText, LayoutGrid, List, ListTodo, LogOut, MoreVertical,
  Pencil, Plus, Search, Settings, Trash2, Users, X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Skeleton } from '@/components/ui/Skeleton'
import { useToast } from '@/components/ui/Toast'
import { UpgradeModal } from '@/components/UpgradeModal'
import { useMounted } from '@/lib/hooks/useMounted'
import { useStoredState } from '@/lib/hooks/useStoredState'
import { signout } from '@/lib/actions/auth'
import {
  activateWorkspace, archiveWorkspace, createWorkspace, getWorkspaceManagementData, updateWorkspaceName,
  type WorkspaceManagementData, type WorkspaceStatus,
} from '@/lib/actions/workspace'

export interface WorkspaceUser {
  name: string
  email: string | null
  avatarUrl: string | null
}

type ViewMode = 'grid' | 'list'
type StatusFilter = 'all' | WorkspaceStatus
type SortMode = 'recent' | 'name'

const statusStyles: Record<WorkspaceStatus, string> = {
  active: 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]',
  paused: 'bg-[var(--color-warning)]/10 text-[var(--color-warning)]',
  archived: 'bg-[var(--color-border)]/40 text-[var(--color-text-muted)]',
}

interface MetricDef {
  label: string
  icon: LucideIcon
  color: string
}

const metrics: MetricDef[] = [
  { label: 'Members', icon: Users, color: 'text-[var(--color-primary)]' },
  { label: 'Open tasks', icon: ListTodo, color: 'text-[var(--color-info)]' },
  { label: 'Content', icon: FileText, color: 'text-[#A78BFA]' },
]

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days}d ago`
  const months = Math.floor(days / 30)
  if (months < 12) return `${months}mo ago`
  return `${Math.floor(months / 12)}y ago`
}

function formatLastUpdated(iso: string): string {
  const date = new Date(iso)
  const now = new Date()
  const time = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  if (date.toDateString() === now.toDateString()) return `Today, ${time}`
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (date.toDateString() === yesterday.toDateString()) return `Yesterday, ${time}`
  return `${date.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${time}`
}

function getGreeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

function StatusPill({ status }: { status: WorkspaceStatus }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${statusStyles[status]}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  )
}

function WorkspaceLogo({ workspace }: { workspace: WorkspaceManagementData }) {
  if (workspace.logo_url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={workspace.logo_url}
        alt=""
        className="h-11 w-11 shrink-0 rounded-[var(--radius-sm)] object-cover"
      />
    )
  }
  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-gradient-to-br from-[var(--color-primary)] to-[#0E7490] text-base font-bold text-white">
      {workspace.name.charAt(0).toUpperCase()}
    </div>
  )
}

function WorkspaceMenu({
  workspace,
  archiving,
  onEdit,
  onArchive,
}: {
  workspace: WorkspaceManagementData
  archiving: boolean
  onEdit: () => void
  onArchive: () => void
}) {
  const [open, setOpen] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const close = () => {
    setOpen(false)
    setConfirming(false)
  }

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)] cursor-pointer"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Actions for ${workspace.name}`}
      >
        <MoreVertical className="h-4 w-4" />
      </button>

      {open && (
        <div
          role="menu"
          aria-label={`Actions for ${workspace.name}`}
          className="absolute right-0 top-full z-30 mt-1 w-48 overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-lg)]"
        >
          {confirming ? (
            <>
              <button
                role="menuitem"
                onClick={() => {
                  onArchive()
                  close()
                }}
                disabled={archiving}
                className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left text-sm font-medium text-[var(--color-danger)] transition-colors hover:bg-[var(--color-danger)]/10 disabled:opacity-50 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
                {archiving ? 'Archiving…' : 'Confirm archive'}
              </button>
              <button
                role="menuitem"
                onClick={() => setConfirming(false)}
                className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left text-sm text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-hover)] cursor-pointer"
              >
                Cancel
              </button>
            </>
          ) : (
            <>
              <button
                role="menuitem"
                onClick={() => {
                  onEdit()
                  close()
                }}
                className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left text-sm text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)] cursor-pointer"
              >
                <Pencil className="h-4 w-4" />
                Edit
              </button>
              <button
                role="menuitem"
                onClick={() => setConfirming(true)}
                className="flex w-full items-center gap-2 border-t border-[var(--color-border)] px-3.5 py-2.5 text-left text-sm text-[var(--color-danger)] transition-colors hover:bg-[var(--color-danger)]/10 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
                Archive
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}

function WorkspaceCard({
  workspace,
  onEdit,
  onArchive,
  archiving,
}: {
  workspace: WorkspaceManagementData
  onEdit: () => void
  onArchive: () => void
  archiving: boolean
}) {
  const category =
    workspace.platforms.length > 0
      ? workspace.platforms
          .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
          .join(' · ')
      : 'No platforms connected'

  return (
    <article className="group flex flex-col rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--color-primary)]/40 hover:shadow-[0_0_24px_rgba(45,212,191,0.12)]">
      <div className="flex items-start gap-3">
        <WorkspaceLogo workspace={workspace} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 className="truncate text-sm font-semibold text-[var(--color-text-primary)]">
              {workspace.name}
            </h2>
            <StatusPill status={workspace.status} />
          </div>
          <p className="mt-1 truncate text-xs text-[var(--color-text-muted)]">{category}</p>
        </div>
        <WorkspaceMenu
          workspace={workspace}
          archiving={archiving}
          onEdit={onEdit}
          onArchive={onArchive}
        />
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[var(--color-border)] pt-4">
        {metrics.map((metric) => {
          const Icon = metric.icon
          const value =
            metric.label === 'Members'
              ? workspace.members_count
              : metric.label === 'Open tasks'
                ? workspace.tasks_count
                : workspace.posts_count
          return (
            <div key={metric.label} className="flex flex-col gap-1">
              <span className={`inline-flex items-center gap-1.5 ${metric.color}`}>
                <Icon className="h-3.5 w-3.5" />
                <span className="text-sm font-semibold text-[var(--color-text-primary)]">
                  {value}
                </span>
              </span>
              <span className="text-xs text-[var(--color-text-muted)]">{metric.label}</span>
            </div>
          )
        })}
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--color-border)] pt-3 text-xs text-[var(--color-text-muted)]">
        <span className="truncate">Recent activity {timeAgo(workspace.last_activity)}</span>
        <span className="shrink-0">Updated {formatLastUpdated(workspace.updated_at)}</span>
      </div>

      <div className="mt-4 flex justify-end">
        <Button
          onClick={() => activateWorkspace(workspace.id)}
          className="px-4 py-2 transition-colors duration-200 group-hover:bg-[var(--color-primary-hover)]"
        >
          Open workspace
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
        </Button>
      </div>
    </article>
  )
}

function WorkspaceListRow({
  workspace,
  onEdit,
  onArchive,
  archiving,
}: {
  workspace: WorkspaceManagementData
  onEdit: () => void
  onArchive: () => void
  archiving: boolean
}) {
  const category =
    workspace.platforms.length > 0
      ? workspace.platforms
          .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
          .join(' · ')
      : 'No platforms connected'

  return (
    <article className="group flex flex-col gap-4 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 transition-all duration-200 hover:border-[var(--color-primary)]/40 hover:shadow-[0_0_24px_rgba(45,212,191,0.12)] sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <WorkspaceLogo workspace={workspace} />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="truncate text-sm font-semibold text-[var(--color-text-primary)]">
              {workspace.name}
            </h2>
            <StatusPill status={workspace.status} />
          </div>
          <p className="mt-0.5 truncate text-xs text-[var(--color-text-muted)]">{category}</p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-4 text-xs text-[var(--color-text-muted)]">
        {metrics.map((metric) => {
          const Icon = metric.icon
          const value =
            metric.label === 'Members'
              ? workspace.members_count
              : metric.label === 'Open tasks'
                ? workspace.tasks_count
                : workspace.posts_count
          return (
            <span key={metric.label} className={`inline-flex items-center gap-1 ${metric.color}`}>
              <Icon className="h-3.5 w-3.5" />
              {value}
            </span>
          )
        })}
        <span className="hidden text-[var(--color-text-muted)] lg:inline">
          Recent activity {timeAgo(workspace.last_activity)}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Button
          onClick={() => activateWorkspace(workspace.id)}
          className="px-3.5 py-2 transition-colors duration-200 group-hover:bg-[var(--color-primary-hover)]"
        >
          Open
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
        </Button>
        <WorkspaceMenu
          workspace={workspace}
          archiving={archiving}
          onEdit={onEdit}
          onArchive={onArchive}
        />
      </div>
    </article>
  )
}

function WorkspaceTopBar({ user }: { user: WorkspaceUser }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const handleSignOut = async () => {
    await signout()
    window.location.href = '/login'
  }

  const initials = user.name
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join('')
    .toUpperCase()

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--color-border)] bg-[var(--color-surface)]/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/workspace" className="flex items-center gap-2.5" aria-label="MarketOS home">
          <div className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-primary)] text-sm font-bold text-white">
            M
          </div>
          <span className="text-base font-bold tracking-tight text-[var(--color-text-primary)]">
            MarketOS
          </span>
        </Link>

        <div ref={ref} className="relative">
          <button
            onClick={() => setOpen((v) => !v)}
            className="flex items-center gap-2.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-secondary)] py-1.5 pl-1.5 pr-3 transition-colors hover:bg-[var(--color-surface-hover)] cursor-pointer"
            aria-haspopup="menu"
            aria-expanded={open}
            aria-label="Account menu"
          >
            {user.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.avatarUrl}
                alt=""
                className="h-7 w-7 rounded-full object-cover"
              />
            ) : (
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--color-primary)] text-xs font-bold text-white">
                {initials || 'A'}
              </span>
            )}
            <span className="hidden text-left sm:block">
              <span className="block text-sm font-medium leading-tight text-[var(--color-text-primary)]">
                {user.name}
              </span>
              <span className="block text-xs leading-tight text-[var(--color-text-muted)]">
                Admin
              </span>
            </span>
            <ChevronDown
              className={`h-4 w-4 text-[var(--color-text-muted)] transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
            />
          </button>

          {open && (
            <div
              role="menu"
              aria-label="Account"
              className="absolute right-0 top-full z-30 mt-2 w-56 overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-lg)]"
            >
              <div className="border-b border-[var(--color-border)] px-3.5 py-3">
                <p className="truncate text-sm font-semibold text-[var(--color-text-primary)]">
                  {user.name}
                </p>
                {user.email && (
                  <p className="mt-0.5 truncate text-xs text-[var(--color-text-muted)]">
                    {user.email}
                  </p>
                )}
              </div>
              <Link
                href="/settings"
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex w-full items-center gap-2 px-3.5 py-2.5 text-sm text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)]"
              >
                <Settings className="h-4 w-4" />
                Settings
              </Link>
              <button
                role="menuitem"
                onClick={handleSignOut}
                className="flex w-full items-center gap-2 border-t border-[var(--color-border)] px-3.5 py-2.5 text-sm text-[var(--color-danger)] transition-colors hover:bg-[var(--color-danger)]/10 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

const FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All status' },
  { value: 'active', label: 'Active' },
  { value: 'paused', label: 'Paused' },
  { value: 'archived', label: 'Archived' },
]

function WorkspaceToolbar({
  query,
  onQueryChange,
  status,
  onStatusChange,
  sort,
  onSortChange,
  view,
  onViewChange,
}: {
  query: string
  onQueryChange: (value: string) => void
  status: StatusFilter
  onStatusChange: (value: StatusFilter) => void
  sort: SortMode
  onSortChange: (value: SortMode) => void
  view: ViewMode
  onViewChange: (value: ViewMode) => void
}) {
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="relative w-full lg:max-w-xs">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]" />
        <input
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Search workspaces..."
          aria-label="Search workspaces"
          className="h-10 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] pl-9 pr-9 text-sm text-[var(--color-text-primary)] outline-none transition-colors focus:border-[var(--color-primary)] placeholder:text-[var(--color-text-muted)]"
        />
        {query && (
          <button
            onClick={() => onQueryChange('')}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text-primary)] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-1">
          {FILTERS.map((filter) => (
            <button
              key={filter.value}
              onClick={() => onStatusChange(filter.value)}
              aria-pressed={status === filter.value}
              className={`rounded-[var(--radius-sm)] px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                status === filter.value
                  ? 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>

        <select
          value={sort}
          onChange={(e) => onSortChange(e.target.value as SortMode)}
          aria-label="Sort workspaces"
          className="h-10 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm text-[var(--color-text-secondary)] outline-none transition-colors focus:border-[var(--color-primary)] cursor-pointer"
        >
          <option value="recent">Sort by Recent</option>
          <option value="name">Sort by Name</option>
        </select>

        <div className="flex h-10 items-center gap-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-1">
          <button
            onClick={() => onViewChange('grid')}
            aria-pressed={view === 'grid'}
            aria-label="Grid view"
            className={`flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] transition-colors cursor-pointer ${
              view === 'grid'
                ? 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
          <button
            onClick={() => onViewChange('list')}
            aria-pressed={view === 'list'}
            aria-label="List view"
            className={`flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] transition-colors cursor-pointer ${
              view === 'list'
                ? 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            <List className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )
}

export function WorkspaceCardSkeleton() {
  return (
    <div className="animate-pulse rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5">
      <div className="flex items-start gap-3">
        <Skeleton className="h-11 w-11 rounded-[var(--radius-sm)]" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-3 w-1/2" />
        </div>
        <Skeleton className="h-8 w-8 rounded-[var(--radius-sm)]" />
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[var(--color-border)] pt-4">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-full" />
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-[var(--color-border)] pt-3">
        <Skeleton className="h-3 w-1/3" />
        <Skeleton className="h-3 w-1/4" />
      </div>
      <div className="mt-4 flex justify-end">
        <Skeleton className="h-9 w-32 rounded-[var(--radius-md)]" />
      </div>
    </div>
  )
}

export function WorkspaceManager({
  initialWorkspaces,
  user,
}: {
  initialWorkspaces: WorkspaceManagementData[]
  user: WorkspaceUser
}) {
  const { toast } = useToast()
  const [workspaces, setWorkspaces] = useState(initialWorkspaces)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [sort, setSort] = useState<SortMode>('recent')
  const [view, setView] = useStoredState<ViewMode>('marktos:workspace-view', 'grid', (value) =>
    value === 'list' ? 'list' : 'grid',
  )
  const mounted = useMounted()
  const greeting = mounted ? getGreeting() : ''
  const [createOpen, setCreateOpen] = useState(false)
  const [createName, setCreateName] = useState('')
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState<WorkspaceManagementData | null>(null)
  const [editName, setEditName] = useState('')
  const [savingName, setSavingName] = useState(false)
  const [archiving, setArchiving] = useState<string | null>(null)
  const [upgradeOpen, setUpgradeOpen] = useState(false)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return workspaces.filter((workspace) => {
      if (status !== 'all' && workspace.status !== status) return false
      if (!q) return true
      const haystack = `${workspace.name} ${workspace.platforms.join(' ')} ${workspace.status}`.toLowerCase()
      return haystack.includes(q)
    })
  }, [workspaces, query, status])

  const visible = useMemo(() => {
    const arr = [...filtered]
    if (sort === 'name') {
      arr.sort((a, b) => a.name.localeCompare(b.name))
    } else {
      arr.sort((a, b) => b.last_activity.localeCompare(a.last_activity))
    }
    return arr
  }, [filtered, sort])

  const clearFilters = () => {
    setQuery('')
    setStatus('all')
    setSort('recent')
  }

  const handleCreate = async () => {
    if (!createName.trim()) {
      toast('error', 'Workspace name is required')
      return
    }
    setCreating(true)
    try {
      const formData = new FormData()
      formData.set('name', createName)
      const res = await createWorkspace(undefined, formData)
      if (res?.code === 'workspace_limit') {
        setCreateOpen(false)
        setUpgradeOpen(true)
      } else if (res?.error) {
        toast('error', res.error)
      } else if (res?.success) {
        setCreateName('')
        setCreateOpen(false)
        const fresh = await getWorkspaceManagementData()
        setWorkspaces(fresh)
        toast('success', 'Workspace created')
      }
    } catch {
      toast('error', 'Failed to create workspace')
    } finally {
      setCreating(false)
    }
  }

  const handleRename = async () => {
    if (!editing) return
    if (!editName.trim()) {
      toast('error', 'Workspace name is required')
      return
    }
    setSavingName(true)
    try {
      const res = await updateWorkspaceName(editing.id, editName)
      if (res.error) {
        toast('error', res.error)
      } else {
        setWorkspaces((prev) =>
          prev.map((w) => (w.id === editing.id ? { ...w, name: editName.trim() } : w)),
        )
        setEditing(null)
        toast('success', 'Workspace updated')
      }
    } catch {
      toast('error', 'Failed to update workspace')
    } finally {
      setSavingName(false)
    }
  }

  const handleArchive = async (id: string) => {
    setArchiving(id)
    try {
      const res = await archiveWorkspace(id)
      if (res.error) {
        toast('error', res.error)
      } else {
        setWorkspaces((prev) => prev.filter((w) => w.id !== id))
        toast('success', 'Workspace archived')
      }
    } catch {
      toast('error', 'Failed to archive workspace')
    } finally {
      setArchiving(null)
    }
  }

  const firstName = user.name.split(/\s+/)[0]
  const hasActiveFilters = query.trim() !== '' || status !== 'all' || sort !== 'recent'

  return (
    <div className="min-h-screen bg-[var(--color-page)]">
      <WorkspaceTopBar user={user} />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <section className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">
              {greeting ? `${greeting}, ${firstName}!` : 'Welcome back'} 👋
            </h1>
            <p className="mt-1.5 text-sm text-[var(--color-text-muted)]">
              Select a workspace to continue managing your clients and projects.
            </p>
          </div>
          <Button onClick={() => setCreateOpen(true)} className="shrink-0">
            <Plus className="h-4 w-4" />
            New workspace
          </Button>
        </section>

        <WorkspaceToolbar
          query={query}
          onQueryChange={setQuery}
          status={status}
          onStatusChange={setStatus}
          sort={sort}
          onSortChange={setSort}
          view={view}
          onViewChange={setView}
        />

        <div className="mt-6">
          {workspaces.length === 0 ? (
            <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-20 text-center">
              <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)]/10">
                <LayoutGrid className="h-7 w-7 text-[var(--color-primary)]" />
              </div>
              <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
                No workspaces yet
              </h2>
              <p className="mx-auto mt-2 max-w-sm text-sm text-[var(--color-text-muted)]">
                Create your first workspace to start managing your clients and projects.
              </p>
              <Button className="mt-6" onClick={() => setCreateOpen(true)}>
                <Plus className="h-4 w-4" />
                Create workspace
              </Button>
            </div>
          ) : visible.length === 0 ? (
            <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-16 text-center">
              <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)]">
                <Search className="h-7 w-7 text-[var(--color-text-muted)]" />
              </div>
              <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
                No workspaces found
              </h2>
              <p className="mx-auto mt-2 max-w-sm text-sm text-[var(--color-text-muted)]">
                Try changing your search or filters.
              </p>
              {hasActiveFilters && (
                <Button variant="secondary" className="mt-6" onClick={clearFilters}>
                  Clear filters
                </Button>
              )}
            </div>
          ) : view === 'grid' ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visible.map((workspace) => (
                <WorkspaceCard
                  key={workspace.id}
                  workspace={workspace}
                  archiving={archiving === workspace.id}
                  onEdit={() => {
                    setEditing(workspace)
                    setEditName(workspace.name)
                  }}
                  onArchive={() => handleArchive(workspace.id)}
                />
              ))}
              <button
                onClick={() => setCreateOpen(true)}
                className="flex min-h-[240px] flex-col items-center justify-center gap-2.5 rounded-[var(--radius-lg)] border-2 border-dashed border-[var(--color-border)] text-[var(--color-text-muted)] transition-colors duration-200 hover:border-[var(--color-primary)]/50 hover:text-[var(--color-primary)] cursor-pointer"
                aria-label="Create a new workspace"
              >
                <Plus className="h-6 w-6" />
                <span className="text-sm font-semibold text-[var(--color-text-secondary)]">
                  + Create a new workspace
                </span>
                <span className="px-6 text-xs">Get started by creating your first workspace.</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {visible.map((workspace) => (
                <WorkspaceListRow
                  key={workspace.id}
                  workspace={workspace}
                  archiving={archiving === workspace.id}
                  onEdit={() => {
                    setEditing(workspace)
                    setEditName(workspace.name)
                  }}
                  onArchive={() => handleArchive(workspace.id)}
                />
              ))}
              <button
                onClick={() => setCreateOpen(true)}
                className="flex min-h-[72px] items-center justify-center gap-2.5 rounded-[var(--radius-lg)] border-2 border-dashed border-[var(--color-border)] text-[var(--color-text-muted)] transition-colors duration-200 hover:border-[var(--color-primary)]/50 hover:text-[var(--color-primary)] cursor-pointer"
                aria-label="Create a new workspace"
              >
                <Plus className="h-5 w-5" />
                <span className="text-sm font-semibold text-[var(--color-text-secondary)]">
                  + Create a new workspace
                </span>
              </button>
            </div>
          )}
        </div>
      </main>

      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          onClick={() => setCreateOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Create workspace"
        >
          <div onClick={(e) => e.stopPropagation()}>
            <Card className="w-full max-w-md p-6">
              <h2 className="text-lg font-bold text-[var(--color-text-primary)] mb-1">
                Create a new workspace
              </h2>
              <p className="text-sm text-[var(--color-text-muted)] mb-5">
                This is where your marketing work lives.
              </p>
              <div className="space-y-4">
                <Input
                  label="Workspace name"
                  name="name"
                  value={createName}
                  onChange={(e) => setCreateName(e.target.value)}
                  placeholder="e.g. Acme Marketing"
                  autoComplete="off"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      handleCreate()
                    }
                  }}
                />
                <div className="flex items-center gap-3">
                  <Button variant="secondary" className="flex-1" onClick={() => setCreateOpen(false)}>
                    Cancel
                  </Button>
                  <Button className="flex-1" onClick={handleCreate} loading={creating}>
                    Create workspace
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}

      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          onClick={() => setEditing(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Edit workspace"
        >
          <div onClick={(e) => e.stopPropagation()}>
            <Card className="w-full max-w-md p-6">
              <h2 className="text-lg font-bold text-[var(--color-text-primary)] mb-5">
                Edit workspace
              </h2>
              <div className="space-y-4">
                <Input
                  label="Workspace name"
                  name="name"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  autoComplete="off"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      handleRename()
                    }
                  }}
                />
                <div className="flex items-center gap-3">
                  <Button variant="secondary" className="flex-1" onClick={() => setEditing(null)}>
                    Cancel
                  </Button>
                  <Button className="flex-1" onClick={handleRename} loading={savingName}>
                    Save
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}

      {upgradeOpen && <UpgradeModal onClose={() => setUpgradeOpen(false)} />}
    </div>
  )
}
