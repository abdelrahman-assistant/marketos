'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTheme } from 'next-themes'
import { useState, useEffect } from 'react'
import {
  LayoutDashboard,
  BarChart3,
  Users,
  Building2,
  DollarSign,
  CreditCard,
  FileText,
  Send,
  Headphones,
  Cpu,
  HeartPulse,
  ScrollText,
  Flag,
  Settings,
  Sun,
  Moon,
  LogOut,
  Menu,
  X,
} from 'lucide-react'
import { signout } from '@/lib/actions/auth'

const navItems = [
  { href: '/owner', label: 'Overview', icon: LayoutDashboard },
  { href: '/owner/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/owner/users', label: 'Users', icon: Users },
  { href: '/owner/members', label: 'Members', icon: Users },
  { href: '/owner/workspaces', label: 'Workspaces', icon: Building2 },
  { href: '/owner/plans', label: 'Plans', icon: DollarSign },
  { href: '/owner/subscriptions', label: 'Subscriptions', icon: CreditCard },
  { href: '/owner/payments', label: 'Payments', icon: DollarSign },
  { href: '/owner/content', label: 'Content', icon: FileText },
  { href: '/owner/publishing', label: 'Publishing', icon: Send },
  { href: '/owner/support', label: 'Support', icon: Headphones },
  { href: '/owner/ai-usage', label: 'AI Usage', icon: Cpu },
  { href: '/owner/system-health', label: 'System Health', icon: HeartPulse },
  { href: '/owner/audit-logs', label: 'Audit Logs', icon: ScrollText },
  { href: '/owner/feature-flags', label: 'Feature Flags', icon: Flag },
  { href: '/owner/settings', label: 'Settings', icon: Settings },
]

export function OwnerSidebar() {
  const pathname = usePathname()
  const { theme, setTheme } = useTheme()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const isActive = (href: string) => pathname === href || (href !== '/owner' && pathname.startsWith(href))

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
        <div>
          <span className="text-sm font-semibold text-[var(--color-text-primary)]">MarketOS</span>
          <p className="text-[10px] text-[var(--color-text-muted)]">Platform Owner</p>
        </div>
      </div>

      <nav className="flex-1 space-y-0.5 px-3 overflow-y-auto scrollbar-thin">
        {navItems.map((item) => {
          const Icon = item.icon
          const active = isActive(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium transition-all duration-150 ${
                active
                  ? 'bg-[var(--color-primary)] text-white'
                  : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              <Icon className="h-4.5 w-4.5 shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          )
        })}
      </nav>

      <div className="border-t border-[var(--color-border)] px-3 py-3 space-y-1">
        <button
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="flex w-full items-center gap-3 rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-all duration-150 cursor-pointer"
        >
          {mounted && theme === 'dark' ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
          {mounted && theme === 'dark' ? 'Light mode' : 'Dark mode'}
        </button>

        <Link
          href="/"
          className="flex w-full items-center gap-3 rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-all duration-150"
        >
          <LayoutDashboard className="h-4.5 w-4.5" />
          Back to workspace
        </Link>

        <button
          onClick={handleSignout}
          className="flex w-full items-center gap-3 rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-danger)] transition-all duration-150 cursor-pointer"
        >
          <LogOut className="h-4.5 w-4.5" />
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
        <span className="text-sm font-semibold text-[var(--color-text-primary)]">MarketOS Admin</span>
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
