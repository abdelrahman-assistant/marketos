'use client'

import { useState } from 'react'
import { Check, CheckCircle, CreditCard, ArrowLeft, Zap } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useToast } from '@/components/ui/Toast'
import type { CurrentPlanInfo } from '@/lib/actions/billing'
import type { Plan } from '@/types'
import { useI18n } from '@/components/I18nProvider'


interface Props {
  current: CurrentPlanInfo
  allPlans: Plan[]
}

interface PlanCardData {
  name: string
  priceLabel: string
  limitRows: { label: string; value: string }[]
  features: string[]
  highlight?: boolean
}

function buildCardData(plan: Plan): PlanCardData {
  const isPro = plan.name === 'pro'
  return {
    name: plan.name,
    priceLabel: plan.price_egp === 0 ? 'Free' : `${plan.price_egp} EGP/month`,
    limitRows: [
      { label: 'Workspaces', value: `${plan.workspace_limit}` },
      {
        label: 'Posts per month',
        value: plan.posts_per_month < 0 ? 'Unlimited' : `${plan.posts_per_month}`,
      },
    ],
    features: isPro
      ? [
          'Strategy',
          'Planning',
          'Post Studio',
          'Calendar',
          'Media Library',
          'Share Links',
          'Scheduled publishing',
        ]
      : [
          'Strategy',
          'Planning',
          'Post Studio',
          'Calendar',
          'Media Library',
          'Share Links',
          'Manual publishing',
        ],
    highlight: isPro,
  }
}

export function PlansClient({ current, allPlans }: Props) {
  const { t } = useI18n()
  const { toast } = useToast()
  const [subscribing, setSubscribing] = useState<string | null>(null)

  const plans = allPlans.filter((p) => p.name === 'free' || p.name === 'pro')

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
        window.location.assign(data.checkoutUrl)
      } else {
        toast('error', data.error || t('Failed to start payment'))
      }
    } catch {
      toast('error', t('Failed to start payment'))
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
          <h1 className="text-xl font-bold text-[var(--color-text-primary)]">{t('Plans & Pricing')}</h1>
          <p className="text-sm text-[var(--color-text-muted)]">{t('Choose the plan that fits your needs.')}</p>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4 mb-8">
        {plans.map((plan) => {
          const data = buildCardData(plan)
          const isCurrent = current.plan.name === plan.name
          return (
            <Card
              key={plan.id}
              className={`relative ${isCurrent ? 'ring-2 ring-[var(--color-primary)]' : ''} ${data.highlight ? 'border-[var(--color-primary)]' : ''}`}
            >
              {data.highlight && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[var(--color-primary)] text-white text-xs font-medium">
                  <Zap className="h-3 w-3" />
                  {t('Most popular')}
                </span>
              )}
              <div className="text-center">
                <h3 className="text-lg font-bold text-[var(--color-text-primary)] capitalize mb-1">{t(data.name)}</h3>
                <p className="text-3xl font-bold text-[var(--color-text-primary)] mb-1">{t(data.priceLabel)}</p>
                <ul className="space-y-2 my-6 text-sm text-left">
                  {data.limitRows.map((row) => (
                    <li key={row.label} className="flex items-center gap-2">
                      <Check className="h-4 w-4 shrink-0 text-[var(--color-primary)]" />
                       <span className="text-[var(--color-text-secondary)]">{t(row.label)}: <span className="font-medium text-[var(--color-text-primary)]">{t(row.value)}</span></span>
                    </li>
                  ))}
                  <li className="pt-2 border-t border-[var(--color-border)]" />
                  {data.features.map((feature) => (
                    <li key={feature} className="flex items-center gap-2">
                      <Check className="h-4 w-4 shrink-0 text-[var(--color-success)]" />
                      <span className="text-[var(--color-text-secondary)]">{t(feature)}</span>
                    </li>
                  ))}
                </ul>
                {isCurrent ? (
                  <div className="flex items-center justify-center gap-1.5 text-xs text-[var(--color-text-muted)]">
                    <CheckCircle className="h-4 w-4 text-[var(--color-success)]" />
                    {t('Current plan')}
                  </div>
                ) : (
                  <Button
                    variant={data.highlight ? 'primary' : 'ghost'}
                    onClick={() => handleSubscribe(plan.name)}
                    loading={subscribing === plan.name}
                    disabled={!data.highlight}
                    className="w-full"
                  >
                    {data.highlight ? (
                      <><CreditCard className="h-4 w-4" /> {t('Subscribe')}</>
                    ) : (
                       t('Free')
                    )}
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
