'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { useI18n } from '@/components/I18nProvider'
import { addUserNote } from '@/lib/actions/admin'
import { fmtDate } from '@/lib/format-localized'
import type { AdminUser, AdminWorkspace, AdminUserNote } from '@/lib/actions/admin'

type Translate = (s: string) => string

const planLabel = (t: Translate, name?: string | null) => {
  if (!name) return '—'
  if (name === 'free') return t('Free')
  if (name === 'pro') return t('Pro')
  if (name === 'team') return t('Team')
  return name
}

const subStatusLabel = (t: Translate, status?: string | null) => {
  switch (status) {
    case 'active': return t('نشط')
    case 'trialing': return t('تجريبي')
    case 'past_due': return t('متأخر السداد')
    case 'canceled': return t('ملغي')
    case 'expired': return t('منتهي')
    case 'pending': return t('Pending')
    default: return status || '—'
  }
}

interface ProrationInfo {
  hasPaidCurrentSub: boolean
  unusedCreditEgp: number
  availableCreditEgp: number
  newPriceEgp: number
  creditAppliedEgp: number
  netDueEgp: number
  remainingDays: number
  totalDays: number
}

interface PlanOption {
  id: string
  name: string
}

interface Props {
  user: AdminUser
  workspaces: AdminWorkspace[]
  notes: AdminUserNote[]
  plans: PlanOption[]
}

export function UserDetailClient({ user, workspaces, notes: initialNotes, plans }: Props) {
  const { t } = useI18n()
  const { toast } = useToast()
  const router = useRouter()
  const [busy, setBusy] = useState<string | null>(null)
  const [notes, setNotes] = useState(initialNotes)
  const [noteText, setNoteText] = useState('')
  const [planName, setPlanName] = useState(user.current_plan)
  const [reason, setReason] = useState('')
  const [proration, setProration] = useState<ProrationInfo | null>(null)
  const [prorate, setProrate] = useState(true)
  const [confirmDelete, setConfirmDelete] = useState('')
  const [showDelete, setShowDelete] = useState(false)

  const suspended = user.status === 'suspended'

  const callApi = async (action: string, method: 'PATCH' | 'PUT' | 'DELETE' = 'PATCH', extra: Record<string, unknown> = {}) => {
    setBusy(action)
    try {
      const res = await fetch(`/admin/api/${user.id}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: method === 'DELETE' ? undefined : JSON.stringify({ action, ...extra }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Request failed')
      toast('success', t('تم تنفيذ الإجراء'))
      router.refresh()
      return true
    } catch (err) {
      toast('error', (err as Error).message)
      return false
    } finally {
      setBusy(null)
    }
  }

  useEffect(() => {
    let cancelled = false
    if (!planName || planName === user.current_plan || planName === 'free') {
      setProration(null)
      return
    }
    fetch(`/admin/api/${user.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'proration_preview', planName, billingCycle: 'monthly' }),
    })
      .then((r) => r.json())
      .then((d) => { if (!cancelled) setProration(d?.proration ?? null) })
      .catch(() => { if (!cancelled) setProration(null) })
    return () => { cancelled = true }
  }, [planName, user.id, user.current_plan])

  const changePlan = async () => {
    if (!planName || planName === user.current_plan) return
    setBusy('change_plan')
    try {
      const res = await fetch(`/admin/api/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'change_plan', planName, reason, prorate }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Request failed')
      const pr = data?.proration as ProrationInfo | null
      if (pr && pr.netDueEgp > 0) {
        toast('success', `${t('تم تغيير الخطة')} — ${t('متبقي للدفع')}: ${pr.netDueEgp} ${t('ج.م')}`)
      } else if (pr) {
        toast('success', `${t('تم تغيير الخطة')} — ${t('غطى الرصيد الدائن كامل المبلغ')}`)
      } else {
        toast('success', t('تم تنفيذ الإجراء'))
      }
      router.refresh()
    } catch (err) {
      toast('error', (err as Error).message)
    } finally {
      setBusy(null)
    }
  }

  const saveNote = async () => {
    if (!noteText.trim()) return
    setBusy('note')
    try {
      const result = await addUserNote(user.id, noteText.trim())
      if (result.error) throw new Error(result.error)
      setNotes([result.data as AdminUserNote, ...notes])
      setNoteText('')
      toast('success', t('تمت إضافة الملاحظة'))
    } catch (err) {
      toast('error', (err as Error).message)
    } finally {
      setBusy(null)
    }
  }

  const impersonate = async () => {
    setBusy('impersonate')
    try {
      const res = await fetch('/admin/api/impersonate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Failed')
      window.location.href = '/workspace'
    } catch (err) {
      toast('error', (err as Error).message)
      setBusy(null)
    }
  }

  const remove = async () => {
    if (confirmDelete !== user.email) return
    const ok = await callApi('delete', 'DELETE')
    if (ok) router.push('/admin')
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/admin" className="text-sm text-[var(--color-primary)] hover:underline">
          {t('← لوحة التحكم')}
        </Link>
        <h1 className="text-xl font-bold text-[var(--color-text-primary)]">{user.display_name || user.email}</h1>
        <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${suspended ? 'bg-red-500/10 text-red-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
          {suspended ? t('موقوف') : t('نشط')}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-6">
          <h3 className="text-base font-bold text-[var(--color-text-primary)] mb-4">{t('بيانات الحساب')}</h3>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-[var(--color-text-muted)]">{t('البريد الإلكتروني')}</dt><dd className="text-[var(--color-text-primary)]" dir="ltr">{user.email}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-[var(--color-text-muted)]">{t('الخطة الحالية')}</dt><dd className="text-[var(--color-text-primary)]">{planLabel(t, user.current_plan)}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-[var(--color-text-muted)]">{t('مساحات العمل')}</dt><dd className="text-[var(--color-text-primary)]">{user.workspaces_count}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-[var(--color-text-muted)]">{t('تاريخ التسجيل')}</dt><dd className="text-[var(--color-text-primary)]">{fmtDate(user.created_at, { year: 'numeric', month: 'short', day: 'numeric' })}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-[var(--color-text-muted)]">{t('آخر دخول')}</dt><dd className="text-[var(--color-text-primary)]">{user.last_login ? fmtDate(user.last_login, { year: 'numeric', month: 'short', day: 'numeric', time: true }) : t('لم يسجل دخول بعد')}</dd></div>
          </dl>

          <div className="mt-5 flex flex-wrap gap-2">
            {suspended ? (
              <Button variant="primary" loading={busy === 'unsuspend'} onClick={() => callApi('unsuspend')} className="px-4 py-2 text-sm">
                {t('إعادة تفعيل الحساب')}
              </Button>
            ) : (
              <Button variant="danger" loading={busy === 'suspend'} onClick={() => callApi('suspend', 'PATCH', { reason })} className="px-4 py-2 text-sm">
                {t('إيقاف الحساب')}
              </Button>
            )}
            <Button variant="secondary" loading={busy === 'resend_verification'} onClick={() => callApi('resend_verification')} className="px-4 py-2 text-sm">
              {t('إعادة إرسال التحقق')}
            </Button>
            <Button variant="secondary" loading={busy === 'impersonate'} onClick={impersonate} className="px-4 py-2 text-sm">
              {t('تسجيل الدخول كمستخدم')}
            </Button>
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="text-base font-bold text-[var(--color-text-primary)] mb-4">{t('الخطة والتجربة')}</h3>
          <div className="space-y-3">
            <div>
              <label htmlFor="plan-select" className="text-xs text-[var(--color-text-muted)] block mb-1">{t('تغيير الخطة')}</label>
              <select
                id="plan-select"
                value={planName}
                onChange={(e) => setPlanName(e.target.value)}
                className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
              >
                {plans.map((p) => (
                  <option key={p.id} value={p.name}>{planLabel(t, p.name)}</option>
                ))}
              </select>
            </div>
            {proration && planName !== 'free' && (
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-xs space-y-1.5">
                <div className="flex justify-between gap-3">
                  <span className="text-[var(--color-text-muted)]">{t('سعر الخطة الجديدة')}</span>
                  <span className="tabular-nums text-[var(--color-text-primary)]">{proration.newPriceEgp} {t('ج.م')}</span>
                </div>
                {proration.hasPaidCurrentSub && (
                  <div className="flex justify-between gap-3">
                    <span className="text-[var(--color-text-muted)]">
                      {t('رصيد غير مستخدم من الخطة الحالية')} ({proration.remainingDays}/{proration.totalDays} {t('يوم')})
                    </span>
                    <span className="tabular-nums text-[var(--color-text-primary)]">{proration.unusedCreditEgp} {t('ج.م')}</span>
                  </div>
                )}
                {proration.availableCreditEgp > 0 && (
                  <div className="flex justify-between gap-3">
                    <span className="text-[var(--color-text-muted)]">{t('رصيد دائن متاح من إشعارات سابقة')}</span>
                    <span className="tabular-nums text-[var(--color-text-primary)]">{proration.availableCreditEgp} {t('ج.م')}</span>
                  </div>
                )}
                <div className="flex justify-between gap-3 border-t border-[var(--color-border)] pt-1.5">
                  <span className="font-bold text-[var(--color-text-primary)]">{t('المطلوب دفعه الآن')}</span>
                  <span className="tabular-nums font-bold text-[var(--color-text-primary)]">{proration.netDueEgp} {t('ج.م')}</span>
                </div>
                <label className="flex items-center gap-2 pt-1 text-[var(--color-text-muted)]">
                  <input type="checkbox" checked={prorate} onChange={(e) => setProrate(e.target.checked)} className="h-3.5 w-3.5" />
                  {t('خصم الرصيد غير المستخدم والرصيد الدائن')}
                </label>
              </div>
            )}
            <div>
              <label htmlFor="plan-reason" className="text-xs text-[var(--color-text-muted)] block mb-1">{t('السبب (يسجل في سجل التدقيق)')}</label>
              <input
                id="plan-reason" type="text" value={reason} onChange={(e) => setReason(e.target.value)}
                className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
              />
            </div>
            <div className="flex flex-wrap items-end gap-2">
              <Button variant="primary" loading={busy === 'change_plan'} onClick={changePlan} className="px-4 py-2 text-sm">
                {t('حفظ الخطة')}
              </Button>
            </div>
          </div>

          {user.subscriptions.length > 0 && (
            <div className="mt-5">
              <h4 className="text-sm font-bold text-[var(--color-text-primary)] mb-2">{t('سجل الاشتراكات')}</h4>
              <ul className="space-y-1 text-xs text-[var(--color-text-muted)]">
                {user.subscriptions.map((s) => (
                  <li key={s.id} className="flex justify-between gap-2">
                    <span>{planLabel(t, s.plan_name)} · {subStatusLabel(t, s.status)}</span>
                    <span>{s.expires_at ? fmtDate(s.expires_at, { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-6">
          <h3 className="text-base font-bold text-[var(--color-text-primary)] mb-4">{t('مساحات العمل')}</h3>
          {workspaces.length === 0 ? (
            <p className="text-sm text-[var(--color-text-muted)]">{t('لا توجد مساحات عمل')}</p>
          ) : (
            <ul className="space-y-2">
              {workspaces.map((ws) => (
                <li key={ws.id}>
                  <Link href={`/admin/workspaces/${ws.id}`} className="text-sm text-[var(--color-primary)] hover:underline">
                    {ws.name}
                  </Link>
                  <span className="text-xs text-[var(--color-text-muted)]"> · {fmtDate(ws.created_at, { year: 'numeric', month: 'short', day: 'numeric' })}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-6">
          <h3 className="text-base font-bold text-[var(--color-text-primary)] mb-4">{t('ملاحظات الإدارة')}</h3>
          <div className="flex gap-2 mb-4">
            <input
              type="text" value={noteText} onChange={(e) => setNoteText(e.target.value)}
              placeholder={t('أضف ملاحظة...')} aria-label={t('أضف ملاحظة')}
              className="flex-1 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-sm text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
            />
            <Button variant="secondary" loading={busy === 'note'} onClick={saveNote} className="px-4 py-2 text-sm">
              {t('حفظ')}
            </Button>
          </div>
          {notes.length === 0 ? (
            <p className="text-sm text-[var(--color-text-muted)]">{t('لا توجد ملاحظات')}</p>
          ) : (
            <ul className="space-y-2">
              {notes.map((n) => (
                <li key={n.id} className="rounded-lg bg-[var(--color-surface)] p-3 text-sm text-[var(--color-text-primary)]">
                  {n.note}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="p-6 border-red-500/30">
        <h3 className="text-base font-bold text-red-400 mb-2">{t('منطقة الخطر')}</h3>
        {!showDelete ? (
          <Button variant="danger" onClick={() => setShowDelete(true)} className="px-4 py-2 text-sm">
            {t('حذف الحساب نهائياً')}
          </Button>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-[var(--color-text-muted)]">
              {t('هذا الإجراء لا يمكن التراجع عنه. اكتب بريد المستخدم للتأكيد:')} <span dir="ltr" className="text-[var(--color-text-primary)]">{user.email}</span>
            </p>
            <div className="flex flex-wrap gap-2">
              <input
                type="text" dir="ltr" value={confirmDelete} onChange={(e) => setConfirmDelete(e.target.value)}
                aria-label={t('تأكيد الحذف بكتابة البريد الإلكتروني')}
                className="flex-1 min-w-56 bg-[var(--color-surface)] border border-red-500/40 rounded-xl px-3 py-2 text-sm text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
              />
              <Button variant="danger" loading={busy === 'delete'} disabled={confirmDelete !== user.email} onClick={remove} className="px-4 py-2 text-sm">
                {t('تأكيد الحذف')}
              </Button>
              <Button variant="secondary" onClick={() => { setShowDelete(false); setConfirmDelete('') }} className="px-4 py-2 text-sm">
                {t('إلغاء')}
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  )
}
