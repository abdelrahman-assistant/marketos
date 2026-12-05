'use client'

import { useState, useCallback, useEffect } from 'react'
import Link from 'next/link'
import { Search, Building2, ChevronLeft, ChevronRight, ShieldAlert, Archive, RotateCcw, CheckCircle, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useToast } from '@/components/ui/Toast'
import { useI18n } from '@/components/I18nProvider'

interface WorkspaceItem {
  id: string
  name: string
  owner: { id: string; email: string; displayName: string | null }
  membersCount: number
  contentCount: number
  status: 'active' | 'suspended' | 'archived'
  createdAt: string
}

interface WorkspacesClientProps {
  initialData: {
    workspaces: WorkspaceItem[]
    total: number
    totalPages: number
  }
}

export function WorkspacesClient({ initialData }: WorkspacesClientProps) {
  const { t, dir, lang } = useI18n()
  const { toast } = useToast()
  const [workspaces, setWorkspaces] = useState<WorkspaceItem[]>(initialData.workspaces)
  const [total, setTotal] = useState(initialData.total)
  const [totalPages, setTotalPages] = useState(initialData.totalPages)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [loading, setLoading] = useState(false)

  // Action Dialog State
  const [activeModal, setActiveModal] = useState<{
    workspaceId: string
    workspaceName: string
    action: 'suspend' | 'unsuspend' | 'archive' | 'restore'
  } | null>(null)
  const [reason, setReason] = useState('')
  const [actionLoading, setActionLoading] = useState(false)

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

  const loadData = useCallback(async (newPage = page, newSearch = search, newStatus = statusFilter) => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: newPage.toString(),
      })
      if (newSearch) params.set('search', newSearch)
      if (newStatus) params.set('status', newStatus)

      const res = await fetch(`/admin/api/workspaces?${params.toString()}`)
      if (!res.ok) throw new Error(t('فشل جلب البيانات'))
      const data = await res.json()
      setWorkspaces(data.workspaces)
      setTotal(data.total)
      setTotalPages(data.totalPages)
      setPage(newPage)
    } catch (err) {
      toast('error', (err as Error).message)
    } finally {
      setLoading(false)
    }
  }, [page, search, statusFilter, toast])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    loadData(1, search, statusFilter)
  }

  const handleStatusFilter = (status: string) => {
    const nextStatus = status === statusFilter ? '' : status
    setStatusFilter(nextStatus)
    loadData(1, search, nextStatus)
  }

  const handleExecuteAction = async () => {
    if (!activeModal) return
    setActionLoading(true)
    try {
      const res = await fetch('/admin/api/workspaces', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId: activeModal.workspaceId,
          action: activeModal.action,
          reason,
        }),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || t('فشلت العملية'))
      }
      toast('success', t('تم تحديث حالة مساحة العمل بنجاح'))
      setActiveModal(null)
      setReason('')
      loadData(page, search, statusFilter)
    } catch (err) {
      toast('error', (err as Error).message)
    } finally {
      setActionLoading(false)
    }
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString((lang === 'en' ? 'en-US' : 'ar-EG-u-nu-latn'), {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }

  const getStatusBadge = (status: WorkspaceItem['status']) => {
    switch (status) {
      case 'active':
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">{t('نشط')}</span>
      case 'suspended':
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full bg-amber-500/10 text-amber-500 border border-amber-500/20">{t('معلّق')}</span>
      case 'archived':
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full bg-zinc-500/10 text-zinc-400 border border-zinc-500/20">{t('مؤرشف')}</span>
    }
  }

  return (
    <div className="min-h-screen space-y-6 p-4 lg:p-6" dir={dir}>
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)] text-balance">
          {t('مساحات العمل')}
        </h1>
        <p className="text-sm text-[var(--color-text-muted)]">{t('إدارة ومراقبة مساحات العمل الخاصة بالمستخدمين عبر المنصة.')}</p>
      </div>

      <Card className="glass-card shadow-xs">
        <div className="space-y-4">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <form onSubmit={handleSearch} className="flex-1" aria-label={t('البحث في مساحات العمل')}>
              <div className="relative">
                <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)] pointer-events-none" aria-hidden="true" />
                <input
                  id="workspace-search"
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
                onClick={() => handleStatusFilter('')}
                className={`px-3 py-1.5 text-xs font-medium rounded-[var(--radius-sm)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                  !statusFilter ? 'bg-[var(--color-primary)] text-white' : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
                }`}
              >
                {t('الكل')}
              </button>
              <button
                onClick={() => handleStatusFilter('active')}
                className={`px-3 py-1.5 text-xs font-medium rounded-[var(--radius-sm)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                  statusFilter === 'active' ? 'bg-[var(--color-primary)] text-white' : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
                }`}
              >
                {t('النشطة')}
              </button>
              <button
                onClick={() => handleStatusFilter('suspended')}
                className={`px-3 py-1.5 text-xs font-medium rounded-[var(--radius-sm)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                  statusFilter === 'suspended' ? 'bg-[var(--color-primary)] text-white' : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
                }`}
              >
                {t('المعلّقة')}
              </button>
              <button
                onClick={() => handleStatusFilter('archived')}
                className={`px-3 py-1.5 text-xs font-medium rounded-[var(--radius-sm)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                  statusFilter === 'archived' ? 'bg-[var(--color-primary)] text-white' : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
                }`}
              >
                {t('المؤرشفة')}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right" aria-label={t('جدول مساحات العمل')}>
              <thead>
                <tr className="border-b border-[var(--color-border)]">
                  <th scope="col" className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]">{t('مساحة العمل')}</th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]">{t('المالك')}</th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]">{t('الأعضاء')}</th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]">{t('المحتوى')}</th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]">{t('الحالة')}</th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]">{t('تاريخ الإنشاء')}</th>
                  <th scope="col" className="px-4 py-3 text-xs font-medium uppercase tracking-wider text-[var(--color-text-muted)]">{t('الإجراءات')}</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto text-[var(--color-text-muted)]" aria-hidden="true" />
                    </td>
                  </tr>
                ) : workspaces.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-sm text-[var(--color-text-muted)]">
                      {t('لا توجد مساحات عمل مطابقة')}
                    </td>
                  </tr>
                ) : (
                  workspaces.map((w) => (
                    <tr key={w.id} className="border-b border-[var(--color-border)] hover:bg-[var(--color-surface-secondary)] transition-colors">
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
                            <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                          </div>
                          <Link href={`/admin/workspaces/${w.id}`} className="font-semibold text-sm text-[var(--color-text-primary)] hover:text-[var(--color-primary)] hover:underline">{w.name}</Link>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-sm text-[var(--color-text-secondary)]">
                        <div>
                          <p className="font-medium text-[var(--color-text-primary)]">{w.owner.displayName || t('بدون اسم')}</p>
                          <p className="text-xs text-[var(--color-text-muted)]">{w.owner.email}</p>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-sm text-[var(--color-text-secondary)] tabular-nums">{w.membersCount}</td>
                      <td className="px-4 py-4 text-sm text-[var(--color-text-secondary)] tabular-nums">{w.contentCount}</td>
                      <td className="px-4 py-4">{getStatusBadge(w.status)}</td>
                      <td className="px-4 py-4 text-sm text-[var(--color-text-secondary)] tabular-nums whitespace-nowrap">{formatDate(w.createdAt)}</td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          {w.status === 'suspended' ? (
                            <Button
                              variant="secondary"
                              className="h-8 px-2.5 text-xs text-emerald-500 hover:text-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                              onClick={() => setActiveModal({ workspaceId: w.id, workspaceName: w.name, action: 'unsuspend' })}
                            >
                              <CheckCircle className="h-3.5 w-3.5 ml-1 shrink-0" aria-hidden="true" />
                              {t('إلغاء التعليق')}
                            </Button>
                          ) : (
                            <Button
                              variant="secondary"
                              className="h-8 px-2.5 text-xs text-amber-500 hover:text-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                              onClick={() => setActiveModal({ workspaceId: w.id, workspaceName: w.name, action: 'suspend' })}
                            >
                              <ShieldAlert className="h-3.5 w-3.5 ml-1 shrink-0" aria-hidden="true" />
                              {t('تعليق')}
                            </Button>
                          )}

                          {w.status === 'archived' ? (
                            <Button
                              variant="ghost"
                              className="h-8 px-2.5 text-xs text-blue-500 hover:text-blue-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                              onClick={() => setActiveModal({ workspaceId: w.id, workspaceName: w.name, action: 'restore' })}
                            >
                              <RotateCcw className="h-3.5 w-3.5 ml-1 shrink-0" aria-hidden="true" />
                              {t('استعادة')}
                            </Button>
                          ) : (
                            <Button
                              variant="ghost"
                              className="h-8 px-2.5 text-xs text-zinc-400 hover:text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400"
                              onClick={() => setActiveModal({ workspaceId: w.id, workspaceName: w.name, action: 'archive' })}
                            >
                              <Archive className="h-3.5 w-3.5 ml-1 shrink-0" aria-hidden="true" />
                              {t('أرشفة')}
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
            <div className="flex items-center justify-between pt-4 border-t border-[var(--color-border)]">
              <p className="text-sm text-[var(--color-text-muted)] tabular-nums">
                {t('عرض {page} من {totalPages} صفحات ({total} مساحة عمل)', {page, totalPages, total})}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  onClick={() => loadData(page - 1)}
                  disabled={page <= 1 || loading}
                  aria-label={t('الصفحة السابقة')}
                  className="h-8 w-8 p-0"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
                <span className="text-sm text-[var(--color-text-secondary)] tabular-nums">{page}</span>
                <Button
                  variant="ghost"
                  onClick={() => loadData(page + 1)}
                  disabled={page >= totalPages || loading}
                  aria-label={t('الصفحة التالية')}
                  className="h-8 w-8 p-0"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Confirmation Modal */}
      {activeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overscroll-contain"
          role="dialog"
          aria-modal="true"
          aria-labelledby="workspace-modal-title"
        >
          <div className="w-full max-w-md bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-6 shadow-2xl space-y-4">
            <h3 id="workspace-modal-title" className="text-lg font-bold text-[var(--color-text-primary)] text-balance">
              {activeModal.action === 'suspend' && t('تأكيد تعليق مساحة العمل')}
              {activeModal.action === 'unsuspend' && t('تأكيد إلغاء تعليق مساحة العمل')}
              {activeModal.action === 'archive' && t('تأكيد أرشفة مساحة العمل')}
              {activeModal.action === 'restore' && t('تأكيد استعادة مساحة العمل')}
            </h3>
            <p className="text-sm text-[var(--color-text-muted)]">
              {t('هل أنت متأكد من رغبتك في تطبيق هذا الإجراء على مساحة العمل:')} <strong className="text-[var(--color-text-primary)]">{activeModal.workspaceName}</strong>
            </p>

            <div className="space-y-1.5">
              <label htmlFor="workspace-action-reason" className="text-xs font-semibold text-[var(--color-text-secondary)]">
                {t('سبب الإجراء (اختياري)')}
              </label>
              <input
                id="workspace-action-reason"
                name="reason"
                type="text"
                placeholder={t('اكتب السبب هنا…')}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
              />
            </div>

            <div className="flex justify-end gap-3 pt-3">
              <Button
                variant="ghost"
                onClick={() => {
                  setActiveModal(null)
                  setReason('')
                }}
                disabled={actionLoading}
              >
                {t('إلغاء')}
              </Button>
              <Button
                variant={activeModal.action === 'suspend' || activeModal.action === 'archive' ? 'danger' : 'primary'}
                onClick={handleExecuteAction}
                loading={actionLoading}
              >
                {t('تأكيد')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
