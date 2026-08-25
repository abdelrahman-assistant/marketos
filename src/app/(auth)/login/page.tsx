'use client'

import { useActionState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { login } from '@/lib/actions/auth'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card } from '@/components/ui/Card'
import { usePlatformName } from '@/components/PlatformProvider'
import { useI18n } from '@/components/I18nProvider'

function LoginForm() {
  const searchParams = useSearchParams()
  const redirectTarget = searchParams.get('redirect') || ''
  const resetSuccess = searchParams.get('reset') === 'success'
  const verified = searchParams.get('verified') === 'true'
  const [state, action, pending] = useActionState(login, undefined)
  const platformName = usePlatformName()
  const { t } = useI18n()

  return (
    <Card className="w-full shadow-[var(--shadow-lg)]">
      <div className="mb-8 flex flex-col items-center text-center">
        <Image
          src="/logo-mark.png"
          alt={platformName}
          width={48}
          height={48}
          priority
          className="h-12 w-12 rounded-[var(--radius-md)] shadow-[var(--shadow-sm)]"
        />
        <h1 className="mt-4 text-2xl font-bold text-[var(--color-text-primary)]">
          {t('auth.welcomeBack')}
        </h1>
        <p className="text-sm text-[var(--color-text-muted)] mt-2">
          {t('auth.signInTo', { name: platformName })}
        </p>
      </div>

      {resetSuccess && (
        <p className="text-sm text-[var(--color-success)] bg-[var(--color-success)]/10 rounded-[var(--radius-sm)] px-3 py-2 mb-4">
          {t('Your password has been updated. Sign in with your new password.')}
        </p>
      )}

      {verified && (
        <p className="text-sm text-[var(--color-success)] bg-[var(--color-success)]/10 rounded-[var(--radius-sm)] px-3 py-2 mb-4">
          {t('Your email has been verified. Sign in to continue.')}
        </p>
      )}

      <form action={action} className="space-y-4">
        {redirectTarget && <input type="hidden" name="redirect" value={redirectTarget} />}
          <Input
            label={t('auth.email')}
            name="email"
            type="email"
            placeholder={t('auth.emailPlaceholder')}
            autoComplete="email"
            required
          />

          <div className="space-y-1">
            <Input
              label={t('auth.password')}
              name="password"
              type="password"
              placeholder={t('auth.passwordPlaceholder')}
              autoComplete="current-password"
              required
            />
            <div className="text-right rtl:text-left">
              <Link
                href="/reset-password"
                className="text-xs text-[var(--color-primary)] hover:underline"
              >
                {t('auth.forgotPassword')}
              </Link>
            </div>
          </div>

          {state?.error && (
            <p className="text-sm text-[var(--color-danger)] bg-[var(--color-danger)]/10 rounded-[var(--radius-sm)] px-3 py-2">
              {state.error}
            </p>
          )}

          <Button type="submit" loading={pending} className="w-full">
            {t('auth.signIn')}
          </Button>
        </form>

        <p className="text-center text-sm text-[var(--color-text-muted)] mt-6">
          {t('auth.noAccount')}{' '}
          <Link
            href="/register"
            className="text-[var(--color-primary)] hover:underline font-medium"
          >
            {t('auth.createOne')}
          </Link>
        </p>
      </Card>
  )
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  )
}
