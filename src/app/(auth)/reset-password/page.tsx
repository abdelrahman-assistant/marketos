'use client'

import { useActionState } from 'react'
import Link from 'next/link'
import { resetPassword } from '@/lib/actions/auth'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card } from '@/components/ui/Card'
import { MailCheck } from 'lucide-react'
import { useI18n } from '@/components/I18nProvider'

export default function ResetPasswordPage() {
  const [state, action, pending] = useActionState(resetPassword, undefined)
  const { t } = useI18n()

  if (state?.success) {
    return (
      <Card className="w-full text-center">
        <div className="flex justify-center mb-4">
          <div className="h-12 w-12 rounded-[var(--radius-lg)] bg-[var(--color-success)]/10 flex items-center justify-center">
            <MailCheck className="h-6 w-6 text-[var(--color-success)]" />
          </div>
        </div>
        <h1 className="text-xl font-bold text-[var(--color-text-primary)] mb-2">
          {t('Check your email')}
        </h1>
        <p className="text-sm text-[var(--color-text-muted)] mb-6">
          {state.success}
        </p>
        <Link
          href="/login"
          className="text-sm text-[var(--color-primary)] hover:underline"
        >
          {t('Back to login')}
        </Link>
      </Card>
    )
  }

  return (
    <Card className="w-full">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">
            {t('Reset password')}
          </h1>
          <p className="text-sm text-[var(--color-text-muted)] mt-2">
            {t('Enter your email and we\'ll send you a reset link')}
          </p>
        </div>

        <form action={action} className="space-y-4">
          <Input
            label={t('Email')}
            name="email"
            type="email"
            placeholder={t('you@example.com')}
            autoComplete="email"
            required
          />

          {state?.error && (
            <p className="text-sm text-[var(--color-danger)] bg-[var(--color-danger)]/10 rounded-[var(--radius-sm)] px-3 py-2">
              {state.error}
            </p>
          )}

          <Button type="submit" loading={pending} className="w-full">
            {t('Send reset link')}
          </Button>
        </form>

        <p className="text-center text-sm text-[var(--color-text-muted)] mt-6">
          {t('Remember your password?')}{' '}
          <Link
            href="/login"
            className="text-[var(--color-primary)] hover:underline font-medium"
          >
          {t('Sign in')}
        </Link>
      </p>
    </Card>
  )
}
