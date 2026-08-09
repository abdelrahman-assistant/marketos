'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  BarChart3,
  Calendar,
  ClipboardList,
  CreditCard,
  FileText,
  Image,
  LayoutDashboard,
  Layers,
  Menu,
  PenSquare,
  Settings,
  Target,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useStoredState } from '@/lib/hooks/useStoredState'

export interface ShellWorkspace {
  id: string
  name: string
  logoUrl: string | null
  themeColor: string | null
  status: 'active' | 'paused' | 'archived'
}

const SIDEBAR_COLLAPSED_KEY = 'marketos:ws-shell-collapsed'

interface NavItem {
  href: string
  label: string
  icon: LucideIcon
}

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: 'Work',
    items: [
      { href: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { href: 'tasks', label: 'Tasks', icon: ClipboardList },
      { href: 'content', label: 'Content', icon: PenSquare },
      { href: 'media', label: 'Media', icon: Image },
    ],
  },
  {
    label: 'Strategy',
    items: [
      { href: 'swot', label: 'SWOT', icon: Layers },
      { href: 'strategy', label: 'Strategy', icon: Target },
      { href: 'planning', label: 'Planning', icon: FileText },
    ],
  },
  {
    label: 'Calendar',
    items: [{ href: 'calendar', label: 'Marketing Calendar', icon: Calendar }],
  },
  {
    label: 'Insights',
    items: [
      { href: 'analytics', label: 'Analytics', icon: BarChart3 },
      { href: 'reports', label: 'Reports', icon: FileText },
    ],
  },
  {
    label: 'Team',
    items: [{ href: 'members', label: 'Members', icon: Users }],
  },
  {
    label: 'Settings',
    items: [
      { href: 'settings', label: 'Workspace Settings', icon: Settings },
      { href: 'settings/billing', label: 'Billing', icon: CreditCard },
    ],
  },
]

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
  mobileOpen,
  onClose,
}: {
  workspace: ShellWorkspace
  mobileOpen: boolean
  onClose: () => void
}) {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useStoredState<boolean>(
    SIDEBAR_COLLAPSED_KEY,
    false,
    (value) => (typeof value === 'boolean' ? value : false),
  )

  const isActive = (href: string) => {
    const full = `/workspace/${workspace.id}/${href}`
    return href === 'dashboard'
      ? pathname === full || pathname === `/workspace/${workspace.id}`
      : pathname === full || pathname.startsWith(`${full}/`)
  }

  const sidebarContent = (
    <div className="flex h-full flex-col overflow-y-auto">
      <div
        className={`flex items-center gap-3 py-5 ${
          collapsed ? 'lg:justify-center lg:px-0' : 'px-4'
        }`}
      >
        <Link
          href={`/workspace/${workspace.id}/dashboard`}
          onClick={onClose}
          className="flex items-center gap-3"
          aria-label={`${workspace.name} dashboard`}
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

      <nav className="flex-1 space-y-4 px-3 pb-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p
              className={`px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--color-text-muted)] ${
                collapsed ? 'lg:hidden' : ''
              }`}
            >
              {group.label}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon
                const active = isActive(item.href)
                return (
                  <Link
                    key={item.href}
                    href={`/workspace/${workspace.id}/${item.href}`}
                    onClick={onClose}
                    title={collapsed ? item.label : undefined}
                    className={`flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                      collapsed ? 'lg:justify-center lg:px-0' : ''
                    } ${
                      active
                        ? 'bg-[var(--color-primary)] text-white'
                        : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]'
                    }`}
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                    <span className={collapsed ? 'lg:hidden' : ''}>{item.label}</span>
                  </Link>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-3 py-3">
        <Link
          href="/workspace"
          onClick={onClose}
          title={collapsed ? 'All workspaces' : undefined}
          className={`flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)] transition-all duration-150 ${
            collapsed ? 'lg:justify-center lg:px-0' : ''
          }`}
        >
          <LayoutDashboard className="h-5 w-5 shrink-0" />
          <span className={collapsed ? 'lg:hidden' : ''}>All workspaces</span>
        </Link>
        <button
          onClick={() => setCollapsed((c) => !c)}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className={`hidden lg:flex w-full items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)] transition-all duration-150 cursor-pointer ${
            collapsed ? 'lg:justify-center lg:px-0' : ''
          }`}
        >
          {collapsed ? (
            <Menu className="h-5 w-5 shrink-0" />
          ) : (
            <X className="h-5 w-5 shrink-0" />
          )}
          <span className={collapsed ? 'lg:hidden' : ''}>
            {collapsed ? 'Expand' : 'Collapse'}
          </span>
        </button>
      </div>
    </div>
  )

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/30 lg:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 -translate-x-full bg-[var(--color-surface-secondary)] border-r border-[var(--color-border)] transition-transform duration-200 lg:hidden ${
          mobileOpen ? 'translate-x-0' : ''
        }`}
      >
        {sidebarContent}
      </aside>

      <aside
        className={`hidden lg:flex flex-col shrink-0 border-r border-[var(--color-border)] bg-[var(--color-surface-secondary)] transition-[width] duration-200 ease-out ${
          collapsed ? 'lg:w-[4.5rem]' : 'lg:w-64'
        }`}
      >
        {sidebarContent}
      </aside>
    </>
  )
}