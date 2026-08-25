'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  Send, Search, RefreshCw, CheckCircle, AlertCircle, XCircle,
  ExternalLink,
} from 'lucide-react'
import { useToast } from '@/components/ui/Toast'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { SkeletonCard } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { getPublishLogsByWorkspace, getConnectedAccounts, disconnectAccount } from '@/lib/actions/publishing'
import { publishSingleItem } from '@/lib/actions/publishing'
import type { PublishLog, ConnectedAccount } from '@/types'
import { useI18n } from '@/components/I18nProvider'


const POLL_INTERVAL = 30000

function StatusIcon({ status }: { status: string }) {
  switch (status) {
    case 'published': return <CheckCircle className="h-4 w-4 text-[var(--color-success)]" />
    case 'failed': return <XCircle className="h-4 w-4 text-[var(--color-danger)]" />
    case 'publishing': return <RefreshCw className="h-4 w-4 text-[var(--color-warning)] animate-spin" />
    default: return <Send className="h-4 w-4 text-[var(--color-text-muted)]" />
  }
}

function StatusBadge({ status }: { status: string }) {
  const { t } = useI18n()
  const colors: Record<string, string> = {
    queued: 'bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)]',
    publishing: 'bg-[var(--color-warning)]/10 text-[var(--color-warning)]',
    published: 'bg-[var(--color-success)]/10 text-[var(--color-success)]',
    failed: 'bg-[var(--color-danger)]/10 text-[var(--color-danger)]',
  }
  return (
    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${colors[status] || colors.queued}`}>
      {t(status)}
    </span>
  )
}

interface Props {
  workspaceId: string
  initialLogs: PublishLog[]
  initialAccounts: ConnectedAccount[]
  canPublish: boolean
}

export function PublishingClient({ workspaceId, initialLogs, initialAccounts, canPublish }: Props) {
  const { t } = useI18n()
  const { toast } = useToast()
  const [logs, setLogs] = useState<PublishLog[]>(initialLogs)
  const [accounts, setAccounts] = useState<ConnectedAccount[]>(initialAccounts)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [retrying, setRetrying] = useState<string | null>(null)

  const filtered = logs.filter((log) => {
    if (statusFilter !== 'all' && log.status !== statusFilter) return false
    if (search) {
      const q = search.toLowerCase()
      if (!log.platform_post_id?.toLowerCase().includes(q) && !log.error_message?.toLowerCase().includes(q)) return false
    }
    return true
  })

  const hasPending = logs.some((l) => l.status === 'queued' || l.status === 'publishing')

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [logsData, accountsData] = await Promise.all([
        getPublishLogsByWorkspace(workspaceId),
        getConnectedAccounts(workspaceId),
      ])
      setLogs(logsData)
      setAccounts(accountsData)
    } catch (e) {
      setError(e instanceof Error ? e.message : t('Failed to load publishing data'))
    } finally {
      setLoading(false)
    }
  }, [workspaceId])

  useEffect(() => {
    if (!hasPending) return
    const interval = setInterval(fetchData, POLL_INTERVAL)
    return () => clearInterval(interval)
  }, [hasPending, fetchData])

  async function handleRetry(logId: string, contentId: string) {
    setRetrying(logId)
    try {
      await publishSingleItem(contentId, workspaceId)
      toast('success', t('Retrying publish'))
      fetchData()
    } catch (e) {
      toast('error', e instanceof Error ? e.message : t('Retry failed'))
    } finally {
      setRetrying(null)
    }
  }

  async function handleDisconnect(accountId: string) {
    try {
      await disconnectAccount(accountId)
      toast('success', t('Account disconnected'))
      fetchData()
    } catch (e) {
      toast('error', e instanceof Error ? e.message : t('Failed to disconnect'))
    }
  }

  if (!canPublish) {
    return (
      <div className="p-6 max-w-5xl mx-auto">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-[var(--color-text-primary)]">{t('Publishing')}</h1>
            <p className="text-sm text-[var(--color-text-muted)]">{t('Monitor and manage published content.')}</p>
          </div>
        </div>
        <Card>
          <div className="flex flex-col items-center justify-center py-16 gap-4">
            <Send className="h-12 w-12 text-[var(--color-text-muted)]" />
            <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">{t('Upgrade to publish')}</h2>
            <p className="text-sm text-[var(--color-text-muted)] text-center max-w-md">
              {t('Auto-publishing is available on paid plans. Upgrade to connect your social accounts and schedule posts.')}
            </p>
            <a href="/settings">
              <Button>{t('View plans')}</Button>
            </a>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-[var(--color-text-primary)]">{t('Publishing')}</h1>
          <p className="text-sm text-[var(--color-text-muted)]">{t('Monitor and manage published content.')}</p>
        </div>
        <Button variant="ghost" onClick={fetchData} loading={loading}>
          <RefreshCw className="h-4 w-4" />
          {t('Refresh')}
        </Button>
      </div>

      {accounts.length > 0 && (
        <Card className="mb-6">
          <div className="flex items-center justify-between mb-3 px-4 pt-4">
            <h2 className="text-sm font-medium text-[var(--color-text-primary)]">{t('Connected Accounts')}</h2>
          </div>
          <div className="px-4 pb-4 space-y-2">
            {accounts.map((a) => (
              <div key={a.id} className="flex items-center justify-between py-2 px-3 rounded-[var(--radius-sm)] bg-[var(--color-surface-secondary)]">
                <div className="flex items-center gap-3">
                  <div className={`h-2 w-2 rounded-full ${
                    a.status === 'connected' ? 'bg-[var(--color-success)]' : 'bg-[var(--color-danger)]'
                  }`} />
                  <span className="text-sm text-[var(--color-text-primary)] capitalize">{a.platform}</span>
                  <span className="text-sm text-[var(--color-text-muted)]">{a.account_name}</span>
                  {a.token_expires_at && new Date(a.token_expires_at) < new Date() && (
                    <span className="text-xs text-[var(--color-danger)]">{t('Token expired')}</span>
                  )}
                </div>
                <Button variant="ghost" onClick={() => handleDisconnect(a.id)}>
                  {t('Disconnect')}
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card className="mb-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-text-muted)]" />
            <input value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder={t('Search by post ID or error...')}
              className="w-full h-9 pl-9 pr-3 text-sm bg-[var(--color-surface-secondary)] border border-[var(--color-border)] rounded-[var(--radius-md)] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]" />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-3 text-sm bg-[var(--color-surface-secondary)] border border-[var(--color-border)] rounded-[var(--radius-md)] text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]">
            <option value="all">{t('All status')}</option>
            <option value="queued">{t('Queued')}</option>
            <option value="publishing">{t('Publishing')}</option>
            <option value="published">{t('Published')}</option>
            <option value="failed">{t('Failed')}</option>
          </select>
        </div>
      </Card>

      {error ? (
        <Card>
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <AlertCircle className="h-8 w-8 text-[var(--color-danger)]" />
            <p className="text-sm text-[var(--color-danger)]">{error}</p>
            <Button onClick={fetchData}>{t('Retry')}</Button>
          </div>
        </Card>
      ) : loading && logs.length === 0 ? (
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Send}
          title={t('No publishing activity')}
          description={search || statusFilter !== 'all' ? t('Try adjusting your filters.') : t('Content you publish will appear here.')}
          actionLabel={search || statusFilter !== 'all' ? t('Clear filters') : undefined}
          onAction={() => { setSearch(''); setStatusFilter('all') }}
        />
      ) : (
        <div className="space-y-2">
          {filtered.map((log) => (
            <Card key={log.id} padding={false}>
              <div className="flex items-center justify-between p-3">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className={`rounded-full p-1.5 shrink-0 ${
                    log.status === 'published' ? 'bg-[var(--color-success)]/10' :
                    log.status === 'failed' ? 'bg-[var(--color-danger)]/10' :
                    log.status === 'publishing' ? 'bg-[var(--color-warning)]/10' : 'bg-[var(--color-surface-secondary)]'
                  }`}>
                    <StatusIcon status={log.status} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <StatusBadge status={log.status} />
                      {log.platform_post_id && (
                        <span className="text-xs text-[var(--color-text-muted)]">{t('ID:')} {log.platform_post_id}</span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                      {new Date(log.attempted_at).toLocaleString()}
                    </p>
                    {log.error_message && (
                      <p className="text-xs text-[var(--color-danger)] mt-0.5 break-words">{log.error_message}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {log.platform_post_url && (
                    <a href={log.platform_post_url} target="_blank" rel="noopener noreferrer"
                      className="p-1.5 rounded-[var(--radius-sm)] text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-surface-secondary)] transition-colors">
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                  {log.status === 'failed' && (
                    <Button variant="ghost" onClick={() => handleRetry(log.id, log.content_id)} loading={retrying === log.id}>
                      <RefreshCw className="h-3.5 w-3.5" />
                      {t('Retry')}
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
