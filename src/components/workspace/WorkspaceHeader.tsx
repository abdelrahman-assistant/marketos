'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { Moon, LogOut, Menu, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'
import { signout } from '@/lib/actions/auth'
import { workspaceModuleTitle } from '@/lib/workspace-modules'
import { useMounted } from '@/lib/hooks/useMounted'
import type { ShellWorkspace } from './WorkspaceSidebar'

export interface ShellUser {
  name: string
  email: string | null
  avatarUrl: string | null
}

export function WorkspaceHeader({
  workspace,
  user,
  onMenuToggle,
}: {
  workspace: ShellWorkspace
  user: ShellUser
  onMenuToggle: () => void
}) {
  const pathname = usePathname()
  const [userOpen, setUserOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const mounted = useMounted()
  const { resolvedTheme, setTheme } = useTheme()

  useEffect(() => {
    if (!userOpen) return
    const onPointerDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setUserOpen(false)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setUserOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [userOpen])

  const segments = pathname.split('/').filter(Boolean)
  const moduleSegment = segments[2] ?? 'dashboard'
  const pageTitle = workspaceModuleTitle(moduleSegment)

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
    <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-[var(--color-border)] bg-[var(--color-surface)] px-4 md:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          onClick={onMenuToggle}
          className="cursor-pointer text-[var(--color-text-secondary)] lg:hidden"
          aria-label="Toggle workspace menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex min-w-0 items-baseline gap-2">
          <Link
            href={`/workspace/${workspace.id}/dashboard`}
            className="truncate text-sm font-semibold text-[var(--color-text-primary)] hover:text-[var(--color-primary)]"
          >
            {workspace.name}
          </Link>
          <span className="hidden text-[var(--color-text-muted)] sm:inline">/</span>
          <span className="hidden truncate text-sm font-medium text-[var(--color-text-muted)] sm:inline">
            {pageTitle}
          </span>
        </div>
      </div>

      <div ref={ref} className="relative flex shrink-0 items-center gap-3">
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
          <span className="hidden text-xs font-semibold text-[var(--color-text-primary)] sm:block">
            {user.name}
          </span>
        </button>

        {userOpen && (
          <div className="absolute right-0 top-full z-50 mt-2 w-56 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-2 shadow-[var(--shadow-lg)]">
            <div className="px-2 py-2">
              <p className="truncate text-sm font-semibold text-[var(--color-text-primary)]">
                {user.name}
              </p>
              {user.email && (
                <p className="truncate text-xs text-[var(--color-text-muted)]">{user.email}</p>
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
    </header>
  )
}