'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  ListOrdered, Play, CheckCircle2, AlertCircle,
  Activity, RotateCcw, XCircle, ArrowRight,
} from 'lucide-react'
import Link from 'next/link'
import { Card } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { PlatformHealthCard } from '@/components/PlatformHealthCard'
import { getPublishingDashboardData, retryPublishing } from '@/lib/actions/admin-publishing'
import type { PublishingDashboardData } from '@/lib/actions/admin-publishing'

function StatCard({ icon: Icon, label, value, color, link }: {
  icon: any; label: string; value: string | number; color: string; link?: string
}) {
  const content = (
    <Card>
      <div className="flex items-center gap-3">
        <div className={`flex items-center justify-center w-10 h-10 rounded-[var(--radius-md)] ${color}`}>
          <Icon className="h-5 w-5 text-white" />
        </div>
        <div>
          <p className="text-xs text-[var(--color-text-muted)]">{label}</p>
          <p className="text-xl font-bold text-[var(--color-text-primary)]">{value}</p>
        </div>
      </div>
    </Card>
  )

  if (link) {
    return <Link href={link}>{content}</Link>
  }
  return content
}

export default function OwnerPublishingDashboardPage() {
  const [data, setData] = useState<PublishingDashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retrying, setRetrying] = useState<Set<string>>(new Set())
  const { toast } = useToast()

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await getPublishingDashboardData()
      setData(result)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load dashboard')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])

  const handleRetryDeadJob = async (id: string) => {
    setRetrying((prev) => new Set(prev).add(id))
    try {
      await retryPublishing(id)
      toast('success', 'Job re-queued')
      fetchData()
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Failed to retry')
    } finally {
      setRetrying((prev) => {
        const next = new Set(prev)
        next.delete(id)
        return next
      })
    }
  }

  const SectionHeader = ({ title, link, linkLabel }: { title: string; link?: string; linkLabel?: string }) => (
    <div className="flex items-center justify-between">
      <h2 className="text-base font-semibold text-[var(--color-text-primary)]">{title}</h2>
      {link && (
        <Link href={link} className="flex items-center gap-1 text-xs font-medium text-[var(--color-primary)] hover:underline">
          {linkLabel || 'View all'} <ArrowRight className="h-3 w-3" />
        </Link>
      )}
    </div>
  )

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-bold text-[var(--color-text-primary)]">Publishing Dashboard</h1>
        <p className="text-sm text-[var(--color-text-muted)] mt-1">
          Monitor publishing health across all platforms.
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-4 rounded-[var(--radius-md)] bg-[var(--color-danger)]/10 text-sm text-[var(--color-danger)]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
          <Button variant="ghost" onClick={fetchData}>Retry</Button>
        </div>
      )}

      {/* Queue Overview */}
      <div className="space-y-4">
        <SectionHeader title="Queue Overview" link="/owner/publishing/queue" linkLabel="View Queue" />
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => <Card key={i}><Skeleton className="h-16 w-full" /></Card>)
          ) : (
            <>
              <StatCard icon={ListOrdered} label="Queued" value={data?.queueOverview.queued || 0} color="bg-blue-500" link="/owner/publishing/queue" />
              <StatCard icon={Play} label="Publishing Now" value={data?.queueOverview.publishing || 0} color="bg-yellow-500" link="/owner/publishing/queue" />
              <StatCard icon={CheckCircle2} label="Published Today" value={data?.queueOverview.publishedToday || 0} color="bg-green-500" link="/owner/publishing/history" />
              <StatCard icon={AlertCircle} label="Failed Today" value={data?.queueOverview.failedToday || 0} color="bg-red-500" link="/owner/publishing/history" />
              <StatCard icon={Activity} label="Success Rate" value={`${data?.queueOverview.successRate ?? 100}%`} color="bg-purple-500" />
            </>
          )}
        </div>
      </div>

      {/* Platform Health */}
      <div className="space-y-4">
        <SectionHeader title="Platform Health" />
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => <Card key={i}><Skeleton className="h-32 w-full" /></Card>)}
          </div>
        ) : data?.platformHealth && data.platformHealth.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {data.platformHealth.map((p) => (
              <PlatformHealthCard key={p.platform} {...p} />
            ))}
          </div>
        ) : (
          <Card>
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <Activity className="h-8 w-8 text-[var(--color-text-muted)] mb-2" />
              <p className="text-sm text-[var(--color-text-muted)]">No connected accounts yet</p>
              <p className="text-xs text-[var(--color-text-muted)] mt-1">Platform health data will appear once accounts are connected</p>
            </div>
          </Card>
        )}
      </div>

      {/* Dead Jobs */}
      <div className="space-y-4">
        <SectionHeader title="Dead Jobs" link="/owner/publishing/queue?status=failed" linkLabel="View all failed" />
        {loading ? (
          <Card><Skeleton className="h-40 w-full" /></Card>
        ) : data?.deadJobs && data.deadJobs.length > 0 ? (
          <Card>
            <div className="divide-y divide-[var(--color-border)]">
              {data.deadJobs.slice(0, 5).map((job) => (
                <div key={job.id} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-[var(--color-text-primary)] truncate">{job.contentTitle}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-[var(--color-text-muted)] capitalize">{job.platform}</span>
                      <span className="text-xs text-[var(--color-danger)] truncate">{job.error?.slice(0, 50)}</span>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    onClick={() => handleRetryDeadJob(job.id)}
                    loading={retrying.has(job.id)}
                  >
                    <RotateCcw className="h-3 w-3" />
                    Retry
                  </Button>
                </div>
              ))}
            </div>
          </Card>
        ) : (
          <Card>
            <div className="flex items-center justify-center py-8">
              <CheckCircle2 className="h-6 w-6 text-[var(--color-success)] mr-2" />
              <p className="text-sm text-[var(--color-text-secondary)]">No dead jobs — all clear</p>
            </div>
          </Card>
        )}
      </div>

      {/* Recent Webhooks */}
      <div className="space-y-4">
        <SectionHeader title="Recent Webhooks" link="/owner/publishing/webhooks" linkLabel="View all webhooks" />
        {loading ? (
          <Card><Skeleton className="h-32 w-full" /></Card>
        ) : data?.recentWebhooks && data.recentWebhooks.length > 0 ? (
          <Card>
            <div className="space-y-2">
              {data.recentWebhooks.map((wh) => (
                <div key={wh.id} className="flex items-center gap-3 py-2 border-b border-[var(--color-border)] last:border-0">
                  <code className="text-xs text-[var(--color-text-primary)] flex-1">{wh.eventType}</code>
                  <span className={`inline-flex text-xs font-medium px-2 py-0.5 rounded-full ${
                    wh.direction === 'incoming' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'
                  }`}>
                    {wh.direction}
                  </span>
                  <span className={`inline-flex text-xs font-medium px-2 py-0.5 rounded-full ${
                    wh.status === 'success' ? 'bg-green-100 text-green-700' :
                    wh.status === 'failed' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-500'
                  }`}>
                    {wh.status || 'N/A'}
                  </span>
                  <span className="text-xs text-[var(--color-text-muted)] whitespace-nowrap">
                    {new Date(wh.createdAt).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        ) : (
          <Card>
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <Activity className="h-8 w-8 text-[var(--color-text-muted)] mb-2" />
              <p className="text-sm text-[var(--color-text-muted)]">No webhook events yet</p>
              <p className="text-xs text-[var(--color-text-muted)] mt-1">Webhook data will appear once integrations receive events</p>
            </div>
          </Card>
        )}
      </div>
    </div>
  )
}
