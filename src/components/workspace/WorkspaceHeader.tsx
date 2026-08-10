'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { Bell, Check, ChevronDown, LogOut, Menu, Moon, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'
import { signout } from '@/lib/actions/auth'
import { getWorkspaces } from '@/lib/actions/workspace'
import { workspaceModuleTitle } from '@/lib/workspace-modules'
import { useMounted } from '@/lib/hooks/useMounted'
import { ROLE_LABELS } from '@/types/roles'
import type { WorkspaceRole } from '@/types/roles'
import type { ShellWorkspace } from './WorkspaceSidebar'

export interface ShellUser {
  name: string
  email: string | null
  avatarUrl: string | null
}

interface WorkspaceOption {
  id: string
  name: string
  logoUrl: string | null
  themeColor: string | null
}

function WorkspaceInitial({ name, themeColor }: { name: string; themeColor: string | null }) {
  return (
    <span
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-md)] text-[11px] font-bold text-white"
      style={{ backgroundColor: themeColor || 'var(--color-primary)' }}
    >
      {name.charAt(0).toUpperCase()}
    </span>
  )
}

export function WorkspaceHeader({
  workspace,
  user,
  role,
  onMenuToggle,
}: {
  workspace: ShellWorkspace
  user: ShellUser
  role?: WorkspaceRole | null
  onMenuToggle: () => void
}) {
  const pathname = usePathname()
  const [workspaceOpen, setWorkspaceOpen] = useState(false)
  const [userOpen, setUserOpen] = useState(false)
  const [workspaces, setWorkspaces] = useState<WorkspaceOption[]>([])
  const ref = useRef<HTMLDivElement>(null)
  const userRef = useRef<HTMLDivElement>(null)
  const mounted = useMounted()
  const { resolvedTheme, setTheme } = useTheme()

  useEffect(() => {
    if (!workspaceOpen && !userOpen) return
    const onPointerDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setWorkspaceOpen(false)
      if (userRef.current && !userRef.current.contains(e.target as Node)) setUserOpen(false)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setWorkspaceOpen(false)
        setUserOpen(false)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [workspaceOpen, userOpen])

  useEffect(() => {
    getWorkspaces()
      .then((list) =>
        setWorkspaces(
          (list || []).map((w) => ({
            id: w.id,
            name: w.name,
            logoUrl: w.logo_url,
            themeColor: w.theme_color,
          })),
        ),
      )
      .catch(() => {})
  }, [])

  const segments = pathname.split('/').filter(Boolean)
  const rest = segments[2] ?? ''
  const moduleSegment = rest.split('/')[0]
  const pageTitle = workspaceModuleTitle(moduleSegment)
  const isContentDetail = rest.startsWith('content/')
  const isContentNew = rest === 'content/new'

  const initials = user.name
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join('')
    .toUpperCase()

  const handleSignOut = async () => {
    await signout()
    window.location.href = '/login'
  }

  const roleLabel = role ? (ROLE_LABELS[role] ?? role) : null

  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b border-[var(--color-border)] bg-[var(--color-surface)] px-4 md:px-5">
      <button
        onClick={onMenuToggle}
        className="cursor-pointer rounded-[var(--radius-md)] p-2 text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)] lg:hidden"
        aria-label="Toggle workspace menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div ref={ref} className="relative flex min-w-0 items-center gap-2">
        <button
          onClick={() => setWorkspaceOpen((v) => !v)}
          className="flex max-w-[220px] cursor-pointer items-center gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] py-1.5 pl-1.5 pr-2.5 transition-colors hover:bg-[var(--color-surface-hover)]"
          aria-haspopup="menu"
          aria-expanded={workspaceOpen}
          aria-label="Switch workspace"
        >
          {workspace.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={workspace.logoUrl}
              alt={workspace.name}
              className="h-7 w-7 shrink-0 rounded-[var(--radius-md)] object-cover"
            />
          ) : (
            <WorkspaceInitial name={workspace.name} themeColor={workspace.themeColor} />
          )}
          <span className="truncate text-sm font-semibold text-[var(--color-text-primary)]">
            {workspace.name}
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 text-[var(--color-text-muted)]" />
        </button>

        {workspaceOpen && (
          <div className="absolute left-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] py-1.5 shadow-[var(--shadow-lg)]">
            <p className="px-3 pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--color-text-muted)]">
              Workspaces
            </p>
            {workspaces.map((w) => {
              const active = w.id === workspace.id
              return (
                <Link
                  key={w.id}
                  href={`/workspace/${w.id}/dashboard`}
                  onClick={() => setWorkspaceOpen(false)}
                  className={`flex items-center gap-2.5 px-3 py-2 text-sm transition-colors ${
                    active
                      ? 'bg-[var(--color-primary-light)] font-medium text-[var(--color-primary)]'
                      : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  {w.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={w.logoUrl}
                      alt=""
                      className="h-6 w-6 shrink-0 rounded-[var(--radius-md)] object-cover"
                    />
                  ) : (
                    <WorkspaceInitial name={w.name} themeColor={w.themeColor} />
                  )}
                  <span className="flex-1 truncate">{w.name}</span>
                  {active && <Check className="h-4 w-4 shrink-0" />}
                </Link>
              )
            })}
            {workspaces.length === 0 && (
              <p className="px-3 py-2 text-xs text-[var(--color-text-muted)]">No other workspaces.</p>
            )}
            <div className="mx-3 my-1.5 border-t border-[var(--color-border)]" />
            <Link
              href="/workspace"
              onClick={() => setWorkspaceOpen(false)}
              className="block px-3 py-2 text-sm font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]"
            >
              All workspaces
            </Link>
          </div>
        )}
      </div>

      <div className="mx-1 hidden h-5 w-px bg-[var(--color-border)] sm:block" />

      <nav className="hidden min-w-0 items-center gap-1.5 text-sm sm:flex" aria-label="Breadcrumb">
        {rest.startsWith('content') ? (
          <>
            <Link
              href={`/workspace/${workspace.id}/content`}
              className="truncate font-semibold text-[var(--color-primary)] transition-opacity hover:opacity-80"
            >
              Content
            </Link>
            {isContentNew || isContentDetail ? (
              <>
                <span className="text-[var(--color-text-muted)]">/</span>
                <span className="font-semibold text-[var(--color-text-primary)]">New Post</span>
              </>
            ) : null}
            {isContentDetail && (
              <>
                <span className="text-[var(--color-text-muted)]">/</span>
                <span className="font-semibold text-amber-500 dark:text-amber-400">Draft</span>
              </>
            )}
          </>
        ) : (
          <span className="truncate font-medium text-[var(--color-text-muted)]">{pageTitle}</span>
        )}
      </nav>

      <div className="ml-auto flex shrink-0 items-center gap-2">
        <button
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)]"
          aria-label="Notifications (coming soon)"
          title="Notifications"
        >
          <Bell className="h-4 w-4" />
        </button>

        <button
          onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)]"
          aria-label="Toggle theme"
        >
          {mounted && (resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />)}
        </button>

        {/* FUTURE FEATURE: i18n — wire this button to the locale switcher once translations are added */}
        <button
          className="hidden h-9 cursor-pointer items-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-3 text-sm font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)] md:flex"
          aria-label="Switch to Arabic (coming soon)"
        >
          العربية
        </button>

        <div ref={userRef} className="relative flex shrink-0 items-center">
          <button
            onClick={() => setUserOpen((v) => !v)}
            className="flex cursor-pointer items-center gap-2.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-secondary)] py-1 pl-1 pr-3 transition-colors hover:bg-[var(--color-surface-hover)]"
            aria-haspopup="menu"
            aria-expanded={userOpen}
          >
            {user.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.avatarUrl}
                alt={user.name}
                className="h-7 w-7 rounded-full object-cover"
              />
            ) : (
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--color-primary)] text-xs font-bold text-white">
                {initials}
              </span>
            )}
            <span className="hidden flex-col items-start leading-tight sm:flex">
              <span className="max-w-[140px] truncate text-xs font-semibold text-[var(--color-text-primary)]">
                {user.name}
              </span>
              {roleLabel && (
                <span className="text-[10px] capitalize text-[var(--color-text-muted)]">{roleLabel}</span>
              )}
            </span>
          </button>

          {userOpen && (
            <div className="absolute right-0 top-full z-50 mt-2 w-56 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-2 shadow-[var(--shadow-lg)]">
              <div className="px-2 py-2">
                <p className="truncate text-sm font-semibold text-[var(--color-text-primary)]">
                  {user.name}
                </p>
                {roleLabel && (
                  <p className="mt-0.5 text-[11px] font-medium capitalize text-[var(--color-primary)]">
                    {roleLabel}
                  </p>
                )}
                {user.email && (
                  <p className="mt-0.5 truncate text-xs text-[var(--color-text-muted)]">{user.email}</p>
                )}
              </div>
              <div className="my-1 border-t border-[var(--color-border)]" />
              <button
                onClick={handleSignOut}
                className="flex w-full cursor-pointer items-center gap-2 rounded-[var(--radius-md)] px-2 py-2 text-sm font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-danger)]"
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
