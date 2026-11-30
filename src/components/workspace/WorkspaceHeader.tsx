'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { useViewportClamp } from '@/lib/use-viewport-clamp'
import { Check, ChevronDown, Languages, LogOut, Menu, Moon, Settings, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'
import { signout } from '@/lib/actions/auth'
import { getWorkspaces } from '@/lib/actions/workspace'
import { workspaceModuleTitle } from '@/lib/workspace-modules'
import { useMounted } from '@/lib/hooks/useMounted'
import { ROLE_LABELS } from '@/types/roles'
import type { WorkspaceRole } from '@/types/roles'
import type { ShellWorkspace } from './WorkspaceSidebar'
import { useI18n } from '@/components/I18nProvider'
import { NotificationBell } from '@/components/NotificationBell'
import { AiAssistantButton } from './AiAssistantButton'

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
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-md)] text-[11px] font-bold text-white shadow-xs"
      style={{ backgroundColor: themeColor || 'var(--color-primary)' }}
    >
      {name ? name.charAt(0).toUpperCase() : 'W'}
    </span>
  )
}

export function WorkspaceHeader({
  workspace,
  user,
  role,
  unreadCount = 0,
  onMenuToggle = () => {},
  pageTitleOverride,
}: {
  workspace: ShellWorkspace
  user: ShellUser
  role?: WorkspaceRole | null
  unreadCount?: number
  onMenuToggle?: () => void
  pageTitleOverride?: string
}) {
  const { t, lang, setLang } = useI18n()
  const pathname = usePathname()
  const router = useRouter()
  const [workspaceOpen, setWorkspaceOpen] = useState(false)
  const [userOpen, setUserOpen] = useState(false)
  const [workspaces, setWorkspaces] = useState<WorkspaceOption[]>([])
  const ref = useRef<HTMLDivElement>(null)
  const userRef = useRef<HTMLDivElement>(null)
  const wsMenuRef = useRef<HTMLDivElement>(null)
  const userMenuRef = useRef<HTMLDivElement>(null)
  useViewportClamp(wsMenuRef, workspaceOpen)
  useViewportClamp(userMenuRef, userOpen)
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
    .toUpperCase() || 'U'

  const handleSignOut = async () => {
    await signout()
    // Hard navigation after signout is intentional: clears all client state. No basePath configured.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = '/login'
  }

  const roleLabel = role ? (ROLE_LABELS[role] ?? role) : null

  return (
    <header className="flex h-[56px] shrink-0 items-center justify-between border-b border-[var(--color-border)] dark:border-[rgba(255,255,255,0.12)] bg-[var(--color-surface-secondary)] px-3 sm:px-4 md:px-5">
      {/* ──────────────── Left Side ──────────────── */}
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        {/* Mobile menu hamburger toggle */}
        <button
          onClick={onMenuToggle}
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)] lg:hidden"
          aria-label={t('Toggle workspace menu')}
          title={t('Toggle workspace menu')}
        >
          <Menu className="h-4 w-4" />
        </button>

        {/* Workspace logo/icon + workspace name + dropdown chevron */}
        <div ref={ref} className="relative flex min-w-0 items-center gap-2">
          <button
            onClick={() => setWorkspaceOpen((v) => !v)}
            className="flex min-w-0 max-w-[132px] cursor-pointer items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] dark:border-[rgba(255,255,255,0.12)] bg-[var(--color-surface)] py-1.5 ps-1.5 pe-2 transition-colors hover:bg-[var(--color-surface-hover)] shadow-xs sm:max-w-[220px] sm:gap-2.5 sm:pe-2.5"
            aria-haspopup="menu"
            aria-expanded={workspaceOpen}
            aria-label={t('Switch workspace')}
          >
            {workspace.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={workspace.logoUrl}
                alt={workspace.name}
                className="h-6 w-6 shrink-0 rounded-[var(--radius-md)] object-cover sm:h-7 sm:w-7"
              />
            ) : (
              <span className="flex h-6 w-6 shrink-0 items-center justify-center sm:h-7 sm:w-7">
                <WorkspaceInitial name={workspace.name} themeColor={workspace.themeColor} />
              </span>
            )}
            <span className="truncate text-sm font-semibold text-[var(--color-text-primary)]">
              {workspace.name}
            </span>
            <ChevronDown className={`hidden h-4 w-4 shrink-0 text-[var(--color-text-muted)] transition-transform duration-150 sm:block ${workspaceOpen ? 'rotate-180' : ''}`} />
          </button>

          {workspaceOpen && (
            <div
              ref={wsMenuRef}
              role="menu"
              className="absolute start-0 top-full z-50 mt-2 w-64 max-w-[calc(100vw-1rem)] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] dark:border-[rgba(255,255,255,0.12)] bg-[var(--color-surface)] py-1.5 shadow-[var(--shadow-xl)] animate-in fade-in-0 zoom-in-95 duration-100"
            >
              <p className="px-3 pb-1.5 pt-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--color-text-muted)]">
                {t('Workspaces')}
              </p>
              <div className="max-h-60 overflow-y-auto">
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
              </div>
              {workspaces.length === 0 && (
                <p className="px-3 py-2 text-xs text-[var(--color-text-muted)]">{t('No other workspaces.')}</p>
              )}
              <div className="mx-3 my-1.5 border-t border-[var(--color-border)] dark:border-[rgba(255,255,255,0.12)]" />
              <Link
                href="/workspace/overview"
                onClick={() => setWorkspaceOpen(false)}
                className="block px-3 py-2 text-sm font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]"
              >
                {t('Agency dashboard')}
              </Link>
              <Link
                href="/workspace"
                onClick={() => setWorkspaceOpen(false)}
                className="block px-3 py-2 text-sm font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]"
              >
                {t('All workspaces')}
              </Link>
            </div>
          )}
        </div>

        {/* Separator (1px vertical line, subtle) */}
        <div className="hidden h-5 w-px bg-[var(--color-border)] dark:bg-[rgba(255,255,255,0.12)] sm:block" aria-hidden="true" />

        {/* Current page title */}
        <nav className="hidden min-w-0 items-center gap-1.5 text-sm sm:flex" aria-label={t('Breadcrumb')}>
          {rest.startsWith('content') ? (
            <>
              <Link
                href={`/workspace/${workspace.id}/content`}
                className="truncate font-semibold text-[var(--color-primary)] transition-opacity hover:opacity-80"
              >
                {t('Content')}
              </Link>
              {isContentNew || isContentDetail ? (
                <>
                  <span className="text-[var(--color-text-muted)]">/</span>
                  <span className="font-semibold text-[var(--color-text-primary)]">{t('New Post')}</span>
                </>
              ) : null}
              {isContentDetail && (
                <>
                  <span className="text-[var(--color-text-muted)]">/</span>
                  <span className="font-semibold text-amber-500 dark:text-amber-400">{t('Draft')}</span>
                </>
              )}
            </>
          ) : (
            <span className="truncate font-medium text-[var(--color-text-muted)]">
              {pageTitleOverride ? pageTitleOverride : t(pageTitle)}
            </span>
          )}
        </nav>
      </div>

      {/* ──────────────── Right Side ──────────────── */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <AiAssistantButton workspaceId={workspace.id} role={role} />

        {/* Dark/Light mode toggle: icon button, 36px circle, subtle border */}
        <button
          type="button"
          onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
          className="hidden h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--color-border)] dark:border-[rgba(255,255,255,0.12)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] shadow-xs transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)] sm:flex"
          aria-label={t('Toggle theme')}
          title={mounted ? (resolvedTheme === 'dark' ? t('Switch to light mode') : t('Switch to dark mode')) : t('Toggle theme')}
        >
          {mounted && (resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />)}
        </button>

        {/* Language toggle (عربي/EN): clean pill button, 36px height */}
        <button
          type="button"
          onClick={() => {
            setLang(lang === 'en' ? 'ar' : 'en')
            router.refresh()
          }}
          className="flex h-9 w-9 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[var(--color-border)] dark:border-[rgba(255,255,255,0.12)] bg-[var(--color-surface)] text-xs font-semibold text-[var(--color-text-primary)] shadow-xs transition-colors hover:bg-[var(--color-surface-hover)] sm:w-auto sm:px-3"
          title={t(lang === 'en' ? 'Arabic' : 'English')}
          aria-label={t('Switch language')}
        >
          <Languages className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
          <span className="hidden sm:inline">{lang === 'en' ? 'عربي' : 'EN'}</span>
        </button>

        {/* Separator */}
        <div className="h-5 w-px bg-[var(--color-border)] dark:bg-[rgba(255,255,255,0.12)]" aria-hidden="true" />

        <NotificationBell initialCount={unreadCount} />

        {/* User avatar button: circular, 36px, shows initials or photo */}
        <div ref={userRef} className="relative flex shrink-0 items-center">
          <button
            type="button"
            onClick={() => setUserOpen((v) => !v)}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--color-border)] dark:border-[rgba(255,255,255,0.12)] bg-[var(--color-surface)] shadow-xs transition-all hover:ring-2 hover:ring-[var(--color-primary)]/30 hover:border-[var(--color-primary)] overflow-hidden"
            aria-haspopup="menu"
            aria-expanded={userOpen}
            aria-label={user.name}
            title={user.name}
          >
            {user.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.avatarUrl}
                alt={user.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center bg-[var(--color-primary)] text-xs font-bold text-white">
                {initials}
              </span>
            )}
          </button>

          {/* User Dropdown Menu with solid background */}
          {userOpen && (
            <div ref={userMenuRef}
              role="menu"
              className="absolute end-0 top-full z-50 mt-2 w-60 max-w-[calc(100vw-1rem)] rounded-[var(--radius-lg)] border border-[var(--color-border)] dark:border-[rgba(255,255,255,0.12)] bg-[var(--color-surface)] p-2 shadow-[var(--shadow-xl)] animate-in fade-in-0 zoom-in-95 duration-100"
            >
              <div className="px-2.5 py-2">
                <p className="truncate text-sm font-bold text-[var(--color-text-primary)]">
                  {user.name}
                </p>
                {user.email && (
                  <p className="mt-0.5 truncate text-xs text-[var(--color-text-muted)]">
                    {user.email}
                  </p>
                )}
                {roleLabel && (
                  <span className="inline-flex items-center mt-2 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[var(--color-primary-light)] text-[var(--color-primary)] border border-[var(--color-primary)]/20">
                    {t(roleLabel)}
                  </span>
                )}
              </div>
              <div className="my-1.5 border-t border-[var(--color-border)] dark:border-[rgba(255,255,255,0.12)]" />
              <Link
                href={`/workspace/${workspace.id}/settings`}
                onClick={() => setUserOpen(false)}
                className="flex w-full cursor-pointer items-center gap-2 rounded-[var(--radius-md)] px-2.5 py-2 text-xs font-semibold text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]"
              >
                <Settings className="h-4 w-4" />
                <span>{t('Settings')}</span>
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                className="flex w-full cursor-pointer items-center gap-2 rounded-[var(--radius-md)] px-2.5 py-2 text-xs font-semibold text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-danger)]"
              >
                <LogOut className="h-4 w-4" />
                <span>{t('Sign out')}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
