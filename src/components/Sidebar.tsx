'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTheme } from 'next-themes'
import { useState } from 'react'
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
  Image,
  BarChart3,
  Shield,
  CreditCard,
} from 'lucide-react'
import { signout } from '@/lib/actions/auth'
import { useMounted } from '@/lib/hooks/useMounted'

const allNavItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/content', label: 'Content', icon: PenSquare },
  { href: '/calendar', label: 'Calendar', icon: Calendar },
  { href: '/strategy', label: 'Strategy', icon: Target },
  { href: '/planning', label: 'Planning', icon: ClipboardList },
  { href: '/media', label: 'Media', icon: Image },
  { href: '/insights', label: 'Insights', icon: BarChart3 },
  { href: '/plans', label: 'Plans', icon: CreditCard },
  { href: '/settings', label: 'Settings', icon: Settings },
]

const ownerNavItem = { href: '/owner', label: 'Admin Dashboard', icon: Shield }

// Viewers see limited navigation
const viewerNavItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/content', label: 'Content', icon: PenSquare },
  { href: '/calendar', label: 'Calendar', icon: Calendar },
  { href: '/insights', label: 'Insights', icon: BarChart3 },
]

interface SidebarProps {
  workspaceName?: string
  role?: 'owner' | 'editor' | 'viewer' | null
  isPlatformOwner?: boolean
}

export function Sidebar({ workspaceName = 'MarketOS', role, isPlatformOwner }: SidebarProps) {
  const pathname = usePathname()
  const { resolvedTheme, setTheme } = useTheme()
  const mounted = useMounted()
  const [mobileOpen, setMobileOpen] = useState(false)

  const navItems = role === 'viewer' ? viewerNavItems : allNavItems

  const isActive = (href: string) => href === '/' ? pathname === '/' : pathname.startsWith(href)

  const handleSignout = async () => {
    await signout()
    window.location.href = '/login'
  }

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-6 py-6">
        <div className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-white text-sm font-bold">
          M
        </div>
        <span className="text-sm font-semibold text-[var(--color-text-primary)]">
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
              className={`flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                active
                  ? 'bg-[var(--color-primary)] text-white'
                  : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              <Icon className="h-5 w-5" />
              {item.label}
            </Link>
          )
        })}
        {isPlatformOwner && (
          <>
            <div className="border-t border-[var(--color-border)] my-2" />
            <Link
              href={ownerNavItem.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                pathname.startsWith('/owner')
                  ? 'bg-[var(--color-primary)] text-white'
                  : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              <Shield className="h-5 w-5" />
              {ownerNavItem.label}
            </Link>
          </>
        )}
      </nav>

      <div className="border-t border-[var(--color-border)] px-3 py-3 space-y-1">
        <button
          onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
          className="flex w-full items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-all duration-150 cursor-pointer"
        >
          {mounted && resolvedTheme === 'dark' ? (
            <Sun className="h-5 w-5" />
          ) : (
            <Moon className="h-5 w-5" />
          )}
          {mounted && resolvedTheme === 'dark' ? 'Light mode' : 'Dark mode'}
        </button>

        <button
          onClick={handleSignout}
          className="flex w-full items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-danger)] transition-all duration-150 cursor-pointer"
        >
          <LogOut className="h-5 w-5" />
          Sign out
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

      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[var(--color-border)] bg-[var(--color-surface-secondary)]">
        {sidebarContent}
      </aside>
    </>
  )
}
