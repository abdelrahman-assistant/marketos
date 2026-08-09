'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTheme } from 'next-themes'
import { useEffect, useState } from 'react'
import {
  LayoutDashboard,
  PenSquare,
  Calendar,
  Target,
  Settings,
  Sun,
  Moon,
  LogOut,
  Menu,
  X,
  ClipboardList,
  Layers,
  Image,
  CreditCard,
  PanelRightClose,
  PanelRightOpen,
  ShieldCheck,
  Bell,
  BarChart3,
} from 'lucide-react'
import { signout } from '@/lib/actions/auth'
import { useMounted } from '@/lib/hooks/useMounted'
import { useStoredState } from '@/lib/hooks/useStoredState'
import type { WorkspaceRole } from '@/types/roles'

const SIDEBAR_COLLAPSED_KEY = 'marktos:sidebar-collapsed'
const SIDEBAR_EXPANDED_WIDTH = '16rem'
const SIDEBAR_RAIL_WIDTH = '4rem'

const allNavItems = [
  { href: '/workspace', label: 'Workspaces', icon: LayoutDashboard },
  { href: '/swot', label: 'SWOT', icon: Layers },
  { href: '/content', label: 'Content', icon: PenSquare },
  { href: '/calendar', label: 'Calendar', icon: Calendar },
  { href: '/strategy', label: 'Strategy', icon: Target },
  { href: '/planning', label: 'Planning', icon: ClipboardList },
  { href: '/media', label: 'Media', icon: Image },
  { href: '/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/plans', label: 'Plans', icon: CreditCard },
  { href: '/settings', label: 'Settings', icon: Settings },
  { href: '/notifications', label: 'Notifications', icon: Bell },
  { href: '/admin', label: 'Admin', icon: ShieldCheck },
]

// Employee members see limited navigation
const employeeNavItems = [
  { href: '/workspace', label: 'Workspaces', icon: LayoutDashboard },
  { href: '/content', label: 'Content', icon: PenSquare },
  { href: '/calendar', label: 'Calendar', icon: Calendar },
]

interface SidebarProps {
  workspaceName?: string
  role?: WorkspaceRole | null
  isAdmin?: boolean
  unreadNotifications?: number
}

export function Sidebar({ workspaceName = 'MarketOS', role, isAdmin = false, unreadNotifications = 0 }: SidebarProps) {
  const pathname = usePathname()
  const { resolvedTheme, setTheme } = useTheme()
  const mounted = useMounted()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsed, setCollapsed] = useStoredState<boolean>(
    SIDEBAR_COLLAPSED_KEY,
    false,
    (value) => (typeof value === 'boolean' ? value : false),
  )

  // Drive the shared --sidebar-width token so <main> padding follows
  useEffect(() => {
    window.document.documentElement.style.setProperty(
      '--sidebar-width',
      collapsed ? SIDEBAR_RAIL_WIDTH : SIDEBAR_EXPANDED_WIDTH,
    )
  }, [collapsed])

  const navItems = role === 'employee' ? employeeNavItems : allNavItems.filter(item => item.href !== '/admin' || isAdmin)

  const isActive = (href: string) => href === '/' ? pathname === '/' : pathname.startsWith(href)

  const handleSignout = async () => {
    await signout()
    window.location.href = '/login'
  }

  const toggleCollapsed = () => setCollapsed((c) => !c)

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className={`flex items-center gap-3 py-6 ${collapsed ? 'lg:justify-center lg:px-0' : 'px-6'}`}>
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-white text-sm font-bold">
          M
        </div>
        <span className={`text-sm font-semibold text-[var(--color-text-primary)] ${collapsed ? 'lg:hidden' : ''}`}>
          {workspaceName}
        </span>
      </div>

      <nav className="flex-1 space-y-1 px-3">
        {navItems.map((item) => {
          const Icon = item.icon
          const active = isActive(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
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
              {item.href === '/notifications' && unreadNotifications > 0 && (
                <span
                  className={`ml-auto rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                    active ? 'bg-white/25 text-white' : 'bg-[var(--color-primary)] text-white'
                  } ${collapsed ? 'lg:hidden' : ''}`}
                >
                  {unreadNotifications > 99 ? '99+' : unreadNotifications}
                </span>
              )}
            </Link>
          )
        })}
      </nav>

      <div className="border-t border-[var(--color-border)] px-3 py-3 space-y-1">
        <button
          onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
          title="Toggle theme"
          className={`flex w-full items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-all duration-150 cursor-pointer ${
            collapsed ? 'lg:justify-center lg:px-0' : ''
          }`}
        >
          {mounted && resolvedTheme === 'dark' ? (
            <Sun className="h-5 w-5 shrink-0" />
          ) : (
            <Moon className="h-5 w-5 shrink-0" />
          )}
          <span className={collapsed ? 'lg:hidden' : ''}>
            {mounted && resolvedTheme === 'dark' ? 'Light mode' : 'Dark mode'}
          </span>
        </button>

        <button
          onClick={handleSignout}
          title="Sign out"
          className={`flex w-full items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-danger)] transition-all duration-150 cursor-pointer ${
            collapsed ? 'lg:justify-center lg:px-0' : ''
          }`}
        >
          <LogOut className="h-5 w-5 shrink-0" />
          <span className={collapsed ? 'lg:hidden' : ''}>Sign out</span>
        </button>

        <button
          onClick={toggleCollapsed}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className={`hidden lg:flex w-full items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-all duration-150 cursor-pointer ${
            collapsed ? 'lg:justify-center lg:px-0' : ''
          }`}
        >
          {collapsed ? <PanelRightOpen className="h-5 w-5 shrink-0" /> : <PanelRightClose className="h-5 w-5 shrink-0" />}
          <span className={collapsed ? 'lg:hidden' : ''}>{collapsed ? 'Expand' : 'Collapse'}</span>
        </button>
      </div>
    </div>
  )

  return (
    <>
      <div className="fixed top-0 left-0 right-0 z-40 flex h-14 items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-surface)] px-4 lg:hidden">
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="cursor-pointer text-[var(--color-text-secondary)]"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
        <span className="text-sm font-semibold text-[var(--color-text-primary)]">
          {workspaceName}
        </span>
        <div className="w-5" />
      </div>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/30 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`fixed top-14 left-0 z-30 h-[calc(100vh-3.5rem)] w-64 bg-[var(--color-surface-secondary)] border-r border-[var(--color-border)] transition-transform duration-200 lg:hidden ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {sidebarContent}
      </aside>

      <aside className="hidden lg:flex lg:w-[var(--sidebar-width)] lg:flex-col lg:fixed lg:inset-y-0 border-r border-[var(--color-border)] bg-[var(--color-surface-secondary)] transition-[width] duration-200 ease-out">
        {sidebarContent}
      </aside>
    </>
  )
}
