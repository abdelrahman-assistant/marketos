'use client'

import { useState, useCallback, useEffect } from 'react'
import { CreditCard, CheckCircle2, Clock, XCircle, Plus, ChevronLeft, ChevronRight, Loader2, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useToast } from '@/components/ui/Toast'
import { useI18n } from '@/components/I18nProvider'
import { fmtDate } from '@/lib/format-localized'

type Translate = (s: string) => string

const planLabel = (t: Translate, name?: string | null) => {
  if (!name) return '—'
  if (name === 'free') return t('Free')
  if (name === 'pro') return t('Pro')
  if (name === 'team') return t('Team')
  return name
}
import { PaymentEnvBadge } from '@/components/PaymentEnvBadge'

interface PaymentItem {
  id: string
  orderId: string | null
  amountEgp: number
  currency: string
  status: string
  provider: string
  createdAt: string
  completedAt: string | null
  user: { id: string; email: string; displayName: string | null }
  planName: string | null
}

interface SubscriptionItem {
  id: string
  userId: string
  user: { id: string; email: string; displayName: string | null }
  planId: string
  plan: { id: string; name: string; priceEgp: number }
  status: string
  paymentProvider: string | null
  paymentId: string | null
  amountEgp: number | null
  startedAt: string
  expiresAt: string | null
  canceledAt: string | null
}

interface RevenueClientProps {
  stats: {
    totalRevenue: number
    activeCount: number
    payingCount: number
    trialCount: number
    failedCount: number
  }
  initialPayments: {
    payments: PaymentItem[]
    total: number
    totalPages: number
  }
  initialSubscriptions: {
    subscriptions: SubscriptionItem[]
    total: number
    totalPages: number
  }
  paymentEnv: 'sandbox' | 'live'
}

export function RevenueClient({ stats, initialPayments, initialSubscriptions,
  paymentEnv,
}: RevenueClientProps) {
  const { t, dir, lang } = useI18n()
  const { toast } = useToast()
  const [activeTab, setActiveTab] = useState<'payments' | 'subscriptions'>('payments')

  // Payments State
  const [payments, setPayments] = useState<PaymentItem[]>(initialPayments.payments)
  const [paymentsTotal, setPaymentsTotal] = useState(initialPayments.total)
  const [paymentsTotalPages, setPaymentsTotalPages] = useState(initialPayments.totalPages)
  const [paymentsPage, setPaymentsPage] = useState(1)
  const [paymentStatus, setPaymentStatus] = useState('')

  // Subscriptions State
  const [subscriptions, setSubscriptions] = useState<SubscriptionItem[]>(initialSubscriptions.subscriptions)
  const [subsTotal, setSubsTotal] = useState(initialSubscriptions.total)
  const [subsTotalPages, setSubsTotalPages] = useState(initialSubscriptions.totalPages)
  const [subsPage, setSubsPage] = useState(1)
  const [subStatus, setSubStatus] = useState('')

  const [loading, setLoading] = useState(false)

  // Manual Grant Modal
  const [grantModalOpen, setGrantModalOpen] = useState(false)
  const [grantUserEmail, setGrantUserEmail] = useState('')
  const [grantCycle, setGrantCycle] = useState<'monthly' | 'annual'>('monthly')
  const [grantReason, setGrantReason] = useState('')
  const [grantLoading, setGrantLoading] = useState(false)

  useEffect(() => {
    if (!grantModalOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setGrantModalOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [grantModalOpen])

  const loadPayments = useCallback(async (page = paymentsPage, status = paymentStatus) => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ type: 'payments', page: page.toString() })
      if (status) params.set('status', status)
      const res = await fetch(`/admin/api/revenue?${params.toString()}`)
      if (!res.ok) throw new Error(t('فشل جلب المدفوعات'))
      const data = await res.json()
      setPayments(data.payments)
      setPaymentsTotal(data.total)
      setPaymentsTotalPages(data.totalPages)
      setPaymentsPage(page)
    } catch (err) {
      toast('error', (err as Error).message)
    } finally {
      setLoading(false)
    }
  }, [paymentsPage, paymentStatus, toast])

  const loadSubscriptions = useCallback(async (page = subsPage, status = subStatus) => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ type: 'subscriptions', page: page.toString() })
      if (status) params.set('status', status)
      const res = await fetch(`/admin/api/revenue?${params.toString()}`)
      if (!res.ok) throw new Error(t('فشل جلب الاشتراكات'))
      const data = await res.json()
      setSubscriptions(data.subscriptions)
      setSubsTotal(data.total)
      setSubsTotalPages(data.totalPages)
      setSubsPage(page)
    } catch (err) {
      toast('error', (err as Error).message)
    } finally {
      setLoading(false)
    }
  }, [subsPage, subStatus, toast])

  const handleGrantSubscription = async () => {
    if (!grantUserEmail.trim()) {
      toast('error', t('يرجى إدخال البريد الإلكتروني للمستخدم'))
      return
    }
    setGrantLoading(true)
    try {
      // Find user by email first or pass user email to search
      const usersRes = await fetch(`/admin/api?search=${encodeURIComponent(grantUserEmail.trim())}`)
      const usersData = await usersRes.json()
      const found = usersData.users?.find((u: { email: string }) => u.email.toLowerCase() === grantUserEmail.trim().toLowerCase())
      
      if (!found) {
        throw new Error(t('لم يتم العثور على مستخدم بهذا البريد الإلكتروني'))
      }

      const res = await fetch(`/admin/api/${found.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'grant_subscription',
          billingCycle: grantCycle,
          reason: grantReason || t('ترقية يدوية عبر الإدارة (واتساب)'),
        }),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || t('فشلت الترقية'))
      }

      toast('success', t('تم تفعيل خطة Pro بنجاح للمستخدم {email}', {email: found.email}))
      setGrantModalOpen(false)
      setGrantUserEmail('')
      setGrantReason('')
      loadSubscriptions(1, subStatus)
    } catch (err) {
      toast('error', (err as Error).message)
    } finally {
      setGrantLoading(false)
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat((lang === 'en' ? 'en-US' : 'ar-EG-u-nu-latn'), {
      style: 'currency',
      currency: 'EGP',
      minimumFractionDigits: 0,
    }).format(amount)
  }

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '—'
    return fmtDate(dateStr, { year: 'numeric', month: 'short', day: 'numeric' })
  }

  const getPaymentStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
            <CheckCircle2 className="w-3 h-3 shrink-0" aria-hidden="true" /> {t('مكتمل')}
          </span>
        )
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded-full bg-amber-500/10 text-amber-500 border border-amber-500/20">
            <Clock className="w-3 h-3 shrink-0" aria-hidden="true" /> {t('معلّق')}
          </span>
        )
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded-full bg-red-500/10 text-red-500 border border-red-500/20">
            <XCircle className="w-3 h-3 shrink-0" aria-hidden="true" /> {t('فاشل')}
          </span>
        )
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded-full bg-zinc-500/10 text-zinc-400 border border-zinc-500/20">
            {status}
          </span>
        )
    }
  }

  return (
    <div className="min-h-screen space-y-6 p-4 lg:p-6" dir={dir}>
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2.5">
          <h1 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)] text-balance">
            {t('الإيرادات والاشتراكات')}
          </h1>
          <PaymentEnvBadge env={paymentEnv} />
        </div>
        <p className="text-sm text-[var(--color-text-muted)]">{t('متابعة الدفعات النقدية، سجل العمليات، وإدارة التراخيص والاشتراكات اليدوية.')}</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card className="glass-card shadow-xs transition-shadow hover:shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500">
              <CreditCard className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-[var(--color-text-muted)] uppercase tracking-wider font-semibold">{t('إجمالي الإيرادات')}</p>
              <p className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)] tabular-nums">{formatCurrency(stats.totalRevenue)}</p>
            </div>
          </div>
        </Card>

        <Card className="glass-card shadow-xs transition-shadow hover:shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-500">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-[var(--color-text-muted)] uppercase tracking-wider font-semibold">{t('اشتراكات نشطة (كل الخطط)')}</p>
              <p className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)] tabular-nums">{stats.activeCount}</p>
            </div>
          </div>
        </Card>

        <Card className="glass-card shadow-xs transition-shadow hover:shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500">
              <CreditCard className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-[var(--color-text-muted)] uppercase tracking-wider font-semibold">{t('مشتركون مدفوعون')}</p>
              <p className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)] tabular-nums">{stats.payingCount}</p>
            </div>
          </div>
        </Card>

        <Card className="glass-card shadow-xs transition-shadow hover:shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-[var(--color-text-muted)] uppercase tracking-wider font-semibold">{t('فترة تجريبية')}</p>
              <p className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)] tabular-nums">{stats.trialCount}</p>
            </div>
          </div>
        </Card>

        <Card className="glass-card shadow-xs transition-shadow hover:shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-500/10 text-red-500">
              <XCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-[var(--color-text-muted)] uppercase tracking-wider font-semibold">{t('عمليات فاشلة')}</p>
              <p className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)] tabular-nums">{stats.failedCount}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Main Table Card */}
      <Card className="glass-card shadow-xs">
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[var(--color-border)] pb-4">
            <div className="flex items-center gap-2" role="tablist" aria-label={t('أقسام الإيرادات')}>
              <button
                role="tab"
                aria-selected={activeTab === 'payments'}
                onClick={() => setActiveTab('payments')}
                className={`px-4 py-2 text-sm font-bold rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                  activeTab === 'payments'
                    ? 'bg-[var(--color-primary)] text-white'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-surface-secondary)]'
                }`}
              >
                {t('سجل المدفوعات')}
              </button>
              <button
                role="tab"
                aria-selected={activeTab === 'subscriptions'}
                onClick={() => setActiveTab('subscriptions')}
                className={`px-4 py-2 text-sm font-bold rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                  activeTab === 'subscriptions'
                    ? 'bg-[var(--color-primary)] text-white'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-surface-secondary)]'
                }`}
              >
                {t('الاشتراكات')}
              </button>
            </div>

            {activeTab === 'subscriptions' && (
              <Button
                variant="primary"
                onClick={() => setGrantModalOpen(true)}
                className="inline-flex items-center gap-2"
              >
                <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                {t('منح اشتراك يدوي')}
              </Button>
            )}
          </div>

          {activeTab === 'payments' ? (
            <div>
              <div className="flex items-center gap-2 mb-4 overflow-x-auto">
                {['', 'completed', 'pending', 'failed'].map((st) => (
                  <button
                    key={st}
                    onClick={() => {
                      setPaymentStatus(st)
                      loadPayments(1, st)
                    }}
                    className={`px-3 py-1 text-xs font-medium rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                      paymentStatus === st ? 'bg-[var(--color-primary)] text-white' : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
                    }`}
                  >
                    {st === '' ? t('الكل') : st === 'completed' ? t('مكتمل') : st === 'pending' ? t('معلق') : t('فاشل')}
                  </button>
                ))}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-right" aria-label={t('سجل المدفوعات')}>
                  <thead>
                    <tr className="border-b border-[var(--color-border)]">
                      <th scope="col" className="px-4 py-3 text-xs font-semibold text-[var(--color-text-muted)]">{t('المستخدم')}</th>
                      <th scope="col" className="px-4 py-3 text-xs font-semibold text-[var(--color-text-muted)]">{t('الخطة')}</th>
                      <th scope="col" className="px-4 py-3 text-xs font-semibold text-[var(--color-text-muted)]">{t('المبلغ')}</th>
                      <th scope="col" className="px-4 py-3 text-xs font-semibold text-[var(--color-text-muted)]">{t('الحالة')}</th>
                      <th scope="col" className="px-4 py-3 text-xs font-semibold text-[var(--color-text-muted)]">{t('المزود')}</th>
                      <th scope="col" className="px-4 py-3 text-xs font-semibold text-[var(--color-text-muted)]">{t('التاريخ')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center">
                          <Loader2 className="h-6 w-6 animate-spin mx-auto text-[var(--color-text-muted)]" aria-hidden="true" />
                        </td>
                      </tr>
                    ) : payments.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-sm text-[var(--color-text-muted)]">
                          {t('لا توجد عمليات دفع مسجلة')}
                        </td>
                      </tr>
                    ) : (
                      payments.map((p) => (
                        <tr key={p.id} className="border-b border-[var(--color-border)] hover:bg-[var(--color-surface-secondary)] transition-colors">
                          <td className="px-4 py-4 text-sm">
                            <p className="font-medium text-[var(--color-text-primary)]">{p.user.displayName || t('مستخدم')}</p>
                            <p className="text-xs text-[var(--color-text-muted)]">{p.user.email}</p>
                          </td>
                          <td className="px-4 py-4 text-sm font-semibold text-[var(--color-text-primary)]">{planLabel(t, p.planName)}</td>
                          <td className="px-4 py-4 text-sm font-bold text-[var(--color-text-primary)] tabular-nums">{formatCurrency(p.amountEgp)}</td>
                          <td className="px-4 py-4">{getPaymentStatusBadge(p.status)}</td>
                          <td className="px-4 py-4 text-xs font-mono text-[var(--color-text-muted)] uppercase">{p.provider}</td>
                          <td className="px-4 py-4 text-sm text-[var(--color-text-secondary)] tabular-nums whitespace-nowrap">{formatDate(p.createdAt)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {paymentsTotalPages > 1 && (
                <div className="flex items-center justify-between pt-4 border-t border-[var(--color-border)]">
                  <p className="text-sm text-[var(--color-text-muted)] tabular-nums">
                    {t('صفحة {page} من {totalPages} ({total} عملية دفع)', {page: paymentsPage, totalPages: paymentsTotalPages, total: paymentsTotal})}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      onClick={() => loadPayments(paymentsPage - 1)}
                      disabled={paymentsPage <= 1}
                      aria-label={t('الصفحة السابقة')}
                      className="h-8 w-8 p-0"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => loadPayments(paymentsPage + 1)}
                      disabled={paymentsPage >= paymentsTotalPages}
                      aria-label={t('الصفحة التالية')}
                      className="h-8 w-8 p-0"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div>
              <div className="flex items-center gap-2 mb-4 overflow-x-auto">
                {['', 'active', 'trial', 'canceled', 'expired'].map((st) => (
                  <button
                    key={st}
                    onClick={() => {
                      setSubStatus(st)
                      loadSubscriptions(1, st)
                    }}
                    className={`px-3 py-1 text-xs font-medium rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                      subStatus === st ? 'bg-[var(--color-primary)] text-white' : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
                    }`}
                  >
                    {st === '' ? t('الكل') : st === 'active' ? t('نشط') : st === 'trial' ? t('تجريبي') : st === 'canceled' ? t('ملغي') : t('منتهي')}
                  </button>
                ))}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-right" aria-label={t('قائمة الاشتراكات')}>
                  <thead>
                    <tr className="border-b border-[var(--color-border)]">
                      <th scope="col" className="px-4 py-3 text-xs font-semibold text-[var(--color-text-muted)]">{t('المستخدم')}</th>
                      <th scope="col" className="px-4 py-3 text-xs font-semibold text-[var(--color-text-muted)]">{t('الخطة')}</th>
                      <th scope="col" className="px-4 py-3 text-xs font-semibold text-[var(--color-text-muted)]">{t('الحالة')}</th>
                      <th scope="col" className="px-4 py-3 text-xs font-semibold text-[var(--color-text-muted)]">{t('المزود')}</th>
                      <th scope="col" className="px-4 py-3 text-xs font-semibold text-[var(--color-text-muted)]">{t('البداية')}</th>
                      <th scope="col" className="px-4 py-3 text-xs font-semibold text-[var(--color-text-muted)]">{t('الانتهاء')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center">
                          <Loader2 className="h-6 w-6 animate-spin mx-auto text-[var(--color-text-muted)]" aria-hidden="true" />
                        </td>
                      </tr>
                    ) : subscriptions.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-sm text-[var(--color-text-muted)]">
                          {t('لا توجد اشتراكات')}
                        </td>
                      </tr>
                    ) : (
                      subscriptions.map((s) => (
                        <tr key={s.id} className="border-b border-[var(--color-border)] hover:bg-[var(--color-surface-secondary)] transition-colors">
                          <td className="px-4 py-4 text-sm">
                            <p className="font-medium text-[var(--color-text-primary)]">{s.user.displayName || t('مستخدم')}</p>
                            <p className="text-xs text-[var(--color-text-muted)]">{s.user.email}</p>
                          </td>
                          <td className="px-4 py-4 text-sm font-bold text-[var(--color-text-primary)]">{planLabel(t, s.plan.name)}</td>
                          <td className="px-4 py-4">
                            <span className={`px-2.5 py-0.5 text-xs font-semibold rounded-full ${
                              s.status === 'active' ? 'bg-emerald-500/10 text-emerald-500' : s.status === 'trial' ? 'bg-amber-500/10 text-amber-500' : 'bg-zinc-500/10 text-zinc-400'
                            }`}>
                              {s.status}
                            </span>
                          </td>
                          <td className="px-4 py-4 text-xs font-mono text-[var(--color-text-muted)] uppercase">{s.paymentProvider || 'manual'}</td>
                          <td className="px-4 py-4 text-sm text-[var(--color-text-secondary)] tabular-nums whitespace-nowrap">{formatDate(s.startedAt)}</td>
                          <td className="px-4 py-4 text-sm text-[var(--color-text-secondary)] tabular-nums whitespace-nowrap">{formatDate(s.expiresAt)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {subsTotalPages > 1 && (
                <div className="flex items-center justify-between pt-4 border-t border-[var(--color-border)]">
                  <p className="text-sm text-[var(--color-text-muted)] tabular-nums">
                    {t('صفحة {page} من {totalPages} ({total} اشتراك)', {page: subsPage, totalPages: subsTotalPages, total: subsTotal})}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      onClick={() => loadSubscriptions(subsPage - 1)}
                      disabled={subsPage <= 1}
                      aria-label={t('الصفحة السابقة')}
                      className="h-8 w-8 p-0"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => loadSubscriptions(subsPage + 1)}
                      disabled={subsPage >= subsTotalPages}
                      aria-label={t('الصفحة التالية')}
                      className="h-8 w-8 p-0"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </Card>

      {/* Grant Manual Subscription Modal */}
      {grantModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overscroll-contain"
          role="dialog"
          aria-modal="true"
          aria-labelledby="grant-modal-title"
        >
          <div className="w-full max-w-md bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-6 shadow-2xl space-y-4">
            <h3 id="grant-modal-title" className="text-lg font-bold text-[var(--color-text-primary)] text-balance">
              {t('منح اشتراك يدوي (خطة Pro)')}
            </h3>
            <p className="text-sm text-[var(--color-text-muted)]">
              {t('استخدم هذا الخيار لتفعيل اشتراك لمستخدم بعد إتمام التحويل عبر إنستاباي أو فودافون كاش / واتساب.')}
            </p>

            <div className="space-y-3">
              <div>
                <label htmlFor="grant-user-email" className="text-xs font-semibold text-[var(--color-text-secondary)] block mb-1">
                  {t('البريد الإلكتروني للمستخدم *')}
                </label>
                <input
                  id="grant-user-email"
                  name="email"
                  type="email"
                  placeholder="user@example.com"
                  value={grantUserEmail}
                  onChange={(e) => setGrantUserEmail(e.target.value)}
                  autoComplete="email"
                  spellCheck={false}
                  className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                />
              </div>

              <div>
                <span className="text-xs font-semibold text-[var(--color-text-secondary)] block mb-1">{t('دورة الفوترة *')}</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setGrantCycle('monthly')}
                    className={`py-2 text-xs font-bold rounded-xl border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                      grantCycle === 'monthly'
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-text-primary)]'
                        : 'border-[var(--color-border)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)]'
                    }`}
                  >
                    {t('شهري (150 جنيه)')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setGrantCycle('annual')}
                    className={`py-2 text-xs font-bold rounded-xl border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                      grantCycle === 'annual'
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-text-primary)]'
                        : 'border-[var(--color-border)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)]'
                    }`}
                  >
                    {t('سنوي (1,200 جنيه)')}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="grant-reason" className="text-xs font-semibold text-[var(--color-text-secondary)] block mb-1">
                  {t('سبب المنح / رقم العملية')}
                </label>
                <input
                  id="grant-reason"
                  name="reason"
                  type="text"
                  placeholder={t('مثال: تحويل إنستاباي رقم #987654')}
                  value={grantReason}
                  onChange={(e) => setGrantReason(e.target.value)}
                  className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Button variant="ghost" onClick={() => setGrantModalOpen(false)} disabled={grantLoading}>
                {t('إلغاء')}
              </Button>
              <Button variant="primary" onClick={handleGrantSubscription} loading={grantLoading}>
                {t('تأكيد التفعيل')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
