'use client'

import { useActionState } from 'react'
import { createWorkspace } from '@/lib/actions/workspace'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card } from '@/components/ui/Card'

export default function CreateWorkspacePage() {
  const [state, action, pending] = useActionState(createWorkspace, undefined)

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <Card className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">
            Name your workspace
          </h1>
          <p className="text-sm text-[var(--color-text-muted)] mt-2">
            This is where your marketing work lives
          </p>
        </div>

        <form action={action} className="space-y-4">
          <Input
            label="Workspace name"
            name="name"
            placeholder="e.g. Acme Marketing"
            autoComplete="off"
            required
          />

          {state?.error && (
            <p className="text-sm text-[var(--color-danger)] bg-[var(--color-danger)]/10 rounded-[var(--radius-sm)] px-3 py-2">
              {state.error}
            </p>
          )}

          <Button type="submit" loading={pending} className="w-full">
            Create workspace
          </Button>
        </form>
      </Card>
    </div>
  )
}
