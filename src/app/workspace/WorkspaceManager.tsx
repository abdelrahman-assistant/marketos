'use client'

import { OnboardingGuide } from '@/components/onboarding/OnboardingGuide'
import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import {
  AlertTriangle, ArrowRight, CalendarRange, Check, ChevronDown, FileText, LayoutDashboard, LayoutGrid, LayoutList, ListChecks, ListTodo, LogOut,
  Moon, MoreVertical, Pencil, Plus, Search, Settings, Sun, Trash2, Upload, Users, X
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useTheme } from 'next-themes'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Skeleton } from '@/components/ui/Skeleton'
import { useToast } from '@/components/ui/Toast'
import { UpgradeModal } from '@/components/UpgradeModal'
import { NotificationBell } from '@/components/NotificationBell'
import { useMounted } from '@/lib/hooks/useMounted'
import { useStoredState } from '@/lib/hooks/useStoredState'
import { signout } from '@/lib/actions/auth'
import { uploadToCloudinary, validateFile } from '@/lib/cloudinary'
import {
  activateWorkspace, archiveWorkspace, changeWorkspaceStatus, createWorkspace,
  getWorkspaceManagementData, updateWorkspaceSettings,
  type WorkspaceManagementData, type WorkspaceStatus,
} from '@/lib/actions/workspace'
import { useI18n } from '@/components/I18nProvider'
import { fmtDate } from '@/lib/format-localized'


export interface WorkspaceUser {
  name: string
  email: string | null
  avatarUrl: string | null
}

type ViewMode = 'grid' | 'list'
type StatusFilter = 'all' | WorkspaceStatus
type SortMode = 'recent' | 'name'

const DEFAULT_ACCENT = '#0066cc'

export const THEME_COLORS: { value: string; label: string }[] = [
  { value: '#0066cc', label: 'Blue' },
  { value: '#3B82F6', label: 'Blue' },
  { value: '#8B5CF6', label: 'Purple' },
  { value: '#EC4899', label: 'Pink' },
  { value: '#F97316', label: 'Orange' },
  { value: '#F59E0B', label: 'Amber' },
  { value: '#EF4444', label: 'Red' },
  { value: '#22C55E', label: 'Green' },
  { value: '#6366F1', label: 'Indigo' },
]

export const STATUS_OPTIONS: { value: WorkspaceStatus; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'paused', label: 'Paused' },
  { value: 'archived', label: 'Archived' },
]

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

function timeAgo(iso: string, t: (s: string, v?: Record<string, string | number>) => string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return t('just now')
  if (mins < 60) return t('{mins}m ago', { mins })
  const hours = Math.floor(mins / 60)
  if (hours < 24) return t('{hours}h ago', { hours })
  const days = Math.floor(hours / 24)
  if (days < 30) return t('{days}d ago', { days })
  const months = Math.floor(days / 30)
  if (months < 12) return t('{months}mo ago', { months })
  return t('{years}y ago', { years: Math.floor(months / 12) })
}

function formatLastUpdated(iso: string, t: (s: string, v?: Record<string, string | number>) => string): string {
  const date = new Date(iso)
  const now = new Date()
  const time = fmtDate(date, { time: true })
  if (date.toDateString() === now.toDateString()) return t('Today, {time}', { time })
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (date.toDateString() === yesterday.toDateString()) return t('Yesterday, {time}', { time })
  return `${fmtDate(date, { month: 'short', day: 'numeric' })}, ${time}`
}

function getGreeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

function StatusPill({ status, platformSuspended }: { status: WorkspaceStatus; platformSuspended?: boolean }) {
  const { t } = useI18n()
  if (platformSuspended) {
    return (
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--color-danger)]/10 px-2.5 py-0.5 text-xs font-medium text-[var(--color-danger)]">
        <span className="h-1.5 w-1.5 rounded-full bg-current" />
        {t('Suspended by platform')}
      </span>
    )
  }
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${statusStyles[status]}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {t(status)}
    </span>
  )
}

function workspaceCategory(workspace: WorkspaceManagementData): string {
  if (workspace.description?.trim()) return workspace.description.trim()
  if (workspace.platforms.length > 0) {
    return workspace.platforms
      .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
      .join(' · ')
  }
  return ''
}

function WorkspaceLogo({ workspace }: { workspace: WorkspaceManagementData }) {
  const accent = workspace.theme_color || DEFAULT_ACCENT
  const tileStyle = {
    backgroundColor: workspace.theme_color
      ? `color-mix(in srgb, ${workspace.theme_color} 14%, transparent)`
      : 'var(--color-primary-light)',
    color: workspace.theme_color || 'var(--color-primary)',
  } as React.CSSProperties

  if (workspace.logo_url) {
    return (
      <div className="relative shrink-0">
        <span
          aria-hidden
          className="pointer-events-none absolute -inset-2 rounded-full"
          style={{
            background: `radial-gradient(closest-side, color-mix(in srgb, ${accent} 20%, transparent), transparent)`,
          }}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={workspace.logo_url}
          alt=""
          className="relative h-11 w-11 rounded-[var(--radius-sm)] object-cover"
          style={{ boxShadow: `0 0 0 1px color-mix(in srgb, ${accent} 22%, transparent)` }}
        />
      </div>
    )
  }
  return (
    <div className="relative shrink-0">
      <span
        aria-hidden
        className="pointer-events-none absolute -inset-2 rounded-full"
        style={{
          background: `radial-gradient(closest-side, color-mix(in srgb, ${accent} 22%, transparent), transparent)`,
        }}
      />
      <div
        className="relative flex h-11 w-11 items-center justify-center rounded-[var(--radius-sm)] text-base font-bold"
        style={tileStyle}
      >
        {workspace.name.charAt(0).toUpperCase()}
      </div>
    </div>
  )
}

function WorkspaceMenu({
  workspace,
  onEdit,
  onStatusChange,
  onDelete,
  deleting,
  statusUpdating,
}: {
  workspace: WorkspaceManagementData
  onEdit: () => void
  onStatusChange: (status: WorkspaceStatus) => void
  onDelete: () => void
  deleting: boolean
  statusUpdating: boolean
}) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const [statusOpen, setStatusOpen] = useState(false)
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
    setStatusOpen(false)
  }

  const menuItem =
    'flex w-full items-center gap-2 px-3.5 py-2.5 text-left text-sm text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)] cursor-pointer'

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)] cursor-pointer"
        aria-haspopup="menu"
        aria-expanded={open}
          aria-label={t('Actions for {name}', { name: workspace.name })}
      >
        <MoreVertical className="h-4 w-4" />
      </button>

      {open && (
        <div
          role="menu"
          aria-label={t('Actions for {name}', { name: workspace.name })}
          className="absolute end-0 top-full z-30 mt-1 w-56 overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-lg)]"
        >
          <button role="menuitem" onClick={() => { onEdit(); close() }} className={menuItem}>
            <Pencil className="h-4 w-4" />
            {t('Edit workspace')}
          </button>

          <Link
            role="menuitem"
            href={`/workspace/${workspace.id}/settings`}
            onClick={() => close()}
            className={menuItem}
          >
            <Settings className="h-4 w-4" />
            {t('Settings')}
          </Link>

          <button
            role="menuitem"
            aria-expanded={statusOpen}
            onClick={() => setStatusOpen((v) => !v)}
            className={menuItem}
          >
            <Settings className="h-4 w-4" />
            {t('Change status')}
            <ChevronDown
              className={`ms-auto h-4 w-4 transition-transform duration-200 ${statusOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {statusOpen && (
            <div className="border-t border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-1.5 py-1.5">
              {STATUS_OPTIONS.map((option) => {
                const selected = option.value === workspace.status
                return (
                  <button
                    key={option.value}
                    role="menuitemradio"
                    aria-checked={selected}
                    disabled={statusUpdating || selected}
                    onClick={() => {
                      onStatusChange(option.value)
                      close()
                    }}
                    className={`flex w-full items-center gap-2 rounded-[var(--radius-sm)] px-3 py-2 text-sm transition-colors cursor-pointer disabled:cursor-default disabled:opacity-50 ${
                      selected
                        ? 'bg-[var(--color-primary)]/10 font-semibold text-[var(--color-primary)]'
                        : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)]'
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        option.value === 'active'
                          ? 'bg-[var(--color-primary)]'
                          : option.value === 'paused'
                          ? 'bg-[var(--color-warning)]'
                          : 'bg-[var(--color-text-muted)]'
                      }`}
                    />
                    {t(option.label)}
                    {selected && <Check className="ms-auto h-4 w-4 text-[var(--color-primary)]" />}
                  </button>
                )
              })}
            </div>
          )}

          <button
            role="menuitem"
            onClick={() => { onDelete(); close() }}
            disabled={deleting}
            className={`${menuItem} border-t border-[var(--color-border)] text-[var(--color-danger)] hover:bg-[var(--color-danger)]/10 hover:text-[var(--color-danger)] disabled:opacity-50`}
          >
            <Trash2 className="h-4 w-4" />
            {t('Delete workspace')}
          </button>
        </div>
      )}
    </div>
  )
}

function accentStyle(workspace: WorkspaceManagementData): React.CSSProperties {
  return { '--ws-accent': workspace.theme_color || DEFAULT_ACCENT } as React.CSSProperties
}

function WorkspaceCard({
  workspace,
  onEdit,
  onStatusChange,
  onDelete,
  deleting,
  statusUpdating,
}: {
  workspace: WorkspaceManagementData
  onEdit: () => void
  onStatusChange: (status: WorkspaceStatus) => void
  onDelete: () => void
  deleting: boolean
  statusUpdating: boolean
}) {
  const { t } = useI18n()
  const category = workspaceCategory(workspace)

  return (
    <article
      style={accentStyle(workspace)}
      className="group relative flex flex-col rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 pt-6 transition-all duration-200 ease-out hover:-translate-y-1 hover:border-[color-mix(in_srgb,var(--ws-accent)_45%,_transparent)] hover:shadow-[0_12px_32px_-8px_color-mix(in_srgb,var(--ws-accent)_14%,_transparent)]"
    >
      <div className="flex items-start gap-3">
        <WorkspaceLogo workspace={workspace} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 className="truncate text-sm font-semibold text-[var(--color-text-primary)]">
              {workspace.name}
            </h2>
          </div>
          {category && (
            <p className="mt-1 truncate text-xs text-[var(--color-text-muted)]">{category}</p>
          )}
          <div className="mt-1.5">
            <StatusPill status={workspace.status} platformSuspended={workspace.platform_suspended} />
          </div>
        </div>
        {workspace.is_owner && (
          <WorkspaceMenu
            workspace={workspace}
            deleting={deleting}
            statusUpdating={statusUpdating}
            onEdit={onEdit}
            onStatusChange={onStatusChange}
            onDelete={onDelete}
          />
        )}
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
              <span className="text-xs text-[var(--color-text-muted)]">{t(metric.label)}</span>
            </div>
          )
        })}
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--color-border)] pt-3 text-xs text-[var(--color-text-muted)]">
        <span className="truncate">{t('Last activity')} {timeAgo(workspace.last_activity, t)}</span>
        <span className="shrink-0">{formatLastUpdated(workspace.updated_at, t)}</span>
      </div>

      <div className="mt-4 flex justify-end">
        <Button
          onClick={() => activateWorkspace(workspace.id)}
          style={{ backgroundColor: 'var(--ws-accent)' }}
          className="px-4 py-2 transition-colors duration-200 group-hover:brightness-110"
        >
          {t('Open workspace')}
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
        </Button>
      </div>
    </article>
  )
}

function WorkspaceListRow({
  workspace,
  onEdit,
  onStatusChange,
  onDelete,
  deleting,
  statusUpdating,
}: {
  workspace: WorkspaceManagementData
  onEdit: () => void
  onStatusChange: (status: WorkspaceStatus) => void
  onDelete: () => void
  deleting: boolean
  statusUpdating: boolean
}) {
  const { t } = useI18n()
  const category = workspaceCategory(workspace)

  return (
    <article
      style={accentStyle(workspace)}
      className="group flex flex-col gap-4 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-[color-mix(in_srgb,var(--ws-accent)_45%,_transparent)] hover:shadow-[0_10px_28px_-8px_color-mix(in_srgb,var(--ws-accent)_12%,_transparent)] sm:flex-row sm:items-center"
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <WorkspaceLogo workspace={workspace} />
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold text-[var(--color-text-primary)]">
            {workspace.name}
          </h2>
          <p className="mt-0.5 flex items-center gap-2 truncate text-xs text-[var(--color-text-muted)]">
            {category && <span className="truncate">{category}</span>}
            <StatusPill status={workspace.status} platformSuspended={workspace.platform_suspended} />
          </p>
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
            {t('Last activity')} {timeAgo(workspace.last_activity, t)}
          </span>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Button
          onClick={() => activateWorkspace(workspace.id)}
          style={{ backgroundColor: 'var(--ws-accent)' }}
          className="px-3.5 py-2 transition-colors duration-200 group-hover:brightness-110"
        >
          {t('Open')}
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
        </Button>
        {workspace.is_owner && (
          <WorkspaceMenu
            workspace={workspace}
            deleting={deleting}
            statusUpdating={statusUpdating}
            onEdit={onEdit}
            onStatusChange={onStatusChange}
            onDelete={onDelete}
          />
        )}
      </div>
    </article>
  )
}

export function WorkspaceTopBar({
  user,
  unreadCount = 0,
  maxWidth = '',
}: {
  user: WorkspaceUser
  canCreateWorkspace?: boolean
  workspaceId?: string | null
  unreadCount?: number
  maxWidth?: string
}) {
  const { t, lang, setLang } = useI18n()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const mounted = useMounted()
  const { resolvedTheme, setTheme } = useTheme()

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
    // Hard navigation after signout is intentional: clears all client state. No basePath configured.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = '/login'
  }

  const initials = user.name
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join('')
    .toUpperCase()

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--color-border)] bg-[var(--color-surface)]/90 backdrop-blur-md">
      <div className={`flex h-16 w-full items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 ${maxWidth}`}>
        <Link
          href="/workspace"
          className="group flex items-center gap-2.5 shrink-0 transition-opacity hover:opacity-90"
          aria-label="MarketOS"
        >
          <Image
            src="/logo-mark.png"
            alt="MarketOS"
            width={32}
            height={32}
            priority
            className="h-8 w-8 rounded-[var(--radius-sm)] shadow-xs transition-transform duration-200 group-hover:scale-105"
          />
          <span className="font-display text-base font-bold tracking-tight text-[var(--color-text-primary)]">
            MarketOS
          </span>
        </Link>

        <div className="flex items-center gap-2 sm:gap-2.5">
          <button
            onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)]"
            aria-label={t('Toggle theme')}
          >
            {mounted && (resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />)}
          </button>
          <button
            onClick={() => {
              setLang(lang === 'en' ? 'ar' : 'en')
              router.refresh()
            }}
            className="flex h-9 cursor-pointer items-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-2.5 sm:px-3 text-xs sm:text-sm font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)]"
            aria-label={t('Switch language')}
          >
            {lang === 'en' ? 'العربية' : 'English'}
          </button>

          <span className="hidden h-5 w-px bg-[var(--color-border)] opacity-60 sm:block" aria-hidden="true" />

          <NotificationBell initialCount={unreadCount} />

          <div ref={ref} className="relative">
            <button
              onClick={() => setOpen((v) => !v)}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface-secondary)] transition-colors hover:bg-[var(--color-surface-hover)]"
              aria-haspopup="menu"
              aria-expanded={open}
              aria-label={t('Account menu')}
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
            </button>

          {open && (
            <div
              role="menu"
              aria-label={t('Account')}
              className="absolute end-0 top-full z-30 mt-2 w-56 overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-lg)]"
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
              {[
                { href: '/workspace/overview', label: 'Agency dashboard', icon: LayoutDashboard },
                { href: '/workspace/tasks', label: 'All tasks', icon: ListChecks },
                { href: '/workspace/planner', label: 'Planner', icon: CalendarRange },
                { href: '/workspace/members', label: 'Members', icon: Users },
              ].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className="flex w-full items-center gap-2 px-3.5 py-2.5 text-sm text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)]"
                >
                  <item.icon className="h-4 w-4" />
                  {t(item.label)}
                </Link>
              ))}
              <Link
                href="/settings"
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex w-full items-center gap-2 border-t border-[var(--color-border)] px-3.5 py-2.5 text-sm text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)]"
              >
                <Settings className="h-4 w-4" />
                {t('Settings')}
              </Link>
              <button
                role="menuitem"
                onClick={handleSignOut}
                className="flex w-full items-center gap-2 border-t border-[var(--color-border)] px-3.5 py-2.5 text-sm text-[var(--color-danger)] transition-colors hover:bg-[var(--color-danger)]/10 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                {t('Sign out')}
              </button>
            </div>
          )}
        </div>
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
  const { t } = useI18n()
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="relative w-full lg:max-w-xs">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]" />
        <input
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder={t('Search workspaces...')}
          aria-label={t('Search workspaces')}
          className="h-10 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] pl-9 pr-9 text-sm text-[var(--color-text-primary)] outline-none transition-colors focus:border-[var(--color-primary)] placeholder:text-[var(--color-text-muted)]"
        />
        {query && (
          <button
            onClick={() => onQueryChange('')}
            aria-label={t('Clear search')}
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
              {t(filter.label)}
            </button>
          ))}
        </div>

        <select
          value={sort}
          onChange={(e) => onSortChange(e.target.value as SortMode)}
          aria-label={t('Sort workspaces')}
          className="h-10 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm text-[var(--color-text-secondary)] outline-none transition-colors focus:border-[var(--color-primary)] cursor-pointer"
        >
          <option value="recent">{t('Sort by Recent')}</option>
          <option value="name">{t('Sort by Name')}</option>
        </select>

        <div className="flex h-10 items-center gap-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-1">
          <button
            onClick={() => onViewChange('grid')}
            aria-pressed={view === 'grid'}
            aria-label={t('Grid view')}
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
            aria-label={t('List view')}
            className={`flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] transition-colors cursor-pointer ${
              view === 'list'
                ? 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            <LayoutList className="h-4 w-4" />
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
  canCreateWorkspace,
  unreadCount = 0,
}: {
  initialWorkspaces: WorkspaceManagementData[]
  user: WorkspaceUser
  canCreateWorkspace: boolean
  unreadCount?: number
}) {
  const { t } = useI18n()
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
  const [createLogoFile, setCreateLogoFile] = useState<File | null>(null)
  const [createLogoPreview, setCreateLogoPreview] = useState('')
  const [creating, setCreating] = useState(false)
  const createLogoInputRef = useRef<HTMLInputElement>(null)
  const [editing, setEditing] = useState<WorkspaceManagementData | null>(null)
  const [editForm, setEditForm] = useState({
    name: '',
    description: '',
    theme_color: DEFAULT_ACCENT,
    status: 'active' as WorkspaceStatus,
  })
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [logoPreview, setLogoPreview] = useState('')
  const [removeLogo, setRemoveLogo] = useState(false)
  const [saving, setSaving] = useState(false)
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<WorkspaceManagementData | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [upgradeOpen, setUpgradeOpen] = useState(false)
  const logoInputRef = useRef<HTMLInputElement>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return workspaces.filter((workspace) => {
      if (status !== 'all' && workspace.status !== status) return false
      if (!q) return true
      const haystack = `${workspace.name} ${workspace.platforms.join(' ')} ${
        workspace.description || ''
      } ${workspace.status}`.toLowerCase()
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

  const refreshWorkspaces = async () => {
    const fresh = await getWorkspaceManagementData()
    setWorkspaces(fresh)
  }

  const handleCreate = async () => {
    if (!createName.trim()) {
      toast('error', t('Workspace name is required'))
      return
    }
    setCreating(true)
    try {
      let logo_url = null
      if (createLogoFile) {
        logo_url = (await uploadToCloudinary(createLogoFile, 'logo')).url
      }
      
      const formData = new FormData()
      formData.set('name', createName)
      if (logo_url) formData.set('logo_url', logo_url)
      
      const res = await createWorkspace(undefined, formData)
      if (res?.code === 'workspace_limit') {
        setCreateOpen(false)
        setUpgradeOpen(true)
      } else if (res?.error) {
        toast('error', res.error)
      } else if (res?.success) {
        setCreateName('')
        setCreateLogoFile(null)
        setCreateLogoPreview('')
        setCreateOpen(false)
        await refreshWorkspaces()
        toast('success', t('Workspace created'))
      }
    } catch (err) {
      const reason = err instanceof Error && err.message ? err.message : ''
      toast('error', reason ? `${t('Failed to create workspace')}: ${reason}` : t('Failed to create workspace'))
    } finally {
      setCreating(false)
    }
  }

  const handleCreateLogoChange = (file: File | null) => {
    if (!file) return
    const error = validateFile(file, true)
    if (error) {
      toast('error', error)
      return
    }
    setCreateLogoFile(file)
    setCreateLogoPreview(URL.createObjectURL(file))
  }

  const openEdit = (workspace: WorkspaceManagementData) => {
    setEditing(workspace)
    setEditForm({
      name: workspace.name,
      description: workspace.description || '',
      theme_color: workspace.theme_color || DEFAULT_ACCENT,
      status: workspace.status,
    })
    setLogoFile(null)
    setLogoPreview(workspace.logo_url || '')
    setRemoveLogo(false)
  }

  const handleLogoChange = (file: File | null) => {
    if (!file) return
    const error = validateFile(file, true)
    if (error) {
      toast('error', error)
      return
    }
    setLogoFile(file)
    setLogoPreview(URL.createObjectURL(file))
    setRemoveLogo(false)
  }

  const handleSaveSettings = async () => {
    if (!editing) return
    if (!editForm.name.trim()) {
      toast('error', t('Workspace name is required'))
      return
    }
    setSaving(true)
    try {
      let logo_url: string | null = editing.logo_url
      if (removeLogo) {
        logo_url = null
      } else if (logoFile) {
        logo_url = (await uploadToCloudinary(logoFile, 'logo')).url
      }
      const res = await updateWorkspaceSettings(editing.id, {
        name: editForm.name,
        description: editForm.description,
        logo_url,
        theme_color: editForm.theme_color,
        status: editForm.status,
      })
      if (res.error) {
        toast('error', res.error)
      } else {
        setEditing(null)
        await refreshWorkspaces()
        toast('success', t('Workspace updated'))
      }
    } catch (err) {
      const reason = err instanceof Error && err.message ? err.message : ''
      toast('error', reason ? `${t('Failed to update workspace')}: ${reason}` : t('Failed to update workspace'))
    } finally {
      setSaving(false)
    }
  }

  const handleStatusChange = async (workspace: WorkspaceManagementData, next: WorkspaceStatus) => {
    if (next === workspace.status) return
    setUpdatingStatus(workspace.id)
    try {
      const res = await changeWorkspaceStatus(workspace.id, next)
      if (res.error) {
        toast('error', res.error)
      } else {
        await refreshWorkspaces()
        const statusText = next === 'active' ? t('activated') : t(next)
        toast('success', t('Workspace {status}', { status: statusText }))
      }
    } catch {
      toast('error', t('Failed to change status'))
    } finally {
      setUpdatingStatus(null)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    if (deleteConfirm !== deleteTarget.name) return
    setDeleting(true)
    try {
      const res = await archiveWorkspace(deleteTarget.id)
      if (res.error) {
        toast('error', res.error)
      } else {
        setDeleteTarget(null)
        setDeleteConfirm('')
        await refreshWorkspaces()
        toast('success', t('Workspace moved to Trash'))
      }
    } catch {
      toast('error', t('Failed to delete workspace'))
    } finally {
      setDeleting(false)
    }
  }

  const firstName = user.name.split(/\s+/)[0]
  const hasActiveFilters = query.trim() !== '' || status !== 'all' || sort !== 'recent'

  return (
    <div className="min-h-screen bg-[var(--color-page)]">
      <WorkspaceTopBar
        user={user}
        canCreateWorkspace={canCreateWorkspace}
        workspaceId={workspaces[0]?.id}
        unreadCount={unreadCount}
      />

      <main className="w-full px-4 py-6 sm:px-6 lg:px-8">
        <OnboardingGuide />
        <section className="mos-rise mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">
              {greeting ? `${t(greeting)}, ${firstName}!` : t('Welcome back')} 👋
            </h1>
            <p className="mt-1.5 text-sm text-[var(--color-text-muted)]">
              {t('Select a workspace to continue managing your clients and projects.')}
            </p>
          </div>
          {canCreateWorkspace && (
            <Button onClick={() => setCreateOpen(true)} className="shrink-0">
              <Plus className="h-4 w-4" />
              {t('New workspace')}
            </Button>
          )}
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

        <div className="mos-rise mt-6" style={{ animationDelay: '60ms' }}>
          {workspaces.length === 0 ? (
            <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-20 text-center">
              <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)]/10">
                <LayoutGrid className="h-7 w-7 text-[var(--color-primary)]" />
              </div>
              <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
                {canCreateWorkspace ? t('No workspaces yet') : t('No workspaces assigned')}
              </h2>
              <p className="mx-auto mt-2 max-w-sm text-sm text-[var(--color-text-muted)]">
                {canCreateWorkspace
                  ? t('Create your first workspace to start managing your clients and projects.')
                  : t('Your workspace admin has not assigned you to a workspace yet. You will see it here once you are added.')}
              </p>
              {canCreateWorkspace && (
                <Button className="mt-6" onClick={() => setCreateOpen(true)}>
                  <Plus className="h-4 w-4" />
                  {t('Create workspace')}
                </Button>
              )}
            </div>
          ) : visible.length === 0 ? (
            <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] px-6 py-16 text-center">
              <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)]">
                <Search className="h-7 w-7 text-[var(--color-text-muted)]" />
              </div>
              <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
                {t('No workspaces found')}
              </h2>
              <p className="mx-auto mt-2 max-w-sm text-sm text-[var(--color-text-muted)]">
                {t('Try changing your search or filters.')}
              </p>
              {hasActiveFilters && (
                <Button variant="secondary" className="mt-6" onClick={clearFilters}>
                  {t('Clear filters')}
                </Button>
              )}
            </div>
          ) : view === 'grid' ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visible.map((workspace) => (
                <WorkspaceCard
                  key={workspace.id}
                  workspace={workspace}
                  deleting={deleting}
                  statusUpdating={updatingStatus === workspace.id}
                  onEdit={() => openEdit(workspace)}
                  onStatusChange={(next) => handleStatusChange(workspace, next)}
                  onDelete={() => {
                    setDeleteConfirm('')
                    setDeleteTarget(workspace)
                  }}
                />
              ))}
              <button
                onClick={() => setCreateOpen(true)}
                className="group relative flex flex-col items-center justify-center gap-4 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border)] bg-[var(--color-surface)]/50 p-6 text-center transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-1 hover:border-[var(--color-primary)]/40 hover:bg-[var(--color-surface)] hover:shadow-[0_12px_32px_-8px_var(--color-primary)] hover:shadow-[var(--color-primary)]/10 cursor-pointer overflow-hidden min-h-[220px]"
                aria-label={t('Create a new workspace')}
              >
                <div className="absolute inset-0 bg-gradient-to-b from-[var(--color-primary)]/0 to-[var(--color-primary)]/5 opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                
                <div className="relative z-10 flex h-14 w-14 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-110 group-active:scale-95">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--color-surface-secondary)]">
                    <Plus className="h-5 w-5 text-[var(--color-text-secondary)] transition-colors duration-300 group-hover:text-[var(--color-primary)]" />
                  </div>
                </div>

                <div className="relative z-10 space-y-1.5">
                  <span className="block text-sm font-semibold text-[var(--color-text-primary)]">
                    {t('New space')}
                  </span>
                  <span className="block max-w-[200px] text-xs text-[var(--color-text-muted)] leading-relaxed">
                    {t('Add a dedicated space for your brand, team, and marketing campaigns.')}
                  </span>
                </div>
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {visible.map((workspace) => (
                <WorkspaceListRow
                  key={workspace.id}
                  workspace={workspace}
                  deleting={deleting}
                  statusUpdating={updatingStatus === workspace.id}
                  onEdit={() => openEdit(workspace)}
                  onStatusChange={(status) => handleStatusChange(workspace, status)}
                  onDelete={() => {
                    setDeleteConfirm('')
                    setDeleteTarget(workspace)
                  }}
                />
              ))}
              <button
                onClick={() => setCreateOpen(true)}
                className="group flex flex-col gap-4 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border)] bg-[var(--color-surface)]/50 p-4 transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-0.5 hover:border-[var(--color-primary)]/40 hover:bg-[var(--color-surface)] hover:shadow-[0_8px_24px_-8px_var(--color-primary)] hover:shadow-[var(--color-primary)]/10 cursor-pointer sm:flex-row sm:items-center min-h-[80px] relative overflow-hidden"
                aria-label={t('Create a new workspace')}
              >
                <div className="absolute inset-0 bg-gradient-to-r from-[var(--color-primary)]/0 to-[var(--color-primary)]/5 opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

                <div className="relative z-10 flex items-center gap-4 flex-1">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-105 group-active:scale-95">
                    <Plus className="h-5 w-5 text-[var(--color-text-secondary)] transition-colors duration-300 group-hover:text-[var(--color-primary)]" />
                  </div>
                  <div className="flex flex-col items-start text-left rtl:text-right">
                    <span className="block text-sm font-semibold text-[var(--color-text-primary)]">
                      {t('Create a new workspace')}
                    </span>
                    <span className="block text-xs text-[var(--color-text-muted)] mt-0.5">
                      {t('Set up a new space for your brand, team, or clients.')}
                    </span>
                  </div>
                </div>
                
                <div className="relative z-10 hidden sm:flex shrink-0 items-center justify-center w-8 h-8 rounded-full bg-[var(--color-primary)]/10 text-[var(--color-primary)] opacity-0 rtl:translate-x-4 ltr:-translate-x-4 transition-all duration-500 group-hover:opacity-100 group-hover:translate-x-0">
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </div>
              </button>
            </div>
          )}
        </div>
      </main>

      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/40 backdrop-blur-md animate-in fade-in duration-300"
          onClick={() => {
            setCreateOpen(false)
            setCreateLogoFile(null)
            setCreateLogoPreview('')
          }}
          role="dialog"
          aria-modal="true"
          aria-label={t('Create workspace')}
        >
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md">
            <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[var(--color-surface)] p-8 shadow-2xl shadow-black/20 ring-1 ring-black/5 dark:ring-white/5">
              
              <div className="mb-6 flex flex-col items-center text-center">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
                  <LayoutGrid className="h-6 w-6" />
                </div>
                <h2 className="text-xl font-bold text-[var(--color-text-primary)] mb-1.5">
                  {t('Create a new workspace')}
                </h2>
                <p className="text-sm text-[var(--color-text-muted)]">
                  {t('This is where your marketing work lives.')}
                </p>
              </div>

              <div className="space-y-6">
                <Input
                  label={t('Workspace name')}
                  name="name"
                  value={createName}
                  onChange={(e) => setCreateName(e.target.value)}
                  placeholder={t('e.g. Acme Marketing')}
                  autoComplete="off"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      handleCreate()
                    }
                  }}
                />
                
                <div className="rounded-[1.25rem] border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/50 p-4 transition-colors hover:bg-[var(--color-surface-secondary)]">
                  <span className="mb-3 flex items-center justify-between text-sm font-medium text-[var(--color-text-primary)]">
                    {t('Workspace logo')}
                    <span className="rounded-full bg-[var(--color-border)]/50 px-2 py-0.5 text-[10px] uppercase tracking-wider text-[var(--color-text-muted)]">
                      {t('Optional')}
                    </span>
                  </span>
                  <div className="flex items-center gap-4">
                    <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[1rem] border-2 border-dashed border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm">
                      {createLogoPreview ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={createLogoPreview}
                          alt={t('Workspace logo preview')}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="text-xl font-bold text-[var(--color-primary)]">
                          {createName.charAt(0).toUpperCase() || 'M'}
                        </span>
                      )}
                    </div>
                    <input
                      ref={createLogoInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      aria-label={t('Upload workspace logo')}
                      onChange={(e) => handleCreateLogoChange(e.target.files?.[0] || null)}
                    />
                    <div className="flex flex-col gap-2">
                      <Button
                        variant="secondary"
                        className="h-9 px-4 text-xs font-medium rounded-full shadow-sm"
                        onClick={() => createLogoInputRef.current?.click()}
                      >
                        <Upload className="h-3.5 w-3.5 mr-1.5 rtl:ml-1.5 rtl:mr-0" />
                        {createLogoPreview ? t('Change logo') : t('Upload logo')}
                      </Button>
                      {createLogoPreview && (
                        <button
                          onClick={() => {
                            setCreateLogoFile(null)
                            setCreateLogoPreview('')
                          }}
                          className="inline-flex items-center gap-1.5 px-2 text-xs font-medium text-[var(--color-danger)] opacity-80 transition-opacity hover:opacity-100 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                          {t('Remove logo')}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-3 pt-4 sm:flex-row-reverse sm:items-center">
                  <Button 
                    className="w-full sm:w-auto sm:flex-1 rounded-full whitespace-nowrap" 
                    onClick={handleCreate} 
                    loading={creating}
                  >
                    {t('Create workspace')}
                  </Button>
                  <Button 
                    variant="secondary" 
                    className="w-full sm:w-auto sm:flex-1 rounded-full whitespace-nowrap bg-transparent shadow-none border-transparent hover:bg-[var(--color-surface-secondary)]" 
                    onClick={() => {
                      setCreateOpen(false)
                      setCreateLogoFile(null)
                      setCreateLogoPreview('')
                    }}
                  >
                    {t('Cancel')}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={t('Edit workspace')}
        >
          <div onClick={(e) => e.stopPropagation()} className="my-8 w-full max-w-lg">
            <Card className="w-full p-6">
              <h2 className="text-lg font-bold text-[var(--color-text-primary)] mb-1">
                {t('Edit workspace')}
              </h2>
              <p className="text-sm text-[var(--color-text-muted)] mb-5">
                {t('Manage branding, status and details.')}
              </p>

              <div className="space-y-5">
                <Input
                  label={t('Workspace name')}
                  name="name"
                  value={editForm.name}
                  onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                  autoComplete="off"
                  required
                />

                <div>
                  <label
                    htmlFor="workspace-description"
                    className="mb-1.5 block text-sm font-medium text-[var(--color-text-primary)]"
                  >
                    {t('Description')}
                  </label>
                  <textarea
                    id="workspace-description"
                    value={editForm.description}
                    onChange={(e) =>
                      setEditForm((f) => ({ ...f, description: e.target.value }))
                    }
                    placeholder={t('e.g. Marketing & Branding')}
                    rows={3}
                    className="w-full resize-none rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-3.5 py-2.5 text-sm text-[var(--color-text-primary)] outline-none transition-colors focus:border-[var(--color-primary)] placeholder:text-[var(--color-text-muted)]"
                  />
                </div>

                <div>
                  <span className="mb-2 block text-sm font-medium text-[var(--color-text-primary)]">
                    {t('Workspace logo')}
                  </span>
                  <div className="flex items-center gap-4">
                    <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)]">
                      {logoPreview ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={logoPreview}
                          alt={t('Workspace logo preview')}
                          className="h-full w-full rounded-[var(--radius-md)] object-cover"
                        />
                      ) : (
                        <span className="text-xl font-bold text-[var(--color-primary)]">
                          {editForm.name.charAt(0).toUpperCase() || 'M'}
                        </span>
                      )}
                    </div>
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      aria-label={t('Upload workspace logo')}
                      onChange={(e) => handleLogoChange(e.target.files?.[0] || null)}
                    />
                    <div className="flex flex-col gap-2">
                      <Button
                        variant="secondary"
                        className="px-3 py-2 text-xs"
                        onClick={() => logoInputRef.current?.click()}
                      >
                        <Upload className="h-3.5 w-3.5" />
                        {logoPreview ? t('Change logo') : t('Upload logo')}
                      </Button>
                      {logoPreview && (
                        <button
                          onClick={() => {
                            setLogoFile(null)
                            setLogoPreview('')
                            setRemoveLogo(true)
                          }}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-danger)] transition-opacity hover:opacity-80 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                          {t('Remove logo')}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div>
                  <span className="mb-2 block text-sm font-medium text-[var(--color-text-primary)]">
                    {t('Theme color')}
                  </span>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {THEME_COLORS.map((color) => (
                      <button
                        key={color.value}
                        onClick={() =>
                          setEditForm((f) => ({ ...f, theme_color: color.value }))
                        }
                        aria-label={`${t('Theme color')} ${t(color.label)}`}
                        aria-pressed={editForm.theme_color === color.value}
                        className="flex h-8 w-8 items-center justify-center rounded-full transition-transform duration-150 hover:scale-110 cursor-pointer"
                        style={{
                          backgroundColor: color.value,
                          boxShadow:
                            editForm.theme_color === color.value
                              ? `0 0 0 2px var(--color-page), 0 0 0 4px ${color.value}`
                              : 'none',
                        }}
                      >
                        {editForm.theme_color === color.value && (
                          <Check className="h-4 w-4 text-white" />
                        )}
                      </button>
                    ))}
                    <label className="group inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-dashed border-[var(--color-border)] px-3 py-1.5 text-xs font-medium text-[var(--color-text-muted)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]">
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{
                          backgroundColor: editForm.theme_color,
                          boxShadow: '0 0 0 1px rgba(255,255,255,0.25)',
                        }}
                      />
                      {t('Custom')}
                      <input
                        type="color"
                        value={editForm.theme_color}
                        onChange={(e) =>
                          setEditForm((f) => ({ ...f, theme_color: e.target.value }))
                        }
                        className="sr-only"
                        aria-label={t('Custom theme color')}
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <span className="mb-2 block text-sm font-medium text-[var(--color-text-primary)]">
                    {t('Status')}
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {STATUS_OPTIONS.map((option) => (
                      <button
                        key={option.value}
                        onClick={() =>
                          setEditForm((f) => ({ ...f, status: option.value }))
                        }
                        aria-pressed={editForm.status === option.value}
                        className={`rounded-[var(--radius-sm)] border px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${
                          editForm.status === option.value
                            ? 'border-[var(--color-primary)]/50 bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
                            : 'border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                        }`}
                      >
                    {t(option.label)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <Button variant="secondary" className="flex-1" onClick={() => setEditing(null)}>
                    {t('Cancel')}
                  </Button>
                  <Button className="flex-1" onClick={handleSaveSettings} loading={saving}>
                    {t('Save changes')}
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black"
          onClick={() => {
            setDeleteTarget(null)
            setDeleteConfirm('')
          }}
          role="dialog"
          aria-modal="true"
          aria-label={t('Delete workspace')}
        >
          <div onClick={(e) => e.stopPropagation()}>
            <Card className="w-full max-w-md p-6">
              <div className="flex items-start gap-3.5 mb-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-danger)]/10">
                  <AlertTriangle className="h-5 w-5 text-[var(--color-danger)]" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[var(--color-text-primary)]">
                    {t('Delete workspace?')}
                  </h2>
                  <p className="mt-1 text-sm text-[var(--color-text-muted)]">
                    {t('You&apos;re about to move &quot;')}{deleteTarget.name}{t('&quot; to Trash. Deleted workspaces can be restored for 15 days before they are permanently removed.')}
                  </p>
                </div>
              </div>

              <div className="mb-4">
                <Input
                  label={t('Type "{name}" to confirm', { name: deleteTarget.name })}
                  name="delete-confirm"
                  value={deleteConfirm}
                  onChange={(e) => setDeleteConfirm(e.target.value)}
                  placeholder={deleteTarget.name}
                  autoComplete="off"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && deleteConfirm === deleteTarget.name) {
                      e.preventDefault()
                      handleDelete()
                    }
                  }}
                />
                {deleteConfirm && deleteConfirm !== deleteTarget.name && (
                  <p className="mt-1.5 text-xs text-[var(--color-danger)]">
                    {t('Workspace name doesn&apos;t match.')}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-3">
                <Button
                  variant="secondary"
                  className="flex-1"
                  onClick={() => {
                    setDeleteTarget(null)
                    setDeleteConfirm('')
                  }}
                >
                  {t('Cancel')}
                </Button>
                <Button
                  className="flex-1 bg-[var(--color-danger)] hover:bg-[var(--color-danger)]"
                  disabled={deleteConfirm !== deleteTarget.name}
                  loading={deleting}
                  onClick={handleDelete}
                >
                  <Trash2 className="h-4 w-4" />
                  {t('Move to Trash')}
                </Button>
              </div>
            </Card>
          </div>
        </div>
      )}

      {upgradeOpen && <UpgradeModal onClose={() => setUpgradeOpen(false)} />}
    </div>
  )
}