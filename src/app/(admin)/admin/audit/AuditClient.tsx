'use client'

import { useState, useCallback } from 'react'
import { ChevronLeft, ChevronRight, Loader2, Shield } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useToast } from '@/components/ui/Toast'
import { useI18n } from '@/components/I18nProvider'

interface AuditLogItem {
  id: string
  adminId: string | null
  admin: { email: string; displayName: string | null } | null
  action: string
  targetType: string
  targetId: string | null
  targetUserId: string | null
  targetUser: { email: string; displayName: string | null } | null
  reason: string | null
  metadata: Record<string, unknown>
  createdAt: string
}

interface AuditClientProps {
  initialData: {
    logs: AuditLogItem[]
    total: number
    totalPages: number
  }
}

export function AuditClient({ initialData }: AuditClientProps) {
  const { t, dir, lang } = useI18n()
  const { toast } = useToast()
  const [logs, setLogs] = useState<AuditLogItem[]>(initialData.logs)
  const [total, setTotal] = useState(initialData.total)
  const [totalPages, setTotalPages] = useState(initialData.totalPages)
  const [page, setPage] = useState(1)
  const [actionFilter, setActionFilter] = useState('')
  const [loading, setLoading] = useState(false)

  const loadLogs = useCallback(async (newPage = page, newAction = actionFilter) => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: newPage.toString(), limit: '25' })
      if (newAction) params.set('action', newAction)
      const res = await fetch(`/admin/api/audit?${params.toString()}`)
      if (!res.ok) throw new Error(t('فشل جلب سجل العمليات'))
      const data = await res.json()
      setLogs(data.logs)
      setTotal(data.total)
      setTotalPages(data.totalPages)
      setPage(newPage)
    } catch (err) {
      toast('error', (err as Error).message)
    } finally {
      setLoading(false)
    }
  }, [page, actionFilter, toast])

  const handleActionFilter = (act: string) => {
    setActionFilter(act)
    loadLogs(1, act)
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString((lang === 'en' ? 'en-US' : 'ar-EG-u-nu-latn'), {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const getActionBadge = (action: string) => {
    if (action.includes('plan')) {
      return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-500/10 text-purple-400 border border-purple-500/20">{action}</span>
    }
    if (action.includes('suspend') || action.includes('archive')) {
      return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">{action}</span>
    }
    if (action.includes('setting')) {
      return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">{action}</span>
    }
    return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-zinc-500/10 text-zinc-300 border border-zinc-500/20">{action}</span>
  }

  return (
    <div className="min-h-screen space-y-6 p-4 lg:p-6" dir={dir}>
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)] text-balance">
          {t('سجل عمليات المشرفين')}
        </h1>
        <p className="text-sm text-[var(--color-text-muted)]">{t('تتبع جميع الإجراءات الإدارية، تعديلات الخطط، والأنشطة الرقابية.')}</p>
      </div>

      <Card className="glass-card shadow-xs">
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-2 overflow-x-auto">
              {[
                { label: t('جميع العمليات'), val: '' },
                { label: t('تغيير الخطط'), val: 'plan' },
                { label: t('مساحات العمل'), val: 'workspace' },
                { label: t('تعديل الإعدادات'), val: 'setting' },
                { label: t('الملاحظات'), val: 'note' },
              ].map((b) => (
                <button
                  key={b.val}
                  onClick={() => handleActionFilter(b.val)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                    actionFilter === b.val
                      ? 'bg-[var(--color-primary)] text-white'
                      : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right" aria-label={t('سجل عمليات المشرفين')}>
              <thead>
                <tr className="border-b border-[var(--color-border)]">
                  <th scope="col" className="px-4 py-3 text-xs font-semibold text-[var(--color-text-muted)]">{t('المشرف')}</th>
                  <th scope="col" className="px-4 py-3 text-xs font-semibold text-[var(--color-text-muted)]">{t('نوع الإجراء')}</th>
                  <th scope="col" className="px-4 py-3 text-xs font-semibold text-[var(--color-text-muted)]">{t('الهدف')}</th>
                  <th scope="col" className="px-4 py-3 text-xs font-semibold text-[var(--color-text-muted)]">{t('السبب والبيانات')}</th>
                  <th scope="col" className="px-4 py-3 text-xs font-semibold text-[var(--color-text-muted)]">{t('التاريخ والوقت')}</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto text-[var(--color-text-muted)]" aria-hidden="true" />
                    </td>
                  </tr>
                ) : logs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-sm text-[var(--color-text-muted)]">
                      {t('لا توجد عمليات مسجلة')}
                    </td>
                  </tr>
                ) : (
                  logs.map((l) => (
                    <tr key={l.id} className="border-b border-[var(--color-border)] hover:bg-[var(--color-surface-secondary)] transition-colors">
                      <td className="px-4 py-3 text-sm">
                        <div className="flex items-center gap-2">
                          <Shield className="w-4 h-4 text-[var(--color-primary)] shrink-0" aria-hidden="true" />
                          <div>
                            <p className="font-semibold text-[var(--color-text-primary)]">{l.admin?.displayName || t('المشرف')}</p>
                            <p className="text-xs text-[var(--color-text-muted)]">{l.admin?.email || t('النظام')}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm">{getActionBadge(l.action)}</td>
                      <td className="px-4 py-3 text-sm">
                        {l.targetUser ? (
                          <div>
                            <p className="font-medium text-[var(--color-text-primary)]">{l.targetUser.displayName || t('مستخدم')}</p>
                            <p className="text-xs text-[var(--color-text-muted)]">{l.targetUser.email}</p>
                          </div>
                        ) : l.targetId ? (
                          <span className="font-mono text-xs text-[var(--color-text-secondary)]">{l.targetType}: {l.targetId}</span>
                        ) : (
                          <span className="text-xs text-[var(--color-text-muted)]">{l.targetType}</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm max-w-xs min-w-0">
                        {l.reason && <p className="font-medium text-[var(--color-text-primary)] text-xs mb-1">{t('السبب: {reason}', {reason: l.reason})}</p>}
                        {l.metadata && Object.keys(l.metadata).length > 0 && (
                          <p className="font-mono text-[11px] text-[var(--color-text-muted)] truncate">
                            {JSON.stringify(l.metadata)}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--color-text-secondary)] whitespace-nowrap tabular-nums">
                        {formatDate(l.createdAt)}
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
                {t('صفحة {page} من {totalPages} ({total} عملية مسجلة)', {page, totalPages, total})}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  onClick={() => loadLogs(page - 1)}
                  disabled={page <= 1 || loading}
                  aria-label={t('الصفحة السابقة')}
                  className="h-8 w-8 p-0"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => loadLogs(page + 1)}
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
    </div>
  )
}
