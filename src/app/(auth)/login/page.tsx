'use client'

import { useActionState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { GoogleButton } from '@/components/auth/GoogleButton'
import { login } from '@/lib/actions/auth'
import { useI18n } from '@/components/I18nProvider'
import { ArrowLeft, Loader2 } from 'lucide-react'

const inputClassName =
  'h-12 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-4 text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] transition-colors focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/25'

function LoginForm() {
  const searchParams = useSearchParams()
  const redirectTarget = searchParams.get('redirect') || ''
  const resetSuccess = searchParams.get('reset') === 'success'
  const verified = searchParams.get('verified') === 'true'
  const googleErr = searchParams.get('google')
  const [state, action, pending] = useActionState(login, undefined)
  const { t } = useI18n()

  return (
    <div className="relative overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 shadow-[var(--shadow-lg)] sm:p-10">
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-[var(--color-primary)] to-transparent"
      />

      <div className="mb-8 flex flex-col items-center text-center">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-3xl">
          {t('auth.welcomeBack')}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-secondary)]">
          {t('auth.loginSubtitle')}
        </p>
      </div>

      {resetSuccess && (
        <div
          role="status"
          className="mb-6 rounded-[var(--radius-md)] border border-[var(--color-success)]/30 bg-[var(--color-success)]/10 p-4 text-center text-sm font-medium text-[var(--color-success)]"
        >
          {t('Your password has been updated. Sign in with your new password.')}
        </div>
      )}

      {verified && (
        <div
          role="status"
          className="mb-6 rounded-[var(--radius-md)] border border-[var(--color-success)]/30 bg-[var(--color-success)]/10 p-4 text-center text-sm font-medium text-[var(--color-success)]"
        >
          {t('Your email has been verified. Sign in to continue.')}
        </div>
      )}

      {googleErr && (
        <div role="alert" className="mb-6 rounded-[var(--radius-md)] border border-[var(--color-danger)]/30 bg-[var(--color-danger)]/10 p-4 text-center text-sm font-medium text-[var(--color-danger)]">
          {t('Google sign-in did not work. Please try again or use your email.')}
        </div>
      )}
      <GoogleButton />

      <form action={action} className="space-y-5">
        {redirectTarget && <input type="hidden" name="redirect" value={redirectTarget} />}

        <div>
          <label htmlFor="login-email" className="mb-2 block px-1 text-xs font-semibold text-[var(--color-text-secondary)]">
            {t('auth.email')}
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            defaultValue={state?.email ?? ''}
            placeholder="name@example.com"
            autoComplete="email"
            required
            dir="ltr"
            className={`${inputClassName} text-left`}
          />
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between px-1">
            <label htmlFor="login-password" className="text-xs font-semibold text-[var(--color-text-secondary)]">
              {t('auth.password')}
            </label>
            <Link
              href="/reset-password"
              className="text-xs font-medium text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-primary)]"
            >
              {t('auth.forgotPassword')}
            </Link>
          </div>
          <input
            id="login-password"
            name="password"
            type="password"
            placeholder="••••••••"
            autoComplete="current-password"
            required
            dir="ltr"
            className={`${inputClassName} text-left tracking-widest`}
          />
        </div>

        {state?.error && (
          <div
            role="alert"
            className="rounded-[var(--radius-md)] border border-[var(--color-danger)]/30 bg-[var(--color-danger)]/10 p-4 text-center text-sm font-medium text-[var(--color-danger)]"
          >
            {state.error}
          </div>
        )}

        <button
          type="submit"
          disabled={pending}
          className="group inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-[var(--radius-full)] bg-[var(--color-primary)] px-6 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(0,102,204,0.25)] transition-all duration-200 hover:bg-[var(--color-primary-hover)] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <>
              <span>{t('auth.signIn')}</span>
              <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5 rtl:-scale-x-100" />
            </>
          )}
        </button>
      </form>

      <div className="mt-8 text-center">
        <p className="text-sm text-[var(--color-text-muted)]">
          {t('auth.noAccount')}{' '}
          <Link
            href="/register"
            className="font-medium text-[var(--color-primary)] transition-colors hover:underline"
          >
            {t('auth.createOne')}
          </Link>
        </p>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  )
}
