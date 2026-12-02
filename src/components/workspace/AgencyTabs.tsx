'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useI18n } from '@/components/I18nProvider'

export function AgencyTabs({ maxWidth = 'max-w-6xl' }: { maxWidth?: string }) {
  const { t } = useI18n()
  const pathname = usePathname()
  const tabs = [
    { href: '/workspace/overview', label: t('Dashboard') },
    { href: '/workspace', label: t('Workspaces') },
    { href: '/workspace/planner', label: t('المخطط') },
    { href: '/workspace/tasks', label: t('All tasks') },
    { href: '/workspace/members', label: t('Members') },
    { href: '/settings', label: t('Settings') },
  ]
  return (
    <nav
      aria-label={t('Agency navigation')}
      className={`mx-auto flex w-full ${maxWidth} gap-1 overflow-x-auto px-4 sm:px-6 lg:px-8 [scrollbar-width:none]`}
    >
      {tabs.map((tab) => {
        const active = pathname === tab.href
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? 'page' : undefined}
            className={`-mb-px shrink-0 whitespace-nowrap border-b-2 px-2.5 py-2.5 text-sm font-medium transition-colors sm:px-3 ${
              active
                ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
                : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            {tab.label}
          </Link>
        )
      })}
    </nav>
  )
}
