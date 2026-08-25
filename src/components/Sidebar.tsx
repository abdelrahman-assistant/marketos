'use client'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { useTheme } from 'next-themes'
import { useEffect, useState } from 'react'
import { Sun, Moon, LogOut, Menu, X, PanelRightClose, PanelRightOpen } from 'lucide-react'
import { signout } from '@/lib/actions/auth'
import { useMounted } from '@/lib/hooks/useMounted'
import { useStoredState } from '@/lib/hooks/useStoredState'
import { getGlobalNavItems } from '@/lib/navigation'
import { useI18n } from '@/components/I18nProvider'
import { LanguageToggle } from '@/components/marketing/LanguageToggle'
import type { TranslationKey } from '@/lib/i18n/dictionary'
import type { WorkspaceRole } from '@/types/roles'

const SIDEBAR_COLLAPSED_KEY = 'marktos:sidebar-collapsed'
const SIDEBAR_EXPANDED_WIDTH = '16rem'
const SIDEBAR_RAIL_WIDTH = '4rem'

const NAV_LABEL_KEYS: Record<string, TranslationKey> = {
  '/workspace': 'nav.workspaces',
  '/swot': 'nav.swot',
  '/content': 'nav.content',
  '/calendar': 'nav.calendar',
  '/strategy': 'nav.strategy',
  '/planning': 'nav.planning',
  '/media': 'nav.media',
  '/analytics': 'nav.analytics',
  '/plans': 'nav.plans',
  '/settings': 'nav.settings',
  '/notifications': 'nav.notifications',
  '/admin': 'nav.admin',
}

interface SidebarProps {
  workspaceName?: string
  role?: WorkspaceRole | null
  isAdmin?: boolean
  unreadNotifications?: number
}

export function Sidebar({ workspaceName = 'PortfolioHub', role, isAdmin = false, unreadNotifications = 0 }: SidebarProps) {
  const pathname = usePathname()
  const { resolvedTheme, setTheme } = useTheme()
  const mounted = useMounted()
  const { t } = useI18n()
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

  const navItems = getGlobalNavItems(role, { platformAdmin: isAdmin })

  const isActive = (href: string) => href === '/' ? pathname === '/' : pathname.startsWith(href)

  const handleSignout = async () => {
    await signout()
    window.location.href = '/login'
  }

  const toggleCollapsed = () => setCollapsed((c) => !c)

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className={`flex items-center gap-3 py-6 ${collapsed ? 'lg:justify-center lg:px-0' : 'px-6'}`}>
        <Image
          src="/logo-mark.png"
          alt="PortfolioHub"
          width={32}
          height={32}
          className="h-8 w-8 shrink-0 rounded-[var(--radius-md)]"
        />
        <span className={`text-sm font-semibold text-[var(--color-text-primary)] ${collapsed ? 'lg:hidden' : ''}`}>
          {workspaceName}
        </span>
      </div>

      <nav className="flex-1 space-y-1 px-3">
        {navItems.map((item) => {
          const Icon = item.icon
          const active = isActive(item.href)
          const labelKey = NAV_LABEL_KEYS[item.href]
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              title={collapsed ? labelKey ? t(labelKey) : item.label : undefined}
              className={`flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                collapsed ? 'lg:justify-center lg:px-0' : ''
              } ${
                active
                  ? 'bg-[var(--color-primary)] text-white'
                  : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className={collapsed ? 'lg:hidden' : ''}>{labelKey ? t(labelKey) : item.label}</span>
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
        {collapsed ? (
          <LanguageToggle className="w-full justify-center lg:px-0" />
        ) : (
          <LanguageToggle className="w-full justify-start" />
        )}

        <button
          onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
          title={t('sidebar.toggleTheme')}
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
            {mounted && resolvedTheme === 'dark' ? t('sidebar.lightMode') : t('sidebar.darkMode')}
          </span>
        </button>

        <button
          onClick={handleSignout}
          title={t('sidebar.signOut')}
          className={`flex w-full items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-danger)] transition-all duration-150 cursor-pointer ${
            collapsed ? 'lg:justify-center lg:px-0' : ''
          }`}
        >
          <LogOut className="h-5 w-5 shrink-0" />
          <span className={collapsed ? 'lg:hidden' : ''}>{t('sidebar.signOut')}</span>
        </button>

        <button
          onClick={toggleCollapsed}
          title={collapsed ? t('sidebar.expand') : t('sidebar.collapse')}
          className={`hidden lg:flex w-full items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-all duration-150 cursor-pointer ${
            collapsed ? 'lg:justify-center lg:px-0' : ''
          }`}
        >
          {collapsed ? <PanelRightOpen className="h-5 w-5 shrink-0" /> : <PanelRightClose className="h-5 w-5 shrink-0" />}
          <span className={collapsed ? 'lg:hidden' : ''}>{collapsed ? t('sidebar.expand') : t('sidebar.collapse')}</span>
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
          aria-label={t('Toggle menu')}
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
        className={`fixed top-14 left-0 rtl:left-auto rtl:right-0 z-30 h-[calc(100vh-3.5rem)] w-64 bg-[var(--color-surface-secondary)] border-r border-[var(--color-border)] rtl:border-l rtl:border-r-0 transition-transform duration-200 lg:hidden ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full rtl:translate-x-full'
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
