'use client'

import { useEffect, useState } from 'react'
import { useActionState } from 'react'
import { useRouter } from 'next/navigation'
import { createWorkspace } from '@/lib/actions/workspace'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card } from '@/components/ui/Card'
import { UpgradeModal } from '@/components/UpgradeModal'
import { useI18n } from '@/components/I18nProvider'


export default function CreateWorkspaceForm() {
  const { t } = useI18n()
  const router = useRouter()
  const [state, action, pending] = useActionState(createWorkspace, undefined)
  const [upgradeOpen, setUpgradeOpen] = useState(false)
  const limitReached = state?.code === 'workspace_limit'

  useEffect(() => {
    if (state?.success) {
      router.push('/workspace')
    }
  }, [state, router])

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <Card className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">
            {t('Name your workspace')}
          </h1>
          <p className="text-sm text-[var(--color-text-muted)] mt-2">
            {t('This is where your marketing work lives')}
          </p>
        </div>

        <form action={action} className="space-y-4">
          <Input
            label={t('Workspace name')}
            name="name"
            placeholder={t('e.g. Acme Marketing')}
            autoComplete="off"
            required
          />

          {state?.error && !limitReached && (
            <p className="text-sm text-[var(--color-danger)] bg-[var(--color-danger)]/10 rounded-[var(--radius-sm)] px-3 py-2">
              {state.error}
            </p>
          )}

          {limitReached && (
            <p className="text-sm text-[var(--color-danger)] bg-[var(--color-danger)]/10 rounded-[var(--radius-sm)] px-3 py-2">
              {t('You have reached the maximum number of workspaces on your current plan.')}
            </p>
          )}

          <Button
            type="submit"
            loading={pending}
            className="w-full"
            onClick={() => {
              if (limitReached) {
                setUpgradeOpen(true)
              }
            }}
          >
            {t('Create workspace')}
          </Button>
        </form>
      </Card>

      {upgradeOpen && (
        <UpgradeModal onClose={() => setUpgradeOpen(false)} />
      )}
    </div>
  )
}
