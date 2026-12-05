'use client'

import { useState, useCallback, useEffect } from 'react'
import Link from 'next/link'
import { Search, UserRound, ChevronLeft, ChevronRight, ShieldAlert, CheckCircle, Loader2 } from 'lucide-react'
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

interface SubscriptionItem {
  id: string
  plan_name: string
  status: string
  started_at: string
  expires_at: string | null
  amount_egp: number | null
}

interface UserItem {
  id: string
  email: string
  display_name: string | null
  avatar_url: string | null
  created_at: string
  last_login: string | null
  status: 'active' | 'inactive' | 'suspended'
  current_plan: string
  workspaces_count: number
  subscriptions: SubscriptionItem[]
}

interface UsersClientProps {
  initialData: {
    users: UserItem[]
    total: number
    totalPages: number
  }
  plans: { name: string; isActive: boolean }[]
}

export function UsersClient({ initialData, plans }: UsersClientProps) {
  const { t, dir } = useI18n()
  const { toast } = useToast()
  const [users, setUsers] = useState<UserItem[]>(initialData.users)
  const [total, setTotal] = useState(initialData.total)
  const [totalPages, setTotalPages] = useState(initialData.totalPages)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [planFilter, setPlanFilter] = useState('')
  const [loading, setLoading] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)

  const [activeModal, setActiveModal] = useState<{
    userId: string
    userEmail: string
    action: 'suspend' | 'unsuspend'
  } | null>(null)
  const [reason, setReason] = useState('')

  useEffect(() => {
    if (!activeModal) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveModal(null)
        setReason('')
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [activeModal])

  const loadData = useCallback(async (newPage = page, newSearch = search, newPlan = planFilter) => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: newPage.toString() })
      if (newSearch) params.set('search', newSearch)
      if (newPlan) params.set('plan', newPlan)

      const res = await fetch(`/admin/api/users?${params.toString()}`)
      if (!res.ok) throw new Error(t('فشل جلب البيانات'))
      const data = await res.json()
      setUsers(data.users)
      setTotal(data.total)
      setTotalPages(data.totalPages)
      setPage(newPage)
    } catch (err) {
      toast('error', (err as Error).message)
    } finally {
      setLoading(false)
    }
  }, [page, search, planFilter, toast, t])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    loadData(1, search, planFilter)
  }

  const handlePlanFilter = (plan: string) => {
    const next = plan === planFilter ? '' : plan
    setPlanFilter(next)
    loadData(1, search, next)
  }

  const handleExecuteAction = async () => {
    if (!activeModal) return
    setBusyId(activeModal.userId)
    try {
      const res = await fetch(`/admin/api/${activeModal.userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: activeModal.action, reason }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || t('فشلت العملية'))
      }
      toast('success', t('تم تحديث حالة المستخدم بنجاح'))
      setActiveModal(null)
      setReason('')
      loadData(page, search, planFilter)
    } catch (err) {
      toast('error', (err as Error).message)
    } finally {
      setBusyId(null)
    }
  }

  const getStatusBadge = (status: UserItem['status']) => {
    if (status === 'suspended') {
      return <span className="inline-flex items-center gap-1.5 rounded-full border border-red-500/20 bg-red-500/10 px-2.5 py-1 text-xs font-semibold text-red-500">{t('موقوف')}</span>
    }
    if (status === 'inactive') {
      return <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-500/20 bg-zinc-500/10 px-2.5 py-1 text-xs font-semibold text-[var(--color-text-muted)]">{t('غير مفعّل')}</span>
    }
    return <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-500">{t('نشط')}</span>
  }

  const getPlanBadge = (plan: string) => {
    const isFree = !plan || plan === 'free'
    return (
      <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${
        isFree
          ? 'border-[var(--color-border)] bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)]'
          : 'border-[var(--color-primary)]/25 bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
      }`}>
        {isFree ? t('مجاني') : planLabel(t, plan)}
      </span>
    )
  }

  const planChips = plans.filter((p) => p.isActive).map((p) => p.name)

  return (
    <div className="min-h-screen space-y-6 p-4 lg:p-6" dir={dir}>
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)] text-balance">{t('المستخدمون')}</h1>
        <p className="text-sm text-[var(--color-text-muted)]">{t('كل حسابات المنصة: الخطة، مساحات العمل، آخر دخول، وحالة الحساب.')}</p>
      </div>

      <Card className="glass-card shadow-xs">
        <div className="space-y-4">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <form onSubmit={handleSearch} className="flex-1" aria-label={t('البحث في المستخدمين')}>
              <div className="relative">
                <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]" aria-hidden="true" />
                <input
                  id="user-search"
                  name="search"
                  type="search"
                  aria-label={t('ابحث بالاسم أو البريد')}
                  placeholder={t('ابحث بالاسم أو البريد…')}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                  className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-10 py-2.5 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
                />
              </div>
            </form>

            <div className="flex items-center gap-2 overflow-x-auto">
              <button
                onClick={() => handlePlanFilter('')}
                className={`px-3 py-1.5 text-xs font-medium rounded-[var(--radius-sm)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                  !planFilter ? 'bg-[var(--color-primary)] text-white' : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
                }`}
              >
                {t('الكل')}
              </button>
              <button
                onClick={() => handlePlanFilter('free')}
                className={`px-3 py-1.5 text-xs font-medium rounded-[var(--radius-sm)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                  planFilter === 'free' ? 'bg-[var(--color-primary)] text-white' : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
                }`}
              >
                {t('مجاني')}
              </button>
              {planChips.filter((name) => name !== 'free').map((name) => (
                <button
                  key={name}
                  onClick={() => handlePlanFilter(name)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-[var(--radius-sm)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                    planFilter === name ? 'bg-[var(--color-primary)] text-white' : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
                  }`}
                >
                  {planLabel(t, name)}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right" aria-label={t('جدول المستخدمين')}>
              <thead>
                <tr className="border-b border-[var(--color-border)]">
                  <th scope="col" className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]">{t('المستخدم')}</th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]">{t('الخطة')}</th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]">{t('مساحات العمل')}</th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]">{t('الحالة')}</th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]">{t('آخر دخول')}</th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]">{t('تاريخ التسجيل')}</th>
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
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-sm text-[var(--color-text-muted)]">{t('لا يوجد مستخدمون مطابقون')}</td>
                  </tr>
                ) : (
                  users.map((u) => (
                    <tr key={u.id} className="border-b border-[var(--color-border)] transition-colors hover:bg-[var(--color-surface-secondary)]">
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
                            <UserRound className="h-4 w-4 shrink-0" aria-hidden="true" />
                          </div>
                          <div className="min-w-0">
                            <Link href={`/admin/users/${u.id}`} className="block truncate text-sm font-semibold text-[var(--color-text-primary)] hover:text-[var(--color-primary)] hover:underline">
                              {u.display_name || t('بدون اسم')}
                            </Link>
                            <p className="truncate text-xs text-[var(--color-text-muted)]">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">{getPlanBadge(u.current_plan)}</td>
                      <td className="px-4 py-4 text-sm tabular-nums text-[var(--color-text-secondary)]">{u.workspaces_count}</td>
                      <td className="px-4 py-4">{getStatusBadge(u.status)}</td>
                      <td className="whitespace-nowrap px-4 py-4 text-sm tabular-nums text-[var(--color-text-secondary)]">
                        {u.last_login ? fmtDate(u.last_login, { day: 'numeric', month: 'short', year: 'numeric' }) : t('لم يدخل بعد')}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-sm tabular-nums text-[var(--color-text-secondary)]">
                        {fmtDate(u.created_at, { day: 'numeric', month: 'short', year: 'numeric' })}
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <Link href={`/admin/users/${u.id}`}>
                            <Button variant="ghost" className="h-8 px-2.5 text-xs">{t('عرض')}</Button>
                          </Link>
                          {u.status === 'suspended' ? (
                            <Button
                              variant="secondary"
                              className="h-8 px-2.5 text-xs text-emerald-500 hover:text-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                              loading={busyId === u.id}
                              onClick={() => setActiveModal({ userId: u.id, userEmail: u.email, action: 'unsuspend' })}
                            >
                              <CheckCircle className="ml-1 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              {t('إلغاء الإيقاف')}
                            </Button>
                          ) : (
                            <Button
                              variant="secondary"
                              className="h-8 px-2.5 text-xs text-amber-500 hover:text-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                              onClick={() => setActiveModal({ userId: u.id, userEmail: u.email, action: 'suspend' })}
                            >
                              <ShieldAlert className="ml-1 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              {t('إيقاف')}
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
                {t('عرض {page} من {totalPages} صفحات ({total} مستخدم)', { page, totalPages, total })}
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
        </div>
      </Card>

      {activeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm overscroll-contain" role="dialog" aria-modal="true" aria-labelledby="user-modal-title">
          <div className="w-full max-w-md space-y-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-2xl">
            <h3 id="user-modal-title" className="text-lg font-bold text-[var(--color-text-primary)] text-balance">
              {activeModal.action === 'suspend' ? t('تأكيد إيقاف المستخدم') : t('تأكيد إلغاء إيقاف المستخدم')}
            </h3>
            <p className="text-sm text-[var(--color-text-muted)]">
              {t('هل أنت متأكد من رغبتك في تطبيق هذا الإجراء على المستخدم:')} <strong className="text-[var(--color-text-primary)]">{activeModal.userEmail}</strong>
            </p>

            <div className="space-y-1.5">
              <label htmlFor="user-action-reason" className="text-xs font-semibold text-[var(--color-text-secondary)]">{t('سبب الإجراء (اختياري)')}</label>
              <input
                id="user-action-reason"
                name="reason"
                type="text"
                placeholder={t('اكتب السبب هنا…')}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
              />
            </div>

            <div className="flex justify-end gap-3 pt-3">
              <Button variant="ghost" onClick={() => { setActiveModal(null); setReason('') }} disabled={busyId !== null}>{t('إلغاء')}</Button>
              <Button variant={activeModal.action === 'suspend' ? 'danger' : 'primary'} onClick={handleExecuteAction} loading={busyId === activeModal.userId}>{t('تأكيد')}</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
