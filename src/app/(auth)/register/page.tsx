'use client'

import { useActionState, Suspense } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useSearchParams } from 'next/navigation'
import { signup } from '@/lib/actions/auth'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card } from '@/components/ui/Card'
import { useI18n } from '@/components/I18nProvider'

function RegisterForm() {
  const searchParams = useSearchParams()
  const ref = searchParams.get('ref') || ''
  const redirectTarget = searchParams.get('redirect') || ''
  const [state, action, pending] = useActionState(signup, undefined)
  const { t } = useI18n()

  return (
    <form action={action} className="space-y-4">
      {ref && <input type="hidden" name="ref" value={ref} />}
      {redirectTarget && <input type="hidden" name="redirect" value={redirectTarget} />}
      <Input
        label={t('auth.displayName')}
        name="displayName"
        placeholder={t('auth.displayNamePlaceholder')}
        autoComplete="name"
      />
      <Input
        label={t('auth.email')}
        name="email"
        type="email"
        placeholder={t('auth.emailPlaceholder')}
        autoComplete="email"
        required
      />
      <Input
        label={t('auth.password')}
        name="password"
        type="password"
        placeholder={t('auth.newPasswordPlaceholder')}
        autoComplete="new-password"
        required
      />
      {state?.error && (
        <p className="text-sm text-[var(--color-danger)] bg-[var(--color-danger)]/10 rounded-[var(--radius-sm)] px-3 py-2">
          {state.error}
        </p>
      )}
      <Button type="submit" loading={pending} className="w-full">
        {t('auth.createAccountBtn')}
      </Button>
    </form>
  )
}

export default function RegisterPage() {
  const { t } = useI18n()
  return (
    <Card className="w-full shadow-[var(--shadow-lg)]">
      <div className="mb-8 flex flex-col items-center text-center">
        <Image
          src="/logo-mark.png"
          alt="PortfolioHub"
          width={48}
          height={48}
          priority
          className="h-12 w-12 rounded-[var(--radius-md)] shadow-[var(--shadow-sm)]"
        />
        <h1 className="mt-4 text-2xl font-bold text-[var(--color-text-primary)]">
          {t('auth.createAccount')}
        </h1>
        <p className="text-sm text-[var(--color-text-muted)] mt-2">
          {t('auth.startWorkspace')}
        </p>
      </div>

      <Suspense>
        <RegisterForm />
      </Suspense>

      <p className="text-center text-sm text-[var(--color-text-muted)] mt-6">
        {t('auth.haveAccount')}{' '}
        <Link
          href="/login"
          className="text-[var(--color-primary)] hover:underline font-medium"
        >
          {t('auth.signIn')}
        </Link>
      </p>
    </Card>
  )
}