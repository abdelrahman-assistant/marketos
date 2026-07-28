'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Target, ArrowRight, CheckCircle, Edit3 } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { getStrategy } from '@/lib/actions/strategy'
import type { Strategy } from '@/types'

interface StrategyDashboardProps {
  workspaceId: string
}

export function StrategyDashboard({ workspaceId }: StrategyDashboardProps) {
  const [strategy, setStrategy] = useState<Strategy | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    async function fetch() {
      try {
        const data = await getStrategy(workspaceId)
        if (!cancelled) {
          setStrategy(data)
          setError(null)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load strategy')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetch()
    return () => { cancelled = true }
  }, [workspaceId])

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    )
  }

  if (error) {
    return (
      <EmptyState
        icon={Target}
        title="Could not load strategy"
        description={error}
        actionLabel="Retry"
        onAction={() => {
          setLoading(true)
          setError(null)
          getStrategy(workspaceId).then(setStrategy).catch((err) => setError(err.message)).finally(() => setLoading(false))
        }}
      />
    )
  }

  if (!strategy) {
    return (
      <div>
        <EmptyState
          icon={Target}
          title="Welcome! Let's build your marketing strategy."
          description="Define your brand, goals, and audience to unlock smarter AI suggestions."
        />
        <div className="flex flex-col sm:flex-row gap-4 justify-center mt-6">
          <Link href="/strategy/quick-start">
            <Button variant="primary" className="w-full sm:w-auto">
              Quick Start (30 sec)
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link href="/strategy/wizard">
            <Button variant="secondary" className="w-full sm:w-auto">
              Full Strategy Wizard
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  if (!strategy.is_complete) {
    return (
      <div>
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-xl font-bold text-[var(--color-text-primary)]">
            Strategy
          </h1>
          <Link href="/strategy/wizard">
            <Button variant="primary">
              Continue
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
        <Card>
          <div className="flex items-center gap-4 mb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-warning)]/10 text-[var(--color-warning)]">
              <Edit3 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-semibold text-[var(--color-text-primary)]">
                Strategy in progress
              </h3>
              <p className="text-sm text-[var(--color-text-muted)]">
                Continue where you left off to unlock smarter AI suggestions.
              </p>
            </div>
          </div>
          {strategy.brand_name && (
            <p className="text-sm text-[var(--color-text-secondary)]">
              Brand: <span className="font-medium">{strategy.brand_name}</span>
            </p>
          )}
          {strategy.industry && (
            <p className="text-sm text-[var(--color-text-secondary)]">
              Industry: <span className="font-medium">{strategy.industry}</span>
            </p>
          )}
        </Card>
      </div>
    )
  }

  const goals = strategy.goals as Record<string, string> | null
  const audience = strategy.audience as Record<string, string> | null
  const brandVoice = strategy.brand_voice as { tone?: string; values?: string[]; messagingStyle?: string } | null

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-bold text-[var(--color-text-primary)]">
            Strategy
          </h1>
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-success)]/10 px-3 py-0.5 text-xs font-medium text-[var(--color-success)]">
            <CheckCircle className="h-3 w-3" />
            Complete
          </span>
        </div>
        <Link href="/strategy/wizard">
          <Button variant="secondary">
            <Edit3 className="h-4 w-4" />
            Edit
          </Button>
        </Link>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <h3 className="font-semibold text-[var(--color-text-primary)] mb-3">
            Brand
          </h3>
          <div className="space-y-2">
            <p className="text-sm">
              <span className="text-[var(--color-text-muted)]">Name:</span>{' '}
              <span className="text-[var(--color-text-primary)] font-medium">
                {strategy.brand_name || 'Not set'}
              </span>
            </p>
            <p className="text-sm">
              <span className="text-[var(--color-text-muted)]">Industry:</span>{' '}
              <span className="text-[var(--color-text-primary)]">
                {strategy.industry || 'Not set'}
              </span>
            </p>
            {strategy.description && (
              <p className="text-sm">
                <span className="text-[var(--color-text-muted)]">About:</span>{' '}
                <span className="text-[var(--color-text-primary)]">
                  {strategy.description}
                </span>
              </p>
            )}
          </div>
        </Card>

        <Card>
          <h3 className="font-semibold text-[var(--color-text-primary)] mb-3">
            Goals & Audience
          </h3>
          <div className="space-y-2">
            {goals?.primary && (
              <p className="text-sm">
                <span className="text-[var(--color-text-muted)]">Goal:</span>{' '}
                <span className="text-[var(--color-text-primary)]">
                  {goals.primary}
                </span>
              </p>
            )}
            {audience?.demographics && (
              <p className="text-sm">
                <span className="text-[var(--color-text-muted)]">Audience:</span>{' '}
                <span className="text-[var(--color-text-primary)]">
                  {audience.demographics}
                </span>
              </p>
            )}
            {audience?.painPoints && (
              <p className="text-sm">
                <span className="text-[var(--color-text-muted)]">Pain points:</span>{' '}
                <span className="text-[var(--color-text-primary)]">
                  {audience.painPoints}
                </span>
              </p>
            )}
          </div>
        </Card>

        <Card>
          <h3 className="font-semibold text-[var(--color-text-primary)] mb-3">
            Brand Voice
          </h3>
          <div className="space-y-2">
            {brandVoice?.tone && (
              <p className="text-sm">
                <span className="text-[var(--color-text-muted)]">Tone:</span>{' '}
                <span className="text-[var(--color-text-primary)] capitalize">
                  {brandVoice.tone}
                </span>
              </p>
            )}
            {brandVoice?.values && brandVoice.values.length > 0 && (
              <div>
                <span className="text-xs text-[var(--color-text-muted)]">Values:</span>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {brandVoice.values.map((v: string) => (
                    <span
                      key={v}
                      className="inline-block rounded-full bg-[var(--color-primary)]/10 px-2.5 py-0.5 text-xs font-medium text-[var(--color-primary)]"
                    >
                      {v}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  )
}

function SkeletonCard() {
  return (
    <div className="rounded-[var(--radius-lg)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)] p-6 space-y-4">
      <Skeleton className="h-5 w-2/5" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-4/5" />
    </div>
  )
}
