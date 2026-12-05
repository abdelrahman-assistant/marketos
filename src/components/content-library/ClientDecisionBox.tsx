'use client'

import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, MessageSquareWarning, Clock } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useI18n } from '@/components/I18nProvider'
import { getPublicApprovalState, submitClientDecision } from '@/lib/actions/client-approval'

type State = { enabled: boolean; status: string; version: number; auto_approve_at: string | null; history: { id: string; version: number; decision: string; comment: string | null; client_name: string | null; source: string; created_at: string }[] }

/** Public approval box on the client share page: one tap to approve, or ask for changes. */
export function ClientDecisionBox({ publicId }: { publicId: string }) {
  const { t, lang } = useI18n()
  const [state, setState] = useState<State | null>(null)
  const [name, setName] = useState('')
  const [comment, setComment] = useState('')
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const load = useCallback(async () => {
    const r = await getPublicApprovalState(publicId)
    if (r.ok) setState(r.data)
  }, [publicId])
  useEffect(() => { void load() }, [load])

  const send = async (d: 'approved' | 'changes_requested') => {
    setBusy(true); setErr(null)
    const r = await submitClientDecision(publicId, d, comment, name)
    setBusy(false)
    if (!r.ok) { setErr(r.error); return }
    setAsking(false); setComment('')
    await load()
  }

  if (!state) return null
  const last = state.history[0]
  const fmt = (iso: string) => new Date(iso).toLocaleString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' })

  return (
    <div data-testid="client-decision-box" className="mt-6 rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-lg">
      {state.enabled && state.status === 'in_review' ? (
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-[var(--color-text-primary)]">{t('محتاجين موافقتك على المنشور ده')}</h2>
          {state.auto_approve_at && (
            <p className="flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
              <Clock className="h-3.5 w-3.5" /> {t('هيتم اعتماده تلقائي في')} {fmt(state.auto_approve_at)}
            </p>
          )}
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            placeholder={t('اسمك (اختياري)')}
            className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none"
          />
          {asking && (
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
              maxLength={2000}
              placeholder={t('اكتب التعديلات المطلوبة')}
              className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none"
            />
          )}
          {err && <p role="alert" className="text-sm text-[var(--color-danger,#b42318)]">{err}</p>}
          <div className="flex flex-col gap-2 sm:flex-row">
            {!asking ? (
              <>
                <Button onClick={() => send('approved')} loading={busy} className="flex-1" data-testid="client-approve">
                  <CheckCircle2 className="h-4 w-4" /> {t('موافق')}
                </Button>
                <Button variant="secondary" onClick={() => setAsking(true)} disabled={busy} className="flex-1" data-testid="client-changes">
                  <MessageSquareWarning className="h-4 w-4" /> {t('عايز تعديلات')}
                </Button>
              </>
            ) : (
              <>
                <Button onClick={() => send('changes_requested')} loading={busy} className="flex-1" data-testid="client-send-changes">{t('إرسال التعديلات')}</Button>
                <Button variant="secondary" onClick={() => setAsking(false)} disabled={busy}>{t('رجوع')}</Button>
              </>
            )}
          </div>
        </div>
      ) : last ? (
        <div className="flex items-start gap-3" data-testid="client-decision-done">
          {last.decision === 'approved' ? <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-500" /> : <MessageSquareWarning className="mt-0.5 h-5 w-5 text-amber-500" />}
          <div className="text-sm text-[var(--color-text-secondary)]">
            <p className="font-semibold text-[var(--color-text-primary)]">
              {last.source === 'auto' ? t('اتعتمد تلقائي') : last.decision === 'approved' ? t('تمت الموافقة، شكرا') : t('تم إرسال طلب التعديلات، شكرا')}
            </p>
            <p className="text-xs">{`v${last.version} · ${fmt(last.created_at)}`}</p>
          </div>
        </div>
      ) : null}
      {state.history.length > 1 && (
        <ul className="mt-4 space-y-1 border-t border-[var(--color-border)] pt-3 text-xs text-[var(--color-text-muted)]">
          {state.history.slice(1, 6).map((h) => (
            <li key={h.id}>{`v${h.version} · ${fmt(h.created_at)} · ${h.source === 'auto' ? t('اتعتمد تلقائي') : h.decision === 'approved' ? t('موافقة') : t('طلب تعديلات')}`}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
