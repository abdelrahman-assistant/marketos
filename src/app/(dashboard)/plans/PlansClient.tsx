'use client'

import { useState } from 'react'
import { Check, CheckCircle, CreditCard, ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useToast } from '@/components/ui/Toast'
import type { CurrentPlanInfo } from '@/lib/actions/billing'
import type { Plan } from '@/types'

interface Props {
  current: CurrentPlanInfo
  allPlans: Plan[]
}

const featureRows: { label: string; feature: keyof Plan | 'has_publishing'; format?: (v: unknown) => string }[] = [
  { label: 'Workspaces', feature: 'workspace_limit', format: (v) => `${v}` },
  { label: 'Posts per month', feature: 'posts_per_month', format: (v) => Number(v).toLocaleString() },
  { label: 'Storage', feature: 'storage_mb', format: (v) => `${v} MB` },
  { label: 'AI generations/day', feature: 'ai_generations_per_day', format: (v) => `${v}` },
  { label: 'Scheduled publishing', feature: 'has_publishing', format: (v) => v ? '✓' : '—' },
]

export function PlansClient({ current, allPlans }: Props) {
  const { toast } = useToast()
  const [subscribing, setSubscribing] = useState<string | null>(null)

  const handleSubscribe = async (planName: string) => {
    setSubscribing(planName)
    try {
      const res = await fetch('/api/payments/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planName }),
      })
      const data = await res.json()
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl
      } else {
        toast('error', data.error || 'Failed to start payment')
      }
    } catch {
      toast('error', 'Failed to start payment')
    } finally {
      setSubscribing(null)
    }
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <a href="/settings" className="text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors">
          <ArrowLeft className="h-5 w-5" />
        </a>
        <div>
          <h1 className="text-xl font-bold text-[var(--color-text-primary)]">Plans & Pricing</h1>
          <p className="text-sm text-[var(--color-text-muted)]">Choose the plan that fits your needs.</p>
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-4 mb-8">
        {allPlans.map((plan) => {
          const isCurrent = current.plan.name === plan.name
          return (
            <Card key={plan.id} className={isCurrent ? 'ring-2 ring-[var(--color-primary)]' : ''}>
              <div className="text-center">
                <h3 className="text-lg font-bold text-[var(--color-text-primary)] capitalize mb-1">{plan.name}</h3>
                <p className="text-3xl font-bold text-[var(--color-text-primary)] mb-1">
                  {plan.price_egp === 0 ? 'Free' : `${plan.price_egp}`}
                  {plan.price_egp > 0 && <span className="text-sm font-normal text-[var(--color-text-muted)]"> EGP/month</span>}
                </p>
                <ul className="space-y-2 my-6 text-sm text-left">
                  {featureRows.map((row) => {
                    const value = row.feature === 'has_publishing'
                      ? plan.has_publishing
                      : (plan as unknown as Record<string, unknown>)[row.feature]
                    const display = row.format ? row.format(value) : String(value ?? '—')
                    return (
                      <li key={row.label} className="flex items-center gap-2">
                        <Check className={`h-4 w-4 shrink-0 ${display === '✓' ? 'text-[var(--color-success)]' : display === '—' ? 'text-[var(--color-text-muted)]' : 'text-[var(--color-primary)]'}`} />
                        <span className="text-[var(--color-text-secondary)]">{row.label}: <span className="font-medium text-[var(--color-text-primary)]">{display}</span></span>
                      </li>
                    )
                  })}
                </ul>
                {isCurrent ? (
                  <div className="flex items-center justify-center gap-1.5 text-xs text-[var(--color-text-muted)]">
                    <CheckCircle className="h-4 w-4 text-[var(--color-success)]" />
                    Current plan
                  </div>
                ) : (
                  <Button
                    variant={plan.price_egp === 0 ? 'ghost' : 'primary'}
                    onClick={() => plan.name !== 'free' && handleSubscribe(plan.name)}
                    loading={subscribing === plan.name}
                    disabled={plan.name === 'free'}
                    className="w-full"
                  >
                    {plan.name === 'free' ? 'Free' : <><CreditCard className="h-4 w-4" /> Subscribe</>}
                  </Button>
                )}
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
