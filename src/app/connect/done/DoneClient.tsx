'use client'

import { CheckCircle2, XCircle } from 'lucide-react'
import { useI18n } from '@/components/I18nProvider'
import { ConnectShell } from '../ConnectShell'

export function DoneClient({ ok }: { ok: boolean }) {
  const { lang } = useI18n()
  const ar = lang === 'ar'
  return (
    <ConnectShell>
      <div className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center shadow-[var(--shadow-lg)] sm:p-10" data-qa={ok ? 'connect-done-ok' : 'connect-done-error'}>
        {ok ? <CheckCircle2 className="mx-auto h-14 w-14 text-[var(--color-success)]" /> : <XCircle className="mx-auto h-14 w-14 text-[var(--color-danger)]" />}
        <h1 className="mt-5 text-2xl font-bold">{ok ? (ar ? 'تم الربط بنجاح' : 'You are connected') : (ar ? 'ماقدرناش نكمل الربط' : 'We could not connect it')}</h1>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-[var(--color-text-muted)]">
          {ok
            ? (ar ? 'القناة اتربطت وبقت جاهزة للنشر. اللينك ده خلاص اتقفل ومش هيشتغل تاني. تقدر تقفل الصفحة.' : 'Your channel is linked and ready for publishing. This link is now closed and cannot be used again. You can close this page.')
            : (ar ? 'حصلت مشكلة أو اللينك مبقاش صالح. اطلب لينك جديد من الشخص اللي بعتهولك وجرّب تاني.' : 'Something went wrong, or the link is no longer valid. Ask the person who sent it for a new link and try again.')}
        </p>
      </div>
    </ConnectShell>
  )
}
