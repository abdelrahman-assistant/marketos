'use client'

import { useActionState } from 'react'
import Link from 'next/link'
import { resetPassword } from '@/lib/actions/auth'
import { MailCheck } from 'lucide-react'
import { useI18n } from '@/components/I18nProvider'

export default function ResetPasswordPage() {
  const [state, action, pending] = useActionState(resetPassword, undefined)
  const { t } = useI18n()

  if (state?.success) {
    return (
      <div className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-[var(--radius-xl)] p-8 sm:p-10 shadow-[var(--shadow-lg)] text-center">
        <div className="flex justify-center mb-6">
          <div className="h-16 w-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shadow-inner">
            <MailCheck className="h-8 w-8 text-[var(--color-success)]" />
          </div>
        </div>
        <h1 className="text-2xl font-extrabold text-[var(--color-text-primary)] mb-3">
          {t('Check your email')}
        </h1>
        <p className="text-sm text-[var(--color-text-secondary)] mb-8 leading-relaxed">
          {state.success}
        </p>
        <Link
          href="/login"
          className="inline-block w-full py-3.5 bg-[var(--color-surface-secondary)] border border-[var(--color-border)] text-[var(--color-text-primary)] text-center font-bold rounded-[var(--radius-md)] hover:bg-[var(--color-surface-hover)] transition-colors"
        >
          {t('Back to login')}
        </Link>
      </div>
    )
  }

  return (
    <div className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-[var(--radius-xl)] p-8 sm:p-10 shadow-[var(--shadow-lg)]">
      <div className="mb-8 flex flex-col items-center text-center">
        <h1 className="text-2xl sm:text-3xl font-bold text-[var(--color-text-primary)]">
          {t('Reset password')}
        </h1>
        <p className="text-sm text-[var(--color-text-secondary)] mt-3">
          {t('Enter your email and we\'ll send you a reset link')}
        </p>
      </div>

      <form action={action} className="space-y-5">
        <div className="space-y-1.5">
          <label className="text-sm font-semibold text-[var(--color-text-secondary)] block">{t('Email')}</label>
          <input
            name="email"
            type="email"
            placeholder={t('you@example.com')}
            autoComplete="email"
            required
            className="w-full h-12 bg-[var(--color-surface-secondary)] border border-[var(--color-border)] rounded-[var(--radius-md)] px-4 text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/25 transition-all"
          />
        </div>

        {state?.error && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-[var(--color-danger)] text-sm text-center font-medium">
            {state.error}
          </div>
        )}

        <button 
          type="submit" 
          disabled={pending}
          className="w-full h-12 bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-[var(--color-text-primary)] font-bold rounded-[var(--radius-md)] shadow-[0_8px_24px_rgba(0,102,204,0.25)] disabled:opacity-70 disabled:cursor-not-allowed transition-all mt-2 flex items-center justify-center gap-2"
        >
          {pending ? (
            <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          ) : (
            t('Send reset link')
          )}
        </button>
      </form>

      <p className="text-center text-sm font-medium text-[var(--color-text-secondary)] mt-8">
        {t('Remember your password?')}{' '}
        <Link
          href="/login"
          className="text-[var(--color-primary)] hover:underline transition-colors"
        >
          {t('Sign in')}
        </Link>
      </p>
    </div>
  )
}
