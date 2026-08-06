'use client'

import { useActionState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { login } from '@/lib/actions/auth'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card } from '@/components/ui/Card'
import { usePlatformName } from '@/components/PlatformProvider'

function LoginForm() {
  const searchParams = useSearchParams()
  const redirectTarget = searchParams.get('redirect') || ''
  const resetSuccess = searchParams.get('reset') === 'success'
  const verified = searchParams.get('verified') === 'true'
  const [state, action, pending] = useActionState(login, undefined)
  const platformName = usePlatformName()

  return (
    <Card className="w-full max-w-md">
      <div className="text-center mb-8">
        <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">
          Welcome back
        </h1>
        <p className="text-sm text-[var(--color-text-muted)] mt-2">
          Sign in to your {platformName} workspace
        </p>
      </div>

      {resetSuccess && (
        <p className="text-sm text-[var(--color-success)] bg-[var(--color-success)]/10 rounded-[var(--radius-sm)] px-3 py-2 mb-4">
          Your password has been updated. Sign in with your new password.
        </p>
      )}

      {verified && (
        <p className="text-sm text-[var(--color-success)] bg-[var(--color-success)]/10 rounded-[var(--radius-sm)] px-3 py-2 mb-4">
          Your email has been verified. Sign in to continue.
        </p>
      )}

      <form action={action} className="space-y-4">
        {redirectTarget && <input type="hidden" name="redirect" value={redirectTarget} />}
          <Input
            label="Email"
            name="email"
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            required
          />

          <div className="space-y-1">
            <Input
              label="Password"
              name="password"
              type="password"
              placeholder="Enter your password"
              autoComplete="current-password"
              required
            />
            <div className="text-right">
              <Link
                href="/reset-password"
                className="text-xs text-[var(--color-primary)] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
          </div>

          {state?.error && (
            <p className="text-sm text-[var(--color-danger)] bg-[var(--color-danger)]/10 rounded-[var(--radius-sm)] px-3 py-2">
              {state.error}
            </p>
          )}

          <Button type="submit" loading={pending} className="w-full">
            Sign in
          </Button>
        </form>

        <p className="text-center text-sm text-[var(--color-text-muted)] mt-6">
          Don&apos;t have an account?{' '}
          <Link
            href="/register"
            className="text-[var(--color-primary)] hover:underline font-medium"
          >
            Create one
          </Link>
        </p>
      </Card>
  )
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <Suspense>
        <LoginForm />
      </Suspense>
    </div>
  )
}
