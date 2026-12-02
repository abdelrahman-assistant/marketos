'use client'

import { useActionState, useState, Suspense } from 'react'
import Link from 'next/link'
import { GoogleButton } from '@/components/auth/GoogleButton'
import { useSearchParams } from 'next/navigation'
import { signup } from '@/lib/actions/auth'
import { useI18n } from '@/components/I18nProvider'
import { ArrowLeft, Loader2 } from 'lucide-react'

const inputClassName =
  'h-12 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-4 text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] transition-colors focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/25'

function RegisterForm() {
  const searchParams = useSearchParams()
  const ref = searchParams.get('ref') || ''
  const redirectTarget = searchParams.get('redirect') || ''
  const [state, action, pending] = useActionState(signup, undefined)
  const { t } = useI18n()
  const [ageOk, setAgeOk] = useState(false)
  const ageRequired = searchParams.get('age') === 'required'
  const onAge = (v: boolean) => {
    setAgeOk(v)
    // lets a new Google account be created (checked server-side); short lived
    document.cookie = `mos_age13=${v ? '1' : ''}; path=/; max-age=${v ? 1800 : 0}; samesite=lax`
  }

  return (
    <div className="relative overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-8 shadow-[var(--shadow-lg)] sm:p-10">
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-[var(--color-primary)] to-transparent"
      />

      <div className="mb-8 flex flex-col items-center text-center">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-3xl">
          {t('auth.createAccount')}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-secondary)]">
          {t('auth.registerSubtitle')}
        </p>
      </div>

      {ageRequired && (
        <div role="alert" className="mb-5 rounded-[var(--radius-md)] border border-[var(--color-danger)]/30 bg-[var(--color-danger)]/10 p-3 text-center text-sm font-medium text-[var(--color-danger)]">
          {t('Confirm your age below to continue with Google.')}
        </div>
      )}
      <label className="mb-5 flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-[var(--color-text-secondary)]">
        <input
          type="checkbox"
          name="ageConfirm"
          form="register-form"
          checked={ageOk}
          onChange={(e) => onAge(e.target.checked)}
          required
          className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-[var(--color-primary)]"
        />
        <span>
          {t('I confirm that I am at least 13 years old and agree to the')}{' '}
          <Link href="/terms" className="font-medium text-[var(--color-primary)] hover:underline">{t('Terms of Service')}</Link>{' '}
          {t('and')}{' '}
          <Link href="/privacy" className="font-medium text-[var(--color-primary)] hover:underline">{t('Privacy Policy')}</Link>
        </span>
      </label>

      <GoogleButton disabled={!ageOk} />

      <form id="register-form" action={action} className="space-y-5">
        {ref && <input type="hidden" name="ref" value={ref} />}
        {redirectTarget && <input type="hidden" name="redirect" value={redirectTarget} />}

        <div>
          <label htmlFor="register-name" className="mb-2 block px-1 text-xs font-semibold text-[var(--color-text-secondary)]">
            {t('auth.displayName')}
          </label>
          <input
            id="register-name"
            name="displayName"
            defaultValue={state?.displayName ?? ''}
            placeholder={t('auth.displayNamePlaceholder')}
            autoComplete="name"
            className={inputClassName}
          />
        </div>

        <div>
          <label htmlFor="register-email" className="mb-2 block px-1 text-xs font-semibold text-[var(--color-text-secondary)]">
            {t('auth.email')}
          </label>
          <input
            id="register-email"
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
          <label htmlFor="register-password" className="mb-2 block px-1 text-xs font-semibold text-[var(--color-text-secondary)]">
            {t('auth.password')}
          </label>
          <input
            id="register-password"
            name="password"
            type="password"
            placeholder="••••••••"
            autoComplete="new-password"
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
              <span>{t('auth.createAccountBtn')}</span>
              <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5 rtl:-scale-x-100" />
            </>
          )}
        </button>
      </form>

      <div className="mt-8 text-center">
        <p className="text-sm text-[var(--color-text-muted)]">
          {t('auth.haveAccount')}{' '}
          <Link
            href="/login"
            className="font-medium text-[var(--color-primary)] transition-colors hover:underline"
          >
            {t('auth.signIn')}
          </Link>
        </p>
      </div>
    </div>
  )
}

export default function RegisterPage() {
  return (
    <Suspense>
      <RegisterForm />
    </Suspense>
  )
}
