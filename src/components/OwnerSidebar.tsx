'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTheme } from 'next-themes'
import { useState } from 'react'
import {
  LayoutDashboard,
  Users,
  DollarSign,
  Settings,
  Send,
  BarChart3,
  LifeBuoy,
  ScrollText,
  Cpu,
  HeartPulse,
  FileText,
  Sun,
  Moon,
  LogOut,
  Menu,
  X,
  ChevronDown,
  ChevronRight,
} from 'lucide-react'
import { signout } from '@/lib/actions/auth'
import { useMounted } from '@/lib/hooks/useMounted'

interface NavItem {
  href: string
  label: string
  icon: React.ComponentType<{ className?: string }>
}

const controlCenter: NavItem[] = [
  { href: '/owner', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/owner/customers', label: 'Customers', icon: Users },
  { href: '/owner/billing', label: 'Billing', icon: DollarSign },
  { href: '/owner/settings', label: 'Settings', icon: Settings },
]

const futurePages: NavItem[] = [
  { href: '/owner/publishing', label: 'Publishing', icon: Send },
  { href: '/owner/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/owner/support', label: 'Support', icon: LifeBuoy },
  { href: '/owner/audit-logs', label: 'Audit Logs', icon: ScrollText },
  { href: '/owner/ai-usage', label: 'AI Usage', icon: Cpu },
  { href: '/owner/system-health', label: 'System Health', icon: HeartPulse },
  { href: '/owner/content', label: 'Content', icon: FileText },
]

export function OwnerSidebar() {
  const pathname = usePathname()
  const { resolvedTheme, setTheme } = useTheme()
  const mounted = useMounted()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [futureOpen, setFutureOpen] = useState(false)

  const isActive = (href: string) => pathname === href || (href !== '/owner' && pathname.startsWith(href))

  const handleSignout = async () => {
    await signout()
    window.location.href = '/login'
  }

  const renderItem = (item: NavItem) => {
    const Icon = item.icon
    const active = isActive(item.href)
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={() => setMobileOpen(false)}
        aria-current={active ? 'page' : undefined}
        aria-label={item.label}
        className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all duration-150 ${
          active
            ? 'bg-[var(--color-primary)] text-white shadow-[0_1px_4px_var(--color-primary)/25]'
            : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]'
        }`}
      >
        <Icon className="h-4.5 w-4.5 shrink-0" />
        <span className="truncate">{item.label}</span>
      </Link>
    )
  }

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-5 py-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-primary)]/70 text-white text-sm font-bold shadow-[0_2px_8px_var(--color-primary)/30]">
          M
        </div>
        <div>
          <span className="text-sm font-semibold text-[var(--color-text-primary)]">MarketOS</span>
          <p className="text-[10px] text-[var(--color-text-muted)] mt-0.5">Platform Owner</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto scrollbar-thin px-3 space-y-5">
        <div>
          <p className="text-[10px] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase px-2 mb-1.5">
            Control Center
          </p>
          <div className="space-y-0.5">{controlCenter.map(renderItem)}</div>
        </div>

        <div>
          <button
            onClick={() => setFutureOpen(!futureOpen)}
            aria-expanded={futureOpen}
            aria-label="Toggle Future Pages"
            className="flex w-full items-center gap-1.5 rounded-xl px-2 py-1.5 text-[10px] font-semibold tracking-wider text-[var(--color-text-muted)] uppercase hover:text-[var(--color-text-primary)] transition-colors cursor-pointer"
          >
            {futureOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
            Future Pages
          </button>
          {futureOpen && (
            <div className="space-y-0.5 mt-1.5 opacity-80">{futurePages.map(renderItem)}</div>
          )}
        </div>
      </nav>

      <div className="border-t border-[var(--color-border)]/60 px-3 py-3 space-y-1">
        <button
          onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-all duration-150 cursor-pointer"
        >
          {mounted ? (
            resolvedTheme === 'dark'
              ? <Sun className="h-4.5 w-4.5 shrink-0" />
              : <Moon className="h-4.5 w-4.5 shrink-0" />
          ) : <div className="h-4.5 w-4.5 shrink-0" />}
          {mounted ? (resolvedTheme === 'dark' ? 'Light mode' : 'Dark mode') : 'Dark mode'}
        </button>

        <Link
          href="/"
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-all duration-150"
        >
          <LayoutDashboard className="h-4.5 w-4.5 shrink-0" />
          Back to workspace
        </Link>

        <button
          onClick={handleSignout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-danger)] transition-all duration-150 cursor-pointer"
        >
          <LogOut className="h-4.5 w-4.5 shrink-0" />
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
        <span className="text-sm font-semibold text-[var(--color-text-primary)]">MarketOS</span>
        <div className="w-5" />
      </div>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/30 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className="fixed top-14 left-0 z-30 h-[calc(100vh-3.5rem)] w-64 bg-[var(--color-surface-secondary)] border-r border-[var(--color-border)] transition-all duration-200 lg:hidden translate-x-0"
        data-mobile={mobileOpen ? 'open' : 'closed'}
        style={{ transform: mobileOpen ? 'translateX(0)' : 'translateX(-100%)' }}
      >
        {sidebarContent}
      </aside>

      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[var(--color-border)] bg-[var(--color-surface-secondary)]">
        {sidebarContent}
      </aside>
    </>
  )
}
