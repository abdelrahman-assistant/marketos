'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  BarChart3,
  Building2,
  CreditCard,
  Wallet,
  Settings,
  ScrollText,
  Plug,
  Sparkles,
  ArrowLeft,
  LogOut,
} from 'lucide-react'
import { signout } from '@/lib/actions/auth'
import { useI18n } from '@/components/I18nProvider'

const NAV_ITEMS = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/admin/workspaces', label: 'Workspaces', icon: Building2 },
  { href: '/admin/revenue', label: 'Revenue', icon: CreditCard },
  { href: '/admin/finance', label: 'Finance', icon: Wallet },
  { href: '/admin/publishing', label: 'Publishing', icon: Plug },
  { href: '/admin/ai', label: 'AI', icon: Sparkles },
  { href: '/admin/settings', label: 'Settings', icon: Settings },
  { href: '/admin/audit', label: 'Audit Log', icon: ScrollText },
] as const

export function AdminSidebar() {
  const pathname = usePathname()
  const { t } = useI18n()

  const handleSignout = async () => {
    await signout()
    // Hard navigation after signout is intentional: clears all client state. No basePath configured.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = '/login'
  }

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`)

  return (
    <>
      {/* Mobile Top Navigation */}
      <header className="flex flex-col border-b border-[var(--color-border)] bg-[var(--color-surface)] p-3 md:hidden">
        <div className="flex items-center justify-between pb-2">
          <Link
            href="/admin"
            className="flex items-center gap-2 text-sm font-bold text-[var(--color-text-primary)] rounded-[var(--radius-md)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
          >
            <span
              aria-hidden="true"
              className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-xs font-semibold text-white shadow-xs"
            >
              A
            </span>
            <span className="tracking-tight">{t('Admin')}</span>
          </Link>
          <div className="flex items-center gap-1">
            <Link
              href="/workspace"
              className="flex items-center gap-1.5 rounded-[var(--radius-sm)] px-2.5 py-1.5 text-xs font-medium text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
              aria-label={t('Back to App')}
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{t('Back to App')}</span>
            </Link>
            <button
              type="button"
              onClick={handleSignout}
              className="flex items-center gap-1.5 rounded-[var(--radius-sm)] px-2.5 py-1.5 text-xs font-medium text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-danger)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-danger)] cursor-pointer"
              aria-label={t('Log out')}
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{t('Log out')}</span>
            </button>
          </div>
        </div>

        <nav
          aria-label={t('Admin mobile pages')}
          className="flex items-center gap-1 overflow-x-auto pt-1 pb-0.5"
        >
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.href, 'exact' in item ? item.exact : false)
            const Icon = item.icon
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex shrink-0 items-center gap-1.5 rounded-[var(--radius-md)] px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                  active
                    ? 'bg-[var(--color-primary)]/10 text-[var(--color-primary)] font-semibold'
                    : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t(item.label)}</span>
              </Link>
            )
          })}
        </nav>
      </header>

      {/* Desktop Sidebar */}
      <aside
        aria-label={t('Admin navigation')}
        className="hidden w-64 shrink-0 flex-col border-e border-[var(--color-border)] bg-[var(--color-surface)] p-4 md:flex shadow-xs"
      >
        <Link
          href="/admin"
          className="mb-6 flex items-center gap-2.5 px-2 text-base font-bold text-[var(--color-text-primary)] rounded-[var(--radius-md)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
        >
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-white shadow-xs font-semibold"
          >
            A
          </span>
          <span className="tracking-tight">{t('Admin')}</span>
        </Link>

        <nav aria-label={t('Admin pages')} className="flex flex-1 flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.href, 'exact' in item ? item.exact : false)
            const Icon = item.icon
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                  active
                    ? 'bg-[var(--color-primary)]/10 text-[var(--color-primary)] font-semibold'
                    : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t(item.label)}</span>
              </Link>
            )
          })}
        </nav>

        <div className="space-y-1 pt-4 border-t border-[var(--color-border)]">
          <Link
            href="/workspace"
            className="flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t('Back to App')}</span>
          </Link>

          <button
            type="button"
            onClick={handleSignout}
            className="flex w-full items-center gap-3 rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-danger)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-danger)] cursor-pointer"
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t('Log out')}</span>
          </button>
        </div>
      </aside>
    </>
  )
}
