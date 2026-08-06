'use client'

import { useActionState, Suspense } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { signup } from '@/lib/actions/auth'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card } from '@/components/ui/Card'

function RegisterForm() {
  const searchParams = useSearchParams()
  const ref = searchParams.get('ref') || ''
  const redirectTarget = searchParams.get('redirect') || ''
  const [state, action, pending] = useActionState(signup, undefined)

  return (
    <form action={action} className="space-y-4">
      {ref && <input type="hidden" name="ref" value={ref} />}
      {redirectTarget && <input type="hidden" name="redirect" value={redirectTarget} />}
      <Input
        label="Display name"
        name="displayName"
        placeholder="Your name"
        autoComplete="name"
      />
      <Input
        label="Email"
        name="email"
        type="email"
        placeholder="you@example.com"
        autoComplete="email"
        required
      />
      <Input
        label="Password"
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
        Create account
      </Button>
    </form>
  )
}

export default function RegisterPage() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <Card className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">
            Create your account
          </h1>
          <p className="text-sm text-[var(--color-text-muted)] mt-2">
            Start your marketing workspace
          </p>
        </div>

        <Suspense>
          <RegisterForm />
        </Suspense>

        <p className="text-center text-sm text-[var(--color-text-muted)] mt-6">
          Already have an account?{' '}
          <Link
            href="/login"
            className="text-[var(--color-primary)] hover:underline font-medium"
          >
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  )
}