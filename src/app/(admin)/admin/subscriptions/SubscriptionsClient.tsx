'use client'

import { useState, useCallback, useEffect } from 'react'
import Link from 'next/link'
import { ChevronLeft, ChevronRight, Loader2, CalendarPlus, XCircle, Receipt, FileText, ExternalLink, Copy, Undo2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useToast } from '@/components/ui/Toast'
import { useI18n } from '@/components/I18nProvider'
import { fmtDate } from '@/lib/format-localized'

interface SubscriptionRow {
  id: string
  userId: string | null
  user: { id: string; email: string; displayName: string | null } | null
  planId: string
  plan: { id: string; name: string; priceEgp: number; priceEgpAnnual: number | null } | null
  status: string
  paymentProvider: string | null
  paymentId: string | null
  amountEgp: number | null
  startedAt: string
  expiresAt: string | null
  canceledAt: string | null
  lastPayment: { id: string; amountEgp: number; paidAt: string | null; refundedEgp: number; refundableEgp?: number; refundEligible?: boolean; refundDaysLeft?: number } | null
}

interface SubscriptionsClientProps {
  initialData: {
    subscriptions: SubscriptionRow[]
    total: number
    totalPages: number
  }
}

const STATUS_FILTERS = ['active', 'trialing', 'past_due', 'canceled', 'expired'] as const

export function SubscriptionsClient({ initialData }: SubscriptionsClientProps) {
  const { t, dir } = useI18n()
  const { toast } = useToast()
  const [rows, setRows] = useState<SubscriptionRow[]>(initialData.subscriptions)
  const [total, setTotal] = useState(initialData.total)
  const [totalPages, setTotalPages] = useState(initialData.totalPages)
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState('')
  const [loading, setLoading] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)

  const [activeModal, setActiveModal] = useState<{
    row: SubscriptionRow
    action: 'extend' | 'cancel'
  } | null>(null)
  const [days, setDays] = useState('30')
  const [note, setNote] = useState('')

  // Invoice renewal: one XPay invoice per subscription, sent to the customer.
  const [invoiceRow, setInvoiceRow] = useState<SubscriptionRow | null>(null)
  const [invoiceCycle, setInvoiceCycle] = useState<'monthly' | 'annual'>('monthly')
  const [invoiceBusy, setInvoiceBusy] = useState(false)
  const [invoiceResult, setInvoiceResult] = useState<{ url: string; amount: number } | null>(null)
  const [invoiceAmountInput, setInvoiceAmountInput] = useState('')

  const invoiceAmount = (row: SubscriptionRow, cycle: 'monthly' | 'annual') => {
    if (!row.plan) return 0
    return cycle === 'annual' ? row.plan.priceEgpAnnual ?? row.plan.priceEgp : row.plan.priceEgp
  }

  const openInvoice = (row: SubscriptionRow) => {
    setInvoiceRow(row)
    setInvoiceCycle('monthly')
    setInvoiceResult(null)
    setInvoiceAmountInput('')
  }

  // Refunds: money back through XPay. The subscription is not touched here.
  const [refundRow, setRefundRow] = useState<SubscriptionRow | null>(null)
  const [refundAmount, setRefundAmount] = useState('')
  const [refundReason, setRefundReason] = useState('')
  const [refundBusy, setRefundBusy] = useState(false)

  const openRefund = (row: SubscriptionRow) => {
    setRefundRow(row)
    setRefundAmount(
      row.lastPayment
        ? String(
            typeof row.lastPayment.refundableEgp === 'number'
              ? row.lastPayment.refundableEgp
              : row.lastPayment.amountEgp - row.lastPayment.refundedEgp,
          )
        : '',
    )
    setRefundReason('')
  }

  const issueRefund = async () => {
    if (!refundRow?.lastPayment) return
    setRefundBusy(true)
    try {
      const res = await fetch('/admin/api/subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'refund',
          paymentId: refundRow.lastPayment.id,
          amountEgp: Number(refundAmount) || undefined,
          reason: refundReason,
        }),
      })
      const data = (await res.json().catch(() => ({}))) as { refundId?: string; amountEgp?: number; error?: string }
      if (!res.ok || !data.refundId) throw new Error(data.error || t('تعذر تنفيذ الاسترداد'))
      toast('success', t('تم تنفيذ الاسترداد بمبلغ {amount} ج.م', { amount: data.amountEgp ?? 0 }))
      setRefundRow(null)
      loadData(page, statusFilter)
    } catch (err) {
      toast('error', (err as Error).message)
    } finally {
      setRefundBusy(false)
    }
  }

  const issueInvoice = async () => {
    if (!invoiceRow) return
    setInvoiceBusy(true)
    try {
      const res = await fetch('/admin/api/subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'invoice',
          subscriptionId: invoiceRow.id,
          billingCycle: invoiceCycle,
          amountEgp: Number(invoiceAmountInput) > 0 ? Number(invoiceAmountInput) : undefined,
        }),
      })
      const data = (await res.json().catch(() => ({}))) as { invoiceUrl?: string; amountEgp?: number; error?: string }
      if (!res.ok || !data.invoiceUrl) throw new Error(data.error || t('تعذر إصدار الفاتورة'))
      setInvoiceResult({ url: data.invoiceUrl, amount: data.amountEgp ?? invoiceAmount(invoiceRow, invoiceCycle) })
      toast('success', t('تم إصدار الفاتورة وإرسالها للعميل'))
      loadData(page, statusFilter)
    } catch (err) {
      toast('error', (err as Error).message)
    } finally {
      setInvoiceBusy(false)
    }
  }

  useEffect(() => {
    if (!activeModal) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveModal(null)
        setNote('')
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [activeModal])

  const loadData = useCallback(async (newPage = page, newStatus = statusFilter) => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: newPage.toString() })
      if (newStatus) params.set('status', newStatus)

      const res = await fetch(`/admin/api/subscriptions?${params.toString()}`)
      if (!res.ok) throw new Error(t('فشل جلب البيانات'))
      const data = await res.json()
      setRows(data.subscriptions)
      setTotal(data.total)
      setTotalPages(data.totalPages)
      setPage(newPage)
    } catch (err) {
      toast('error', (err as Error).message)
    } finally {
      setLoading(false)
    }
  }, [page, statusFilter, toast, t])

  const handleStatusFilter = (status: string) => {
    const next = status === statusFilter ? '' : status
    setStatusFilter(next)
    loadData(1, next)
  }

  const handleExecute = async () => {
    if (!activeModal) return
    const { row, action } = activeModal
    if (!row.userId) {
      toast('error', t('هذا الاشتراك غير مرتبط بمستخدم'))
      return
    }
    setBusyId(row.id)
    try {
      const res = await fetch('/admin/api/subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: row.userId,
          action,
          days: action === 'extend' ? Number(days) : undefined,
          note,
        }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || t('فشلت العملية'))
      }
      toast('success', action === 'extend' ? t('تم تمديد الاشتراك') : t('تم إلغاء الاشتراك'))
      setActiveModal(null)
      setNote('')
      loadData(page, statusFilter)
    } catch (err) {
      toast('error', (err as Error).message)
    } finally {
      setBusyId(null)
    }
  }

  const statusLabel = (status: string) => {
    switch (status) {
      case 'active': return t('نشط')
      case 'trialing': return t('تجريبي')
      case 'past_due': return t('متأخر السداد')
      case 'canceled': return t('ملغي')
      case 'expired': return t('منتهي')
      case 'pending': return t('Pending')
      default: return status
    }
  }

  const planLabel = (name?: string | null) => {
    if (!name) return '—'
    if (name === 'free') return t('Free')
    if (name === 'pro') return t('Pro')
    if (name === 'team') return t('Team')
    return name
  }

  const statusBadge = (status: string) => {
    const tone =
      status === 'active' ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-500'
        : status === 'trialing' ? 'border-blue-500/20 bg-blue-500/10 text-blue-500'
        : status === 'past_due' ? 'border-amber-500/20 bg-amber-500/10 text-amber-500'
        : 'border-[var(--color-border)] bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)]'
    return <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${tone}`}>{statusLabel(status)}</span>
  }

  return (
    <div className="min-h-screen space-y-6 p-4 lg:p-6" dir={dir}>
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)] text-balance">{t('الاشتراكات')}</h1>
        <p className="text-sm text-[var(--color-text-muted)]">{t('كل اشتراكات المنصة: الخطة، الحالة، المبلغ، تاريخ البداية والانتهاء، والتمديد أو الإلغاء.')}</p>
      </div>

      <Card className="glass-card shadow-xs">
        <div className="space-y-4">
          <div className="flex items-center gap-2 overflow-x-auto">
            <button
              onClick={() => handleStatusFilter('')}
              className={`px-3 py-1.5 text-xs font-medium rounded-[var(--radius-sm)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                !statusFilter ? 'bg-[var(--color-primary)] text-white' : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
              }`}
            >
              {t('الكل')}
            </button>
            {STATUS_FILTERS.map((status) => (
              <button
                key={status}
                onClick={() => handleStatusFilter(status)}
                className={`px-3 py-1.5 text-xs font-medium rounded-[var(--radius-sm)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                  statusFilter === status ? 'bg-[var(--color-primary)] text-white' : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
                }`}
              >
                {statusLabel(status)}
              </button>
            ))}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right" aria-label={t('جدول الاشتراكات')}>
              <thead>
                <tr className="border-b border-[var(--color-border)]">
                  <th scope="col" className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]">{t('المستخدم')}</th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]">{t('الخطة')}</th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]">{t('الحالة')}</th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]">{t('المبلغ')}</th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]">{t('البداية')}</th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]">{t('الانتهاء')}</th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]">{t('الإجراءات')}</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center">
                      <Loader2 className="mx-auto h-6 w-6 animate-spin text-[var(--color-text-muted)]" aria-hidden="true" />
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-sm text-[var(--color-text-muted)]">{t('لا توجد اشتراكات مطابقة')}</td>
                  </tr>
                ) : (
                  rows.map((row) => (
                    <tr key={row.id} className="border-b border-[var(--color-border)] transition-colors hover:bg-[var(--color-surface-secondary)]">
                      <td className="px-4 py-4">
                        {row.user ? (
                          <Link href={`/admin/users/${row.user.id}`} className="block max-w-[220px] truncate text-sm font-semibold text-[var(--color-text-primary)] hover:text-[var(--color-primary)] hover:underline">
                            {row.user.displayName || row.user.email}
                          </Link>
                        ) : (
                          <span className="text-sm text-[var(--color-text-muted)]">{t('بدون مستخدم')}</span>
                        )}
                        {row.user && <p className="max-w-[220px] truncate text-xs text-[var(--color-text-muted)]">{row.user.email}</p>}
                      </td>
                      <td className="px-4 py-4 text-sm text-[var(--color-text-secondary)]">{planLabel(row.plan?.name)}</td>
                      <td className="px-4 py-4">{statusBadge(row.status)}</td>
                      <td className="whitespace-nowrap px-4 py-4 text-sm tabular-nums text-[var(--color-text-secondary)]">
                        {row.amountEgp === null ? '—' : `${row.amountEgp} ${t('ج.م')}`}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-sm tabular-nums text-[var(--color-text-secondary)]">{fmtDate(row.startedAt, { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                      <td className="whitespace-nowrap px-4 py-4 text-sm tabular-nums text-[var(--color-text-secondary)]">
                        {row.expiresAt ? fmtDate(row.expiresAt, { day: 'numeric', month: 'short', year: 'numeric' }) : t('مفتوح')}
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            variant="secondary"
                            className="h-8 px-2.5 text-xs shrink-0 whitespace-nowrap"
                            loading={busyId === row.id}
                            onClick={() => setActiveModal({ row, action: 'extend' })}
                          >
                            <CalendarPlus className="ml-1 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            {t('تمديد')}
                          </Button>
                          {row.status !== 'canceled' && (
                            <Button
                              variant="ghost"
                              className="h-8 px-2.5 text-xs text-red-500 hover:text-red-400"
                              onClick={() => setActiveModal({ row, action: 'cancel' })}
                            >
                              <XCircle className="ml-1 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              {t('إلغاء')}
                            </Button>
                          )}
                          {row.plan && row.plan.name !== 'free' && (
                            <Button
                              variant="secondary"
                              className="h-8 px-2.5 text-xs shrink-0 whitespace-nowrap"
                              onClick={() => openInvoice(row)}
                            >
                              <FileText className="ml-1 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              {t('فاتورة')}
                            </Button>
                          )}
                          {row.lastPayment && row.lastPayment.refundedEgp < row.lastPayment.amountEgp && row.lastPayment.refundEligible !== false && (
                            <Button
                              variant="ghost"
                              className="h-8 px-2.5 text-xs text-amber-600 hover:text-amber-500"
                              onClick={() => openRefund(row)}
                            >
                              <Undo2 className="ml-1 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              {t('استرداد')}
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-[var(--color-border)] pt-4">
              <p className="text-sm tabular-nums text-[var(--color-text-muted)]">
                {t('عرض {page} من {totalPages} صفحات ({total} اشتراك)', { page, totalPages, total })}
              </p>
              <div className="flex items-center gap-2">
                <Button variant="ghost" onClick={() => loadData(page - 1)} disabled={page <= 1 || loading} aria-label={t('الصفحة السابقة')} className="h-8 w-8 p-0">
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
                <span className="text-sm tabular-nums text-[var(--color-text-secondary)]">{page}</span>
                <Button variant="ghost" onClick={() => loadData(page + 1)} disabled={page >= totalPages || loading} aria-label={t('الصفحة التالية')} className="h-8 w-8 p-0">
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}

          <p className="flex items-center gap-2 border-t border-[var(--color-border)] pt-4 text-xs text-[var(--color-text-muted)]">
            <Receipt className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {t('التجديد بالفواتير عبر XPay: من زر «فاتورة» بتصدر فاتورة على إيميل العميل، والاشتراك يتمدد تلقائيًا أول ما يدفع.')}
          </p>
        </div>
      </Card>

      {invoiceRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm overscroll-contain" role="dialog" aria-modal="true" aria-labelledby="invoice-modal-title">
          <div className="w-full max-w-md space-y-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-2xl">
            <h3 id="invoice-modal-title" className="text-lg font-bold text-[var(--color-text-primary)] text-balance">
              {t('إصدار فاتورة تجديد')}
            </h3>
            <p className="text-sm text-[var(--color-text-muted)]">
              {invoiceRow.user?.email || t('بدون مستخدم')} · {planLabel(invoiceRow.plan?.name)}
            </p>

            {invoiceResult ? (
              <div className="space-y-3">
                <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-600">
                  {t('الفاتورة جاهزة واتبعت للعميل على الإيميل.')}
                </p>
                <p className="text-sm tabular-nums text-[var(--color-text-secondary)]">
                  {t('المبلغ:')} {invoiceResult.amount} {t('ج.م')}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={invoiceResult.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-2 text-xs font-semibold text-[var(--color-text-primary)] hover:bg-[var(--color-surface-secondary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                  >
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {t('فتح صفحة الفاتورة')}
                  </a>
                  <Button
                    variant="ghost"
                    className="h-8 px-2.5 text-xs shrink-0 whitespace-nowrap"
                    onClick={() => {
                      navigator.clipboard.writeText(invoiceResult.url)
                      toast('success', t('تم نسخ رابط الفاتورة'))
                    }}
                  >
                    <Copy className="ml-1 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {t('نسخ الرابط')}
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-[var(--color-text-secondary)]">{t('دورة الفاتورة')}</span>
                  <div className="flex gap-2">
                    {(['monthly', 'annual'] as const).map((cycle) => (
                      <button
                        key={cycle}
                        type="button"
                        onClick={() => setInvoiceCycle(cycle)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-[var(--radius-sm)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                          invoiceCycle === cycle ? 'bg-[var(--color-primary)] text-white' : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
                        }`}
                      >
                        {cycle === 'monthly' ? t('شهري') : t('سنوي')}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-1">
                  <label htmlFor="invoice-amount" className="text-xs font-semibold text-[var(--color-text-secondary)] block">
                    {t('المبلغ (اختياري — أقل من سعر الخطة عند خصم رصيد التقسيط)')}
                  </label>
                  <input
                    id="invoice-amount"
                    type="number"
                    min={1}
                    max={invoiceAmount(invoiceRow, invoiceCycle)}
                    value={invoiceAmountInput}
                    onChange={(e) => setInvoiceAmountInput(e.target.value)}
                    placeholder={String(invoiceAmount(invoiceRow, invoiceCycle))}
                    className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm tabular-nums text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                  />
                </div>
                <p className="text-sm tabular-nums text-[var(--color-text-secondary)]">
                  {t('المبلغ:')} {Number(invoiceAmountInput) > 0 ? Number(invoiceAmountInput) : invoiceAmount(invoiceRow, invoiceCycle)} {t('ج.م')}
                </p>
                <p className="text-xs text-[var(--color-text-muted)]">
                  {t('بتتبعت على إيميل العميل، والاشتراك يتمدد تلقائيًا بعد الدفع.')}
                </p>
              </>
            )}

            <div className="flex justify-end gap-2">
              <Button
                variant="ghost"
                disabled={invoiceBusy}
                onClick={() => {
                  setInvoiceRow(null)
                  setInvoiceResult(null)
                }}
              >
                {invoiceResult ? t('إغلاق') : t('إلغاء')}
              </Button>
              {!invoiceResult && (
                <Button variant="primary" loading={invoiceBusy} onClick={issueInvoice}>
                  {t('إصدار وإرسال')}
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {refundRow && refundRow.lastPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm overscroll-contain" role="dialog" aria-modal="true" aria-labelledby="refund-modal-title">
          <div className="w-full max-w-md space-y-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-2xl">
            <h3 id="refund-modal-title" className="text-lg font-bold text-[var(--color-text-primary)] text-balance">
              {t('استرداد دفعة')}
            </h3>
            <p className="text-sm text-[var(--color-text-muted)]">
              {refundRow.user?.email || t('بدون مستخدم')} · {planLabel(refundRow.plan?.name)}
            </p>
            <p className="text-xs tabular-nums text-[var(--color-text-secondary)]">
              {t('المدفوع: {amount} ج.م · المسترد سابقًا: {refunded} ج.م', {
                amount: refundRow.lastPayment.amountEgp,
                refunded: refundRow.lastPayment.refundedEgp,
              })}
            </p>

            <p className="rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/50 px-3 py-2 text-xs text-[var(--color-text-secondary)]">
              {t('سياسة الاسترداد: خلال 7 أيام من الدفع يترجع الباقي من الشهر محسوب بالأيام. بعد كده مفيش استرداد.')}
              {typeof refundRow.lastPayment.refundableEgp === 'number' && (
                <span className="mt-1 block font-semibold tabular-nums text-[var(--color-text-primary)]">
                  {t('المتاح للاسترداد الآن: {amount} ج.م', { amount: refundRow.lastPayment.refundableEgp })}
                  {typeof refundRow.lastPayment.refundDaysLeft === 'number' ? ` · ${t('باقي {days} يوم من الشهر', { days: refundRow.lastPayment.refundDaysLeft })}` : ''}
                </span>
              )}
            </p>

            <div className="space-y-1.5">
              <label htmlFor="refund-amount" className="text-xs font-semibold text-[var(--color-text-secondary)]">{t('المبلغ المطلوب استرده')}</label>
              <input
                id="refund-amount"
                type="number"
                min={1}
                max={
                  typeof refundRow.lastPayment.refundableEgp === 'number'
                    ? refundRow.lastPayment.refundableEgp
                    : refundRow.lastPayment.amountEgp - refundRow.lastPayment.refundedEgp
                }
                value={refundAmount}
                onChange={(e) => setRefundAmount(e.target.value)}
                className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm tabular-nums text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="refund-reason" className="text-xs font-semibold text-[var(--color-text-secondary)]">{t('السبب (يسجل في سجل التدقيق)')}</label>
              <input
                id="refund-reason"
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
              />
            </div>

            <p className="text-xs text-[var(--color-text-muted)]">
              {t('المبلغ بيرجع على وسيلة الدفع الأصلية عند XPay، والاشتراك مش بيتغير تلقائيًا.')}
            </p>

            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setRefundRow(null)} disabled={refundBusy}>
                {t('إلغاء')}
              </Button>
              <Button variant="primary" loading={refundBusy} onClick={issueRefund}>
                {t('تنفيذ الاسترداد')}
              </Button>
            </div>
          </div>
        </div>
      )}

      {activeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm overscroll-contain" role="dialog" aria-modal="true" aria-labelledby="subscription-modal-title">
          <div className="w-full max-w-md space-y-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-2xl">
            <h3 id="subscription-modal-title" className="text-lg font-bold text-[var(--color-text-primary)] text-balance">
              {activeModal.action === 'extend' ? t('تمديد الاشتراك') : t('إلغاء الاشتراك')}
            </h3>
            <p className="text-sm text-[var(--color-text-muted)]">
              {activeModal.row.user?.email || t('بدون مستخدم')} · {planLabel(activeModal.row.plan?.name)}
            </p>

            {activeModal.action === 'extend' && (
              <div className="space-y-1.5">
                <label htmlFor="extend-days" className="text-xs font-semibold text-[var(--color-text-secondary)]">{t('عدد الأيام')}</label>
                <input
                  id="extend-days"
                  name="days"
                  type="number"
                  min={1}
                  max={400}
                  value={days}
                  onChange={(e) => setDays(e.target.value)}
                  className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="subscription-note" className="text-xs font-semibold text-[var(--color-text-secondary)]">{t('ملاحظة (اختياري)')}</label>
              <input
                id="subscription-note"
                name="note"
                type="text"
                placeholder={t('اكتب السبب هنا…')}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
              />
            </div>

            <div className="flex justify-end gap-3 pt-3">
              <Button variant="ghost" onClick={() => { setActiveModal(null); setNote('') }} disabled={busyId !== null}>{t('إلغاء')}</Button>
              <Button variant={activeModal.action === 'cancel' ? 'danger' : 'primary'} onClick={handleExecute} loading={busyId === activeModal.row.id}>{t('تأكيد')}</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
