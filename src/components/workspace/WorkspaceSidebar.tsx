'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, X, LayoutDashboard, Building2 } from 'lucide-react'
import { useStoredState } from '@/lib/hooks/useStoredState'
import { canSeeWorkspacesDirectory, getWorkspaceNavGroups } from '@/lib/navigation'
import type { WorkspaceRole } from '@/types/roles'
import { useI18n } from '@/components/I18nProvider'


export interface ShellWorkspace {
  id: string
  name: string
  logoUrl: string | null
  themeColor: string | null
  status: 'active' | 'paused' | 'archived' | 'suspended'
}

const SIDEBAR_COLLAPSED_KEY = 'marketos:ws-shell-collapsed'

function WorkspaceLogo({ workspace }: { workspace: ShellWorkspace }) {
  const accent = workspace.themeColor || 'var(--color-primary)'
  if (workspace.logoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={workspace.logoUrl}
        alt={workspace.name}
        className="h-8 w-8 shrink-0 rounded-[var(--radius-md)] object-cover"
      />
    )
  }
  return (
    <div
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] text-sm font-bold text-white"
      style={{ backgroundColor: accent }}
    >
      {workspace.name.charAt(0).toUpperCase()}
    </div>
  )
}

export function WorkspaceSidebar({
  workspace,
  role,
  mobileOpen,
  onClose,
}: {
  workspace: ShellWorkspace
  role?: WorkspaceRole | null
  mobileOpen: boolean
  onClose: () => void
}) {
  const { t } = useI18n()
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useStoredState<boolean>(
    SIDEBAR_COLLAPSED_KEY,
    false,
    (value) => (typeof value === 'boolean' ? value : false),
  )

  const navGroups = getWorkspaceNavGroups(role)
  const showWorkspacesDirectory = canSeeWorkspacesDirectory(role)

  const isActive = (href: string) => {
    if (href.startsWith('/')) return pathname === href
    const full = `/workspace/${workspace.id}/${href}`
    return href === 'dashboard'
      ? pathname === full || pathname === `/workspace/${workspace.id}`
      : pathname === full || pathname.startsWith(`${full}/`)
  }

  const resolveHref = (href: string) =>
    href.startsWith('/') ? href : `/workspace/${workspace.id}/${href}`

  const sidebarContent = (
    <div className="flex h-full flex-col overflow-y-auto overflow-x-hidden">
      <div
        className={`flex items-center gap-3 py-3 ${
          collapsed ? 'lg:justify-center lg:px-0' : 'px-4'
        }`}
      >
        <Link
          href={`/workspace/${workspace.id}/dashboard`}
          onClick={onClose}
          className="flex items-center gap-3"
          aria-label={t('{name} dashboard', { name: workspace.name })}
        >
          <WorkspaceLogo workspace={workspace} />
          <span
            className={`text-sm font-semibold text-[var(--color-text-primary)] ${
              collapsed ? 'lg:hidden' : ''
            }`}
          >
            {workspace.name}
          </span>
        </Link>
      </div>

      <nav className="min-h-0 flex-1 px-3 pb-3">
        {navGroups.map((group, groupIndex) => (
          <div key={group.label} className={groupIndex > 0 ? 'mt-2.5 border-t border-[var(--color-border)]/60 pt-2.5' : ''}>
            <p
              className={`px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--color-text-muted)] ${
                collapsed ? 'lg:hidden' : ''
              }`}
            >
              {t(group.label)}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon
                const active = isActive(item.href)
                return (
                  <Link
                    key={item.href}
                    href={resolveHref(item.href)}
                    prefetch={true}
                    onClick={onClose}
                    title={collapsed ? t(item.label) : undefined}
                    className={`group/item relative flex items-center gap-2.5 rounded-[var(--radius-md)] px-2.5 py-2 text-[13px] font-medium transition-all duration-150 lg:py-1.5 ${
                      collapsed ? 'lg:justify-center lg:px-0' : ''
                    } ${
                      active
                        ? 'bg-[var(--color-primary-light)] text-[var(--color-primary)]'
                        : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]'
                    }`}
                  >
                    {active && (
                      <span className="absolute -start-3 top-1/2 hidden h-4 w-[3px] -translate-y-1/2 rounded-full bg-[var(--color-primary)] lg:block" />
                    )}
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={2} />
                    <span className={collapsed ? 'lg:hidden' : ''}>{t(item.label)}</span>
                  </Link>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-3 py-2">
        {showWorkspacesDirectory && (
          <>
            <Link
              href="/workspace/overview"
              onClick={onClose}
              title={collapsed ? t('Agency dashboard') : undefined}
              className={`flex items-center gap-2.5 rounded-[var(--radius-md)] px-2.5 py-1.5 text-[13px] font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)] transition-all duration-150 ${
                collapsed ? 'lg:justify-center lg:px-0' : ''
              }`}
            >
              <Building2 className="h-4 w-4 shrink-0" />
              <span className={collapsed ? 'lg:hidden' : ''}>{t('Agency dashboard')}</span>
            </Link>
            <Link
              href="/workspace"
              onClick={onClose}
              title={collapsed ? t('All workspaces') : undefined}
              className={`flex items-center gap-2.5 rounded-[var(--radius-md)] px-2.5 py-1.5 text-[13px] font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)] transition-all duration-150 ${
                collapsed ? 'lg:justify-center lg:px-0' : ''
              }`}
            >
              <LayoutDashboard className="h-4 w-4 shrink-0" />
              <span className={collapsed ? 'lg:hidden' : ''}>{t('All workspaces')}</span>
            </Link>
          </>
        )}
        <button
          onClick={() => setCollapsed((c) => !c)}
          title={collapsed ? t('Expand sidebar') : t('Collapse sidebar')}
          className={`hidden lg:flex w-full items-center gap-2.5 rounded-[var(--radius-md)] px-2.5 py-1.5 text-[13px] font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)] transition-all duration-150 cursor-pointer ${
            collapsed ? 'lg:justify-center lg:px-0' : ''
          }`}
        >
          {collapsed ? (
            <Menu className="h-4 w-4 shrink-0" />
          ) : (
            <X className="h-4 w-4 shrink-0" />
          )}
          <span className={collapsed ? 'lg:hidden' : ''}>
            {collapsed ? t('Expand') : t('Collapse')}
          </span>
        </button>
      </div>
    </div>
  )

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-[2px] lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <aside
        role="dialog"
        aria-modal="true"
        aria-hidden={!mobileOpen}
        className={`fixed inset-y-0 start-0 z-40 w-64 -translate-x-full rtl:translate-x-full border-e border-[var(--color-border)] bg-[var(--color-surface-secondary)] shadow-[var(--shadow-xl)] transition-transform duration-200 lg:hidden ${
          mobileOpen ? 'translate-x-0 rtl:translate-x-0' : ''
        }`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t('Close menu')}
          className="absolute end-2 top-2.5 z-10 flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)]"
        >
          <X className="h-4 w-4" />
        </button>
        {sidebarContent}
      </aside>

      <aside
        className={`hidden lg:flex flex-col shrink-0 border-e border-[var(--color-border)] bg-[var(--color-surface-secondary)] transition-[width] duration-200 ease-out ${
          collapsed ? 'lg:w-[4.5rem]' : 'lg:w-64'
        }`}
      >
        {sidebarContent}
      </aside>
    </>
  )
}