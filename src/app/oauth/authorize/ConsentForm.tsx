'use client'

import { useState } from 'react'
import { useI18n } from '@/components/I18nProvider'
import { approveMcpConnection } from '@/lib/actions/mcp'

export default function ConsentForm({
  clientName,
  email,
  params,
}: {
  clientName: string
  email: string
  params: {
    client_id: string
    redirect_uri: string
    code_challenge: string
    code_challenge_method: string
    state: string
  }
}) {
  const { t, dir } = useI18n()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function allow() {
    setBusy(true)
    setError(null)
    try {
      const { redirectUrl } = await approveMcpConnection(params)
      window.location.href = redirectUrl
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not authorize this app')
      setBusy(false)
    }
  }

  function deny() {
    const url = new URL(params.redirect_uri)
    url.searchParams.set('error', 'access_denied')
    if (params.state) url.searchParams.set('state', params.state)
    window.location.href = url.toString()
  }

  return (
    <div
      dir={dir}
      className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-lg)]"
    >
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)]/10 text-lg font-bold text-[var(--color-primary)]">
          {clientName.slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0">
          <h1 className="text-lg font-bold text-[var(--color-text-primary)]">{t('ربط تطبيق بالـ MarketOS')}</h1>
          <p className="text-sm text-[var(--color-text-muted)]">
            {clientName} · {t('مسجل الدخول باسم')} {email}
          </p>
        </div>
      </div>

      <p className="mb-3 text-sm text-[var(--color-text-secondary)]">
        {t('التطبيق ده هيقدر يتصرف في حسابك في MarketOS بنفس صلاحياتك:')}
      </p>
      <ul className="mb-5 space-y-1.5 text-sm text-[var(--color-text-secondary)]">
        <li>· {t('يقرأ مساحات عملك والمحتوى والمهام والتقويم والاستراتيجيات')}</li>
        <li>· {t('ينشئ ويعدل المسودات والمهام')}</li>
        <li>· {t('يجدول المنشورات (مفيش نشر فوري)')}</li>
      </ul>
      <p className="mb-5 text-xs leading-relaxed text-[var(--color-text-muted)]">
        {t(
          'التطبيق يوصل بس لمساحات العمل اللي انت عضو فيها، وبيحافظ على دورك: اتصال موظف مش هيقدر يوافق أو ينشر. تقدر تفصله في أي وقت من الإعدادات > التطبيقات المتصلة.',
        )}
      </p>

      {error && (
        <p className="mb-4 rounded-[var(--radius-md)] border border-[var(--color-danger)]/30 bg-[var(--color-danger)]/10 px-3 py-2 text-sm text-[var(--color-danger)]">
          {error}
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={deny}
          disabled={busy}
          className="rounded-[var(--radius-md)] border border-[var(--color-border)] px-4 py-2.5 text-sm font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-hover)] disabled:opacity-50"
        >
          {t('إلغاء')}
        </button>
        <button
          type="button"
          onClick={allow}
          disabled={busy}
          className="rounded-[var(--radius-md)] bg-[var(--color-primary)] px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {busy ? t('جاري الربط...') : t('السماح بالوصول')}
        </button>
      </div>
    </div>
  )
}
