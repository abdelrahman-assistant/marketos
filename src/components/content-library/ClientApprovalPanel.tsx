'use client'

import { useCallback, useEffect, useState } from 'react'
import { ShieldCheck, History } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { useI18n } from '@/components/I18nProvider'
import { getClientApproval, setClientApproval } from '@/lib/actions/client-approval'
import type { ClientApprovalInfo } from '@/types'

/** Manager-side controls: ask the client to approve this post from the public link. */
export function ClientApprovalPanel({ contentId, canManage }: { contentId: string; canManage: boolean }) {
  const { t, lang } = useI18n()
  const { toast } = useToast()
  const [info, setInfo] = useState<ClientApprovalInfo | null>(null)
  const [email, setEmail] = useState('')
  const [auto, setAuto] = useState<'off' | '24' | '48'>('off')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const r = await getClientApproval(contentId)
    if (r.ok) {
      setInfo(r.data)
      setEmail(r.data.client_email ?? '')
      setAuto(r.data.auto_approve_hours === 24 ? '24' : r.data.auto_approve_hours === 48 ? '48' : 'off')
    }
  }, [contentId])
  useEffect(() => { void load() }, [load])

  const run = async (enabled: boolean) => {
    setBusy(true)
    const r = await setClientApproval(contentId, { enabled, clientEmail: email || null, autoApproveHours: auto === 'off' ? null : Number(auto) })
    setBusy(false)
    if (r.ok) {
      setInfo(r.data)
      toast('success', enabled ? t('تم إرسال طلب الموافقة للعميل') : t('تم إيقاف طلب الموافقة'))
    } else toast('error', r.error)
  }

  const fmt = (iso: string) => new Date(iso).toLocaleString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' })
  const label = (d: ClientApprovalInfo['history'][number]) =>
    d.source === 'auto' ? t('اتعتمد تلقائي') : d.decision === 'approved' ? t('وافق العميل') : t('طلب العميل تعديلات')

  if (!info) return null
  return (
    <div className="space-y-3 border-t border-[var(--color-border)] pt-4" data-testid="client-approval-panel">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--color-text-primary)]">
        <ShieldCheck className="h-4 w-4" /> {t('موافقة العميل')}
      </h3>
      {info.enabled && (
        <p className="rounded-md bg-[var(--color-surface-secondary)] px-3 py-2 text-xs text-[var(--color-text-secondary)]">
          {t('في انتظار رد العميل')}
          {info.requested_at ? ` · ${fmt(info.requested_at)}` : ''}
          {info.reminder_count > 0 ? ` · ${t('تذكيرات:')} ${info.reminder_count}` : ''}
        </p>
      )}
      {canManage ? (
        <>
          <input
            type="email"
            dir="ltr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t('إيميل العميل (اختياري، للتذكير التلقائي)')}
            className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none"
          />
          <label className="flex items-center justify-between gap-3 text-xs text-[var(--color-text-secondary)]">
            <span>{t('اعتماد تلقائي لو العميل ما ردش')}</span>
            <select
              value={auto}
              onChange={(e) => setAuto(e.target.value as 'off' | '24' | '48')}
              className="rounded-md border border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-2 py-1 text-xs text-[var(--color-text-primary)]"
            >
              <option value="off">{t('مغلق')}</option>
              <option value="24">{t('بعد 24 ساعة')}</option>
              <option value="48">{t('بعد 48 ساعة')}</option>
            </select>
          </label>
          <div className="flex gap-2">
            <Button onClick={() => run(true)} loading={busy} className="flex-1">
              {info.enabled ? t('تحديث وإعادة الإرسال') : t('اطلب موافقة العميل')}
            </Button>
            {info.enabled && (
              <Button variant="secondary" onClick={() => run(false)} disabled={busy}>
                {t('إيقاف')}
              </Button>
            )}
          </div>
        </>
      ) : null}
      {info.history.length > 0 && (
        <div className="space-y-1.5">
          <p className="flex items-center gap-1.5 text-xs font-medium text-[var(--color-text-muted)]"><History className="h-3.5 w-3.5" /> {t('سجل القرارات')}</p>
          <ul className="max-h-36 space-y-1.5 overflow-auto">
            {info.history.map((h) => (
              <li key={h.id} className="rounded-md border border-[var(--color-border)] px-2.5 py-1.5 text-xs text-[var(--color-text-secondary)]">
                <span className="font-semibold text-[var(--color-text-primary)]">{label(h)}</span>
                {` · v${h.version} · ${fmt(h.created_at)}`}
                {h.client_name ? ` · ${h.client_name}` : ''}
                {h.comment && h.source !== 'auto' ? <span className="mt-0.5 block whitespace-pre-wrap">{h.comment}</span> : null}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
