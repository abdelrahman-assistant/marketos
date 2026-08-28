'use client'

import { Suspense, useState } from 'react'
import { useActionState } from 'react'
import { useSearchParams } from 'next/navigation'
import { updatePassword } from '@/lib/actions/auth'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card } from '@/components/ui/Card'
import { useI18n } from '@/components/I18nProvider'

function UpdatePasswordInner() {
  const [state, action, pending] = useActionState(updatePassword, undefined)
  const [recovering, setRecovering] = useState(false)
  const { t } = useI18n()
  const searchParams = useSearchParams()
  const token = searchParams.get('token') || ''

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <Card className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">
            {t('updatePassword.title')}
          </h1>
          <p className="text-sm text-[var(--color-text-muted)] mt-2">
            {t('updatePassword.subtitle')}
          </p>
        </div>

        <form action={action} className="space-y-4">
          <input type="hidden" name="token" value={token} />
          <Input
            label={t('updatePassword.newPassword')}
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

          <Button type="submit" loading={pending} disabled={recovering} className="w-full">
            {t('updatePassword.update')}
          </Button>
        </form>
      </Card>
    </div>
  )
}

export default function UpdatePasswordPage() {
  return (
    <Suspense>
      <UpdatePasswordInner />
    </Suspense>
  )
}
