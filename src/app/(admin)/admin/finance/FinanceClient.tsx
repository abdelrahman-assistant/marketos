'use client'

import { useCallback, useMemo, useState } from 'react'
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Users,
  RefreshCw,
  Download,
  XCircle,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Receipt,
  Repeat,
} from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { useI18n } from '@/components/I18nProvider'
import { fmtDate } from '@/lib/format-localized'
import { LineChart } from '@/components/admin/AdminCharts'
import { PaymentEnvBadge } from '@/components/PaymentEnvBadge'

export interface FinanceLedgerRow {
  id: string
  orderId: string | null
  amountEgp: number
  currency: string
  status: string
  provider: string
  planName: string | null
  createdAt: string
  completedAt: string | null
  user: { id: string; email: string; displayName: string | null }
}

export interface FinanceSubscriberRow {
  id: string
  userId: string
  user: { id: string; email: string; displayName: string | null }
  planName: string | null
  amountEgp: number | null
  status: string
  provider: string | null
  startedAt: string
  expiresAt: string | null
  trialEndsAt: string | null
}

export interface FinanceReport {
  summary: {
    totalRevenueEgp: number
    totalPayments: number
    revenueThisMonthEgp: number
    revenueLastMonthEgp: number
    momPct: number | null
    periodRevenueEgp: number
    periodPayments: number
    periodRefundedEgp: number
    activeSubs: number
    trialSubs: number
    canceledSubs: number
    mrrEgp: number
    failedPayments: number
    pendingPayments: number
    avgPaymentEgp: number
  }
  monthly: {
    month: string
    revenueEgp: number
    payments: number
    refundedEgp: number
    failed: number
    newSubs: number
    cancellations: number
  }[]
  plans: {
    id: string
    name: string
    priceEgp: number
    priceEgpAnnual: number | null
    activeCount: number
    mrrEgp: number
    revenueEgp: number
  }[]
  ledger: FinanceLedgerRow[]
  subscribers: FinanceSubscriberRow[]
}

const PAGE_SIZE = 15

export function FinanceClient({ initialReport, paymentEnv }: { initialReport: FinanceReport; paymentEnv: 'sandbox' | 'live' }) {
  const { t, lang } = useI18n()
  const { toast } = useToast()
  const [report, setReport] = useState<FinanceReport>(initialReport)
  const [months, setMonths] = useState(12)
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState<'ledger' | 'subscribers'>('ledger')
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const locale = lang === 'en' ? 'en-US' : 'ar-EG-u-nu-latn'

  const formatCurrency = useCallback(
    (amount: number) =>
      new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: 'EGP',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format(amount),
    [locale],
  )

  const formatNumber = (n: number) => new Intl.NumberFormat(locale).format(n)

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '—'
    return fmtDate(dateStr, { year: 'numeric', month: 'short', day: 'numeric' })
  }

  const formatMonth = (monthKey: string) => {
    const [y, m] = monthKey.split('-').map(Number)
    // Noon UTC keeps the month label stable in the platform time zone.
    return fmtDate(new Date(Date.UTC(y, (m || 1) - 1, 1, 12)), { year: 'numeric', month: 'long' })
  }

  const loadReport = useCallback(
    async (nextMonths: number) => {
      setLoading(true)
      try {
        const res = await fetch(`/admin/api/finance?months=${nextMonths}`)
        if (!res.ok) throw new Error(t('تعذر تحميل التقرير المالي'))
        setReport(await res.json())
        setMonths(nextMonths)
        setPage(1)
      } catch (err) {
        toast('error', (err as Error).message)
      } finally {
        setLoading(false)
      }
    },
    [t, toast],
  )

  const filteredLedger = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return report.ledger.filter((row) => {
      if (statusFilter && row.status !== statusFilter) return false
      if (!needle) return true
      return (
        (row.user.email || '').toLowerCase().includes(needle) ||
        (row.user.displayName || '').toLowerCase().includes(needle) ||
        (row.orderId || '').toLowerCase().includes(needle) ||
        (row.planName || '').toLowerCase().includes(needle)
      )
    })
  }, [report.ledger, statusFilter, search])

  const filteredSubs = useMemo(() => {
    const needle = search.trim().toLowerCase()
    if (!needle) return report.subscribers
    return report.subscribers.filter(
      (s) =>
        (s.user.email || '').toLowerCase().includes(needle) ||
        (s.user.displayName || '').toLowerCase().includes(needle) ||
        (s.planName || '').toLowerCase().includes(needle),
    )
  }, [report.subscribers, search])

  const rows = activeTab === 'ledger' ? filteredLedger : filteredSubs
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pageRows = rows.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const chartData = report.monthly.map((m) => ({ date: m.month, value: m.revenueEgp }))
  const s = report.summary
  const momPositive = (s.momPct ?? 0) >= 0

  const statusBadge = (status: string) => {
    const map: Record<string, { label: string; cls: string }> = {
      completed: { label: t('مكتمل'), cls: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' },
      pending: { label: t('معلق'), cls: 'bg-amber-500/10 text-amber-500 border-amber-500/20' },
      failed: { label: t('فاشل'), cls: 'bg-red-500/10 text-red-500 border-red-500/20' },
      refunded: { label: t('مسترد'), cls: 'bg-slate-500/10 text-slate-400 border-slate-500/20' },
      active: { label: t('نشط'), cls: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' },
      trial: { label: t('تجريبي'), cls: 'bg-blue-500/10 text-blue-500 border-blue-500/20' },
      past_due: { label: t('متأخر'), cls: 'bg-amber-500/10 text-amber-500 border-amber-500/20' },
      canceled: { label: t('ملغي'), cls: 'bg-red-500/10 text-red-500 border-red-500/20' },
    }
    const item = map[status] ?? { label: status, cls: 'bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)] border-[var(--color-border)]' }
    return (
      <span className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${item.cls}`}>
        {item.label}
      </span>
    )
  }

  const summaryCards = [
    {
      label: t('إجمالي الإيرادات'),
      value: formatCurrency(s.totalRevenueEgp),
      sub: `${formatNumber(s.totalPayments)} ${t('عملية مكتملة')}`,
      icon: Wallet,
      tone: 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]',
    },
    {
      label: t('إيراد هذا الشهر'),
      value: formatCurrency(s.revenueThisMonthEgp),
      sub:
        s.momPct === null
          ? t('لا يوجد شهر سابق للمقارنة')
          : `${momPositive ? '+' : ''}${s.momPct}% ${t('مقارنة بالشهر الماضي')}`,
      icon: momPositive ? TrendingUp : TrendingDown,
      tone: momPositive ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500',
    },
    {
      label: t('الإيراد الشهري المتكرر'),
      value: formatCurrency(s.mrrEgp),
      sub: `${formatNumber(s.activeSubs)} ${t('اشتراك نشط')}`,
      icon: Repeat,
      tone: 'bg-blue-500/10 text-blue-500',
    },
    {
      label: t('مشتركون في فترة تجريبية'),
      value: formatNumber(s.trialSubs),
      sub: `${formatNumber(s.canceledSubs)} ${t('اشتراك ملغي')}`,
      icon: Users,
      tone: 'bg-amber-500/10 text-amber-500',
    },
    {
      label: t('مدفوعات فاشلة'),
      value: formatNumber(s.failedPayments),
      sub: `${formatNumber(s.pendingPayments)} ${t('قيد الانتظار')}`,
      icon: XCircle,
      tone: 'bg-red-500/10 text-red-500',
    },
  ]

  return (
    <div className="min-h-screen space-y-6 p-4 lg:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)] text-balance">
              {t('المالية')}
            </h1>
            <PaymentEnvBadge env={paymentEnv} />
          </div>
          <p className="mt-1 text-sm text-[var(--color-text-muted)]">
            {t('تقرير شهري للإيرادات والمدفوعات والاشتراكات')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-[var(--radius-md)] border border-[var(--color-border)] p-1" role="group" aria-label={t('الفترة')}>
            {[6, 12, 24].map((m) => (
              <button
                key={m}
                onClick={() => loadReport(m)}
                aria-pressed={months === m}
                className={`rounded-[var(--radius-sm)] px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                  months === m
                    ? 'bg-[var(--color-primary)] text-white'
                    : 'text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)]'
                }`}
              >
                {m} {t('شهر')}
              </button>
            ))}
          </div>
          <Button
            variant="secondary"
            onClick={() => loadReport(months)}
            className="inline-flex items-center gap-2"
            disabled={loading}
          >
            {loading ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" /> : <RefreshCw className="h-4 w-4 shrink-0" aria-hidden="true" />}
            {t('تحديث')}
          </Button>
          <a
            href={`/admin/api/finance-export?months=${months}`}
            className="inline-flex items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
          >
            <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            {t('تصدير CSV')}
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {summaryCards.map((card) => {
          const Icon = card.icon
          return (
            <Card key={card.label} className="glass-card shadow-xs transition-shadow hover:shadow-sm">
              <div className="flex items-center gap-3">
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${card.tone}`}>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">{card.label}</p>
                  <p className="truncate text-xl font-bold tracking-tight text-[var(--color-text-primary)] tabular-nums">{card.value}</p>
                  <p className="truncate text-xs text-[var(--color-text-muted)]">{card.sub}</p>
                </div>
              </div>
            </Card>
          )
        })}
      </div>

      <Card className="glass-card shadow-xs">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-[var(--color-text-primary)]">{t('الإيرادات الشهرية')}</h2>
          <p className="text-xs text-[var(--color-text-muted)]">
            {t('إجمالي الفترة')}: <span className="font-semibold text-[var(--color-text-primary)] tabular-nums">{formatCurrency(s.periodRevenueEgp)}</span>
          </p>
        </div>
        <LineChart data={chartData} height={200} label={t('الإيرادات الشهرية')} />
      </Card>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card className="glass-card shadow-xs">
          <h2 className="mb-3 text-sm font-bold text-[var(--color-text-primary)]">{t('التقرير الشهري')}</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)] text-xs uppercase tracking-wider text-[var(--color-text-muted)]">
                  <th className="px-2 py-2 text-start font-semibold">{t('الشهر')}</th>
                  <th className="px-2 py-2 text-end font-semibold">{t('الإيراد')}</th>
                  <th className="px-2 py-2 text-end font-semibold">{t('المدفوعات')}</th>
                  <th className="px-2 py-2 text-end font-semibold">{t('جديد')}</th>
                  <th className="px-2 py-2 text-end font-semibold">{t('إلغاءات')}</th>
                  <th className="px-2 py-2 text-end font-semibold">{t('مسترد')}</th>
                </tr>
              </thead>
              <tbody>
                {[...report.monthly].reverse().map((m) => (
                  <tr key={m.month} className="border-b border-[var(--color-border)]/50 last:border-0">
                    <td className="px-2 py-2 font-medium text-[var(--color-text-primary)]">{formatMonth(m.month)}</td>
                    <td className="px-2 py-2 text-end tabular-nums text-[var(--color-text-primary)]">{formatCurrency(m.revenueEgp)}</td>
                    <td className="px-2 py-2 text-end tabular-nums text-[var(--color-text-secondary)]">{formatNumber(m.payments)}</td>
                    <td className="px-2 py-2 text-end tabular-nums text-emerald-500">{m.newSubs > 0 ? `+${m.newSubs}` : '0'}</td>
                    <td className="px-2 py-2 text-end tabular-nums text-red-400">{m.cancellations > 0 ? `-${m.cancellations}` : '0'}</td>
                    <td className="px-2 py-2 text-end tabular-nums text-[var(--color-text-muted)]">{m.refundedEgp > 0 ? formatCurrency(m.refundedEgp) : '—'}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-[var(--color-border)] font-semibold text-[var(--color-text-primary)]">
                  <td className="px-2 py-2">{t('الإجمالي')}</td>
                  <td className="px-2 py-2 text-end tabular-nums">{formatCurrency(s.periodRevenueEgp)}</td>
                  <td className="px-2 py-2 text-end tabular-nums">{formatNumber(s.periodPayments)}</td>
                  <td className="px-2 py-2 text-end tabular-nums">{formatNumber(report.monthly.reduce((a, m) => a + m.newSubs, 0))}</td>
                  <td className="px-2 py-2 text-end tabular-nums">{formatNumber(report.monthly.reduce((a, m) => a + m.cancellations, 0))}</td>
                  <td className="px-2 py-2 text-end tabular-nums">{s.periodRefundedEgp > 0 ? formatCurrency(s.periodRefundedEgp) : '—'}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </Card>

        <Card className="glass-card shadow-xs">
          <h2 className="mb-3 text-sm font-bold text-[var(--color-text-primary)]">{t('الإيراد حسب الخطة')}</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)] text-xs uppercase tracking-wider text-[var(--color-text-muted)]">
                  <th className="px-2 py-2 text-start font-semibold">{t('الخطة')}</th>
                  <th className="px-2 py-2 text-end font-semibold">{t('السعر الشهري')}</th>
                  <th className="px-2 py-2 text-end font-semibold">{t('مشتركون نشطون')}</th>
                  <th className="px-2 py-2 text-end font-semibold">MRR</th>
                  <th className="px-2 py-2 text-end font-semibold">{t('إيراد الفترة')}</th>
                </tr>
              </thead>
              <tbody>
                {report.plans.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-2 py-6 text-center text-xs text-[var(--color-text-muted)]">
                      {t('لا توجد خطط مسجلة بعد')}
                    </td>
                  </tr>
                )}
                {report.plans.map((p) => (
                  <tr key={p.id} className="border-b border-[var(--color-border)]/50 last:border-0">
                    <td className="px-2 py-2 font-medium text-[var(--color-text-primary)]">{p.name}</td>
                    <td className="px-2 py-2 text-end tabular-nums text-[var(--color-text-secondary)]">{formatCurrency(p.priceEgp)}</td>
                    <td className="px-2 py-2 text-end tabular-nums text-[var(--color-text-secondary)]">{formatNumber(p.activeCount)}</td>
                    <td className="px-2 py-2 text-end tabular-nums font-semibold text-[var(--color-text-primary)]">{formatCurrency(p.mrrEgp)}</td>
                    <td className="px-2 py-2 text-end tabular-nums text-[var(--color-text-secondary)]">{formatCurrency(p.revenueEgp)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <Card className="glass-card shadow-xs">
        <div className="mb-4 flex flex-col gap-3 border-b border-[var(--color-border)] pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2" role="tablist" aria-label={t('سجلات المالية')}>
            <button
              role="tab"
              aria-selected={activeTab === 'ledger'}
              onClick={() => {
                setActiveTab('ledger')
                setPage(1)
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                activeTab === 'ledger' ? 'bg-[var(--color-primary)] text-white' : 'text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)]'
              }`}
            >
              <Receipt className="h-4 w-4 shrink-0" aria-hidden="true" />
              {t('سجل المدفوعات')}
            </button>
            <button
              role="tab"
              aria-selected={activeTab === 'subscribers'}
              onClick={() => {
                setActiveTab('subscribers')
                setPage(1)
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                activeTab === 'subscribers' ? 'bg-[var(--color-primary)] text-white' : 'text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)]'
              }`}
            >
              <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
              {t('المشتركون')}
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder={t('بحث بالبريد أو الاسم أو رقم العملية')}
              aria-label={t('بحث')}
              className="w-full min-w-0 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-primary)] focus:outline-none sm:w-64"
            />
            {activeTab === 'ledger' && (
              <div className="flex items-center gap-1 overflow-x-auto">
                {['', 'completed', 'pending', 'failed', 'refunded'].map((st) => (
                  <button
                    key={st}
                    onClick={() => {
                      setStatusFilter(st)
                      setPage(1)
                    }}
                    aria-pressed={statusFilter === st}
                    className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                      statusFilter === st
                        ? 'bg-[var(--color-primary)] text-white'
                        : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
                    }`}
                  >
                    {st === ''
                      ? t('الكل')
                      : st === 'completed'
                        ? t('مكتمل')
                        : st === 'pending'
                          ? t('معلق')
                          : st === 'failed'
                            ? t('فاشل')
                            : t('مسترد')}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          {activeTab === 'ledger' ? (
            <table className="w-full min-w-[820px] text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)] text-xs uppercase tracking-wider text-[var(--color-text-muted)]">
                  <th className="px-2 py-2 text-start font-semibold">{t('التاريخ')}</th>
                  <th className="px-2 py-2 text-start font-semibold">{t('المستخدم')}</th>
                  <th className="px-2 py-2 text-start font-semibold">{t('الخطة')}</th>
                  <th className="px-2 py-2 text-end font-semibold">{t('المبلغ')}</th>
                  <th className="px-2 py-2 text-start font-semibold">{t('الحالة')}</th>
                  <th className="px-2 py-2 text-start font-semibold">{t('المزود')}</th>
                  <th className="px-2 py-2 text-start font-semibold">{t('رقم العملية')}</th>
                </tr>
              </thead>
              <tbody>
                {(pageRows as FinanceLedgerRow[]).map((row) => (
                  <tr key={row.id} className="border-b border-[var(--color-border)]/50 last:border-0">
                    <td className="whitespace-nowrap px-2 py-2 text-[var(--color-text-secondary)]">{formatDate(row.createdAt)}</td>
                    <td className="px-2 py-2">
                      <div className="font-medium text-[var(--color-text-primary)]">{row.user.displayName || row.user.email}</div>
                      <div className="text-xs text-[var(--color-text-muted)]">{row.user.email}</div>
                    </td>
                    <td className="px-2 py-2 text-[var(--color-text-secondary)]">{row.planName || '—'}</td>
                    <td className="whitespace-nowrap px-2 py-2 text-end tabular-nums font-semibold text-[var(--color-text-primary)]">{formatCurrency(row.amountEgp)}</td>
                    <td className="px-2 py-2">{statusBadge(row.status)}</td>
                    <td className="px-2 py-2 text-[var(--color-text-secondary)]">{row.provider}</td>
                    <td className="px-2 py-2 font-mono text-xs text-[var(--color-text-muted)]">{row.orderId || row.id.slice(0, 12)}</td>
                  </tr>
                ))}
                {pageRows.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-2 py-8 text-center text-xs text-[var(--color-text-muted)]">
                      {t('لا توجد مدفوعات مطابقة')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)] text-xs uppercase tracking-wider text-[var(--color-text-muted)]">
                  <th className="px-2 py-2 text-start font-semibold">{t('المستخدم')}</th>
                  <th className="px-2 py-2 text-start font-semibold">{t('الخطة')}</th>
                  <th className="px-2 py-2 text-end font-semibold">{t('المبلغ')}</th>
                  <th className="px-2 py-2 text-start font-semibold">{t('الحالة')}</th>
                  <th className="px-2 py-2 text-start font-semibold">{t('البداية')}</th>
                  <th className="px-2 py-2 text-start font-semibold">{t('الانتهاء')}</th>
                </tr>
              </thead>
              <tbody>
                {(pageRows as FinanceSubscriberRow[]).map((row) => (
                  <tr key={row.id} className="border-b border-[var(--color-border)]/50 last:border-0">
                    <td className="px-2 py-2">
                      <div className="font-medium text-[var(--color-text-primary)]">{row.user.displayName || row.user.email}</div>
                      <div className="text-xs text-[var(--color-text-muted)]">{row.user.email}</div>
                    </td>
                    <td className="px-2 py-2 text-[var(--color-text-secondary)]">{row.planName || '—'}</td>
                    <td className="whitespace-nowrap px-2 py-2 text-end tabular-nums text-[var(--color-text-primary)]">
                      {row.amountEgp === null ? '—' : formatCurrency(row.amountEgp)}
                    </td>
                    <td className="px-2 py-2">{statusBadge(row.status)}</td>
                    <td className="whitespace-nowrap px-2 py-2 text-[var(--color-text-secondary)]">{formatDate(row.startedAt)}</td>
                    <td className="whitespace-nowrap px-2 py-2 text-[var(--color-text-secondary)]">
                      {row.status === 'trial' ? formatDate(row.trialEndsAt) : formatDate(row.expiresAt)}
                    </td>
                  </tr>
                ))}
                {pageRows.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-2 py-8 text-center text-xs text-[var(--color-text-muted)]">
                      {t('لا يوجد مشتركون مطابقون')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--color-border)] pt-4">
          <p className="text-xs text-[var(--color-text-muted)]">
            {formatNumber(rows.length)} {t('سجل')} · {t('صفحة')} {currentPage} / {totalPages}
          </p>
          <div className="flex items-center gap-1">
            <Button variant="secondary" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={currentPage <= 1}>
              <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="sr-only">{t('الصفحة السابقة')}</span>
            </Button>
            <Button variant="secondary" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={currentPage >= totalPages}>
              <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="sr-only">{t('الصفحة التالية')}</span>
            </Button>
          </div>
        </div>
      </Card>
    </div>
  )
}
