'use client'

import { useState, useCallback } from 'react'
import { Lightbulb, RefreshCw, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Skeleton'
import { useToast } from '@/components/ui/Toast'
import { generateAnalyticsInsights } from '@/lib/actions/analytics'

interface AnalyticsAiInsightsProps {
  workspaceId: string
}

export function AnalyticsAiInsights({ workspaceId }: AnalyticsAiInsightsProps) {
  const [insights, setInsights] = useState<string[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { toast } = useToast()

  const handleGenerate = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await generateAnalyticsInsights(workspaceId)
      if (result.error) {
        setError(result.error)
        toast('error', result.error)
      } else if (result.insights && result.insights.length > 0) {
        setInsights(result.insights)
      } else {
        setInsights(['No insights available yet. Publish more posts to get actionable recommendations.'])
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to generate insights'
      setError(msg)
      toast('error', msg)
    } finally {
      setLoading(false)
    }
  }, [workspaceId, toast])

  return (
    <div>
      {!insights && !loading && !error && (
        <div className="flex flex-col items-center justify-center py-8 border border-dashed border-[var(--color-border)] rounded-[var(--radius-lg)]">
          <Lightbulb className="h-8 w-8 text-[var(--color-text-muted)] mb-3" />
          <p className="text-sm text-[var(--color-text-muted)] mb-4">Generate AI-powered insights about your content performance</p>
          <Button variant="secondary" onClick={handleGenerate}>
            <Lightbulb className="h-4 w-4" />
            Generate insights
          </Button>
        </div>
      )}

      {loading && (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-[var(--radius-lg)]" />
          ))}
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 p-3 rounded-[var(--radius-md)] bg-[var(--color-danger)]/10 text-sm text-[var(--color-danger)]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
          <Button variant="ghost" onClick={handleGenerate} className="ml-auto">
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </Button>
        </div>
      )}

      {insights && !loading && (
        <div className="space-y-3">
          {insights.map((insight, i) => (
            <div
              key={i}
              className="flex items-start gap-3 rounded-[var(--radius-lg)] border border-[var(--color-primary)]/10 bg-[var(--color-primary)]/5 p-4"
            >
              <div className="rounded-full bg-[var(--color-primary)]/10 p-1.5 shrink-0 mt-0.5">
                <Lightbulb className="h-4 w-4 text-[var(--color-primary)]" />
              </div>
              <p className="text-sm text-[var(--color-text-primary)]">{insight}</p>
            </div>
          ))}
          <Button variant="ghost" onClick={handleGenerate} loading={loading}>
            <RefreshCw className="h-4 w-4" />
            Regenerate
          </Button>
        </div>
      )}
    </div>
  )
}
