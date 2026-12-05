'use client'

import Link from 'next/link'
import { Users, CreditCard, Building2, Wallet, AlertTriangle, ArrowUpRight, UserPlus } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { useI18n } from '@/components/I18nProvider'
import { fmtDate } from '@/lib/format-localized'

interface Stats {
  total_users: number
  active_subscribers: number
  total_revenue: number
  total_workspaces: number
}

interface PastDueRow {
  id: string
  user: { id: string; email: string; displayName: string | null } | null
  plan: { name: string } | null
  amountEgp: number | null
  expiresAt: string | null
}

interface RecentUser {
  id: string
  email: string
  display_name: string | null
  created_at: string
  current_plan: string
  workspaces_count: number
}

interface SuspendedWorkspace {
  id: string
  name: string
  owner: { email: string; displayName: string | null }
}

interface OverviewClientProps {
  stats: Stats
  pastDue: { subscriptions: PastDueRow[]; total: number }
  recentUsers: { users: RecentUser[]; total: number }
  suspendedWorkspaces: { workspaces: SuspendedWorkspace[]; total: number }
}

export function OverviewClient({ stats, pastDue, recentUsers, suspendedWorkspaces }: OverviewClientProps) {
  const { t, dir } = useI18n()

  const cards = [
    { key: 'users', label: t('المستخدمون'), value: stats.total_users, icon: Users, href: '/admin/users', tone: 'text-[var(--color-primary)] bg-[var(--color-primary)]/10' },
    { key: 'subs', label: t('مشتركون نشطون'), value: stats.active_subscribers, icon: CreditCard, href: '/admin/subscriptions', tone: 'text-emerald-500 bg-emerald-500/10' },
    { key: 'workspaces', label: t('مساحات العمل'), value: stats.total_workspaces, icon: Building2, href: '/admin/workspaces', tone: 'text-blue-500 bg-blue-500/10' },
    { key: 'revenue', label: t('إجمالي الإيرادات'), value: stats.total_revenue, unit: t('ج.م'), icon: Wallet, href: '/admin/revenue', tone: 'text-amber-500 bg-amber-500/10' },
  ]

  const attention: { label: string; value: number; href: string }[] = [
    { label: t('اشتراكات متأخرة السداد'), value: pastDue.total, href: '/admin/subscriptions' },
    { label: t('مساحات عمل موقوفة'), value: suspendedWorkspaces.total, href: '/admin/workspaces' },
  ]

  return (
    <div className="min-h-screen space-y-6 p-4 lg:p-6" dir={dir}>
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)] text-balance">{t('لوحة التحكم')}</h1>
        <p className="text-sm text-[var(--color-text-muted)]">{t('نظرة سريعة على المنصة: الأرقام، وما يحتاج انتباهك الآن.')}</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon
          return (
            <Link key={card.key} href={card.href} className="group">
              <Card className="glass-card h-full shadow-xs transition-colors group-hover:border-[var(--color-primary)]/40">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]">{card.label}</p>
                    <p className="mt-3 text-3xl font-bold leading-8 tabular-nums text-[var(--color-text-primary)]">
                      <span dir="ltr">{card.value}{card.unit ? ` ${card.unit}` : ''}</span>
                    </p>
                  </div>
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${card.tone}`}>
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                </div>
              </Card>
            </Link>
          )
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="glass-card shadow-xs">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
              <h2 className="text-sm font-bold text-[var(--color-text-primary)]">{t('يحتاج انتباهك')}</h2>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {attention.map((item) => (
                <Link key={item.label} href={item.href} className="flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-2.5 transition-colors hover:bg-[var(--color-surface-secondary)]">
                  <span className="text-xs text-[var(--color-text-secondary)]">{item.label}</span>
                  <span className="text-sm font-bold tabular-nums text-[var(--color-text-primary)]">{item.value}</span>
                </Link>
              ))}
            </div>

            {pastDue.subscriptions.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[var(--color-text-muted)]">{t('متأخرون السداد')}</p>
                <ul className="space-y-1.5">
                  {pastDue.subscriptions.map((row) => (
                    <li key={row.id} className="flex items-center justify-between gap-3 text-xs">
                      <span className="min-w-0 truncate text-[var(--color-text-secondary)]">{row.user?.displayName || row.user?.email || t('بدون مستخدم')}</span>
                      <span className="shrink-0 tabular-nums text-[var(--color-text-muted)]">
                        {row.amountEgp === null ? '—' : `${row.amountEgp} ${t('ج.م')}`}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </Card>

        <Card className="glass-card shadow-xs">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <UserPlus className="h-4 w-4 shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
                <h2 className="text-sm font-bold text-[var(--color-text-primary)]">{t('أحدث المسجلين')}</h2>
              </div>
              <Link href="/admin/users" className="flex items-center gap-1 text-xs font-medium text-[var(--color-primary)] hover:underline">
                {t('كل المستخدمين')}
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <ul className="space-y-2">
              {recentUsers.users.map((user) => (
                <li key={user.id} className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <Link href={`/admin/users/${user.id}`} className="block truncate text-sm font-medium text-[var(--color-text-primary)] hover:text-[var(--color-primary)] hover:underline">
                      {user.display_name || user.email}
                    </Link>
                    <p className="truncate text-xs text-[var(--color-text-muted)]">
                      {user.workspaces_count} {t('مساحة عمل')} · {user.current_plan || 'free'}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs tabular-nums text-[var(--color-text-muted)]">
                    {fmtDate(user.created_at, { day: 'numeric', month: 'short' })}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>
    </div>
  )
}
