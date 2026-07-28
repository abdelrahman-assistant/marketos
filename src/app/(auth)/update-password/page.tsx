'use client'

import { useActionState } from 'react'
import { updatePassword } from '@/lib/actions/auth'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card } from '@/components/ui/Card'

export default function UpdatePasswordPage() {
  const [state, action, pending] = useActionState(updatePassword, undefined)

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <Card className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">
            Set new password
          </h1>
          <p className="text-sm text-[var(--color-text-muted)] mt-2">
            Choose a new password for your account
          </p>
        </div>

        <form action={action} className="space-y-4">
          <Input
            label="New password"
            name="password"
            type="password"
            placeholder="At least 6 characters"
            autoComplete="new-password"
            required
          />

          {state?.error && (
            <p className="text-sm text-[var(--color-danger)] bg-[var(--color-danger)]/10 rounded-[var(--radius-sm)] px-3 py-2">
              {state.error}
            </p>
          )}

          <Button type="submit" loading={pending} className="w-full">
            Update password
          </Button>
        </form>
      </Card>
    </div>
  )
}
