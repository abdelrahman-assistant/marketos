'use client'

import { useState, useCallback, Fragment } from 'react'
import { Check, CheckCircle, Globe, ExternalLink, RefreshCw, Trash2, AlertCircle, CreditCard, XCircle, Users, Eye } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useToast } from '@/components/ui/Toast'
import { UpgradeBadge } from '@/components/UpgradeOverlay'
import { cancelSubscription, reactivateSubscription } from '@/lib/actions/billing'
import { disconnectAccount } from '@/lib/actions/publishing'
import { MembersSection } from './MembersSection'
import type { CurrentPlanInfo } from '@/lib/actions/billing'
import type { Plan, ConnectedAccount, PublishLog, Subscription } from '@/types'

const planFeatures: Record<string, { label: string; free: string; starter: string; pro: string }[]> = {
  basics: [
    { label: 'Workspaces', free: '1', starter: '3', pro: '10' },
    { label: 'Posts per month', free: '50', starter: '500', pro: '5,000' },
    { label: 'Storage', free: '100 MB', starter: '1 GB', pro: '10 GB' },
  ],
  features: [
    { label: 'AI generations/day', free: '5', starter: '50', pro: '200' },
    { label: 'Scheduled publishing', free: '—', starter: '✓', pro: '✓' },
    { label: 'Calendar sharing', free: '—', starter: '✓', pro: '✓' },
    { label: 'Priority support', free: '—', starter: '—', pro: '✓' },
  ],
}

interface SettingsClientProps {
  current: CurrentPlanInfo
  allPlans: Plan[]
  workspaceId: string | null
  connectedAccounts: ConnectedAccount[]
  publishLogs: PublishLog[]
  canPublish: boolean
  subscription: Subscription
  referralCount: number
  role: 'owner' | 'editor' | 'viewer' | null
}

export default function SettingsClient({
  current, allPlans, workspaceId,
  connectedAccounts: initialAccounts, publishLogs: initialLogs, canPublish, subscription, referralCount, role,
}: SettingsClientProps) {
  const { toast } = useToast()
  const [accounts, setAccounts] = useState(initialAccounts)
  const [disconnecting, setDisconnecting] = useState<string | null>(null)
  const [subscribing, setSubscribing] = useState<string | null>(null)
  const [cancelling, setCancelling] = useState(false)
  const [reactivating, setReactivating] = useState(false)
  const [showCancelConfirm, setShowCancelConfirm] = useState(false)

  const handleDisconnect = useCallback(async (id: string) => {
    setDisconnecting(id)
    try {
      await disconnectAccount(id)
      setAccounts((prev) => prev.filter((a) => a.id !== id))
      toast('success', 'Account disconnected')
    } catch {
      toast('error', 'Failed to disconnect account')
    } finally {
      setDisconnecting(null)
    }
  }, [toast])

  const handleConnect = useCallback(() => {
    if (!workspaceId) return
    window.location.href = `/api/auth/meta?workspace_id=${workspaceId}&platform=facebook`
  }, [workspaceId])

  const handleSubscribe = useCallback(async (planName: string) => {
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
  }, [toast])

  const handleReactivate = useCallback(async () => {
    setReactivating(true)
    try {
      await reactivateSubscription()
      toast('success', 'Subscription reactivated')
    } catch {
      toast('error', 'Failed to reactivate subscription')
    } finally {
      setReactivating(false)
    }
  }, [toast])

  const handleCancel = useCallback(async () => {
    setCancelling(true)
    try {
      await cancelSubscription()
      setShowCancelConfirm(false)
      toast('success', 'Subscription canceled. Access continues until period end.')
    } catch {
      toast('error', 'Failed to cancel subscription')
    } finally {
      setCancelling(false)
    }
  }, [toast])

  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-[var(--color-text-primary)]">Settings</h1>
        {role === 'viewer' && (
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-[var(--radius-md)] bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/20 text-xs text-[var(--color-warning)] font-medium">
            <Eye className="h-3.5 w-3.5" />
            Viewing as client
          </div>
        )}
      </div>

      <div className="max-w-2xl space-y-8">
        {/* Plan Card */}
        <Card>
          <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-1">Current plan</h2>
          <p className="text-xs text-[var(--color-text-muted)] mb-4 capitalize">
            {current.plan.name} &mdash; {current.plan.price_egp === 0 ? 'Free' : `${current.plan.price_egp} EGP/month`}
          </p>
          <div className="space-y-3">
            <UsageBar label="Workspaces" used={current.usage.workspaces} limit={current.plan.workspace_limit} />
            <UsageBar label="Posts this month" used={current.usage.postsThisMonth} limit={current.plan.posts_per_month} />
            <UsageBar label="AI generations today" used={current.usage.aiToday} limit={current.plan.ai_generations_per_day} />
            <UsageBar label="Storage" used={current.usage.storageMb} limit={current.plan.storage_mb} unit="MB" />
          </div>
        </Card>

        {/* Connected Accounts */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">Connected Accounts</h2>
            {!canPublish && <UpgradeBadge />}
          </div>

          {canPublish ? (
            <>
              {accounts.length === 0 ? (
                <Card>
                  <div className="flex flex-col items-center py-6">
                    <Globe className="h-8 w-8 text-[var(--color-text-muted)] mb-3" />
                    <p className="text-sm font-medium text-[var(--color-text-primary)] mb-1">No accounts connected</p>
                    <p className="text-xs text-[var(--color-text-muted)] mb-4">Connect a Globe page to publish content.</p>
                    <Button variant="secondary" onClick={handleConnect}>
                      <Globe className="h-4 w-4" />
                      Connect Globe
                    </Button>
                  </div>
                </Card>
              ) : (
                <div className="space-y-3">
                  {accounts.map((account) => (
                    <Card key={account.id} padding={false}>
                      <div className="flex items-center justify-between p-4">
                        <div className="flex items-center gap-3">
                          <div className="rounded-full bg-[var(--color-primary)]/10 p-2">
                            <Globe className="h-5 w-5 text-[var(--color-primary)]" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-[var(--color-text-primary)]">{account.account_name}</p>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className={`inline-block h-1.5 w-1.5 rounded-full ${
                                account.status === 'connected' ? 'bg-[var(--color-success)]' : account.status === 'expired' ? 'bg-[var(--color-warning)]' : 'bg-[var(--color-danger)]'
                              }`} />
                              <span className="text-xs text-[var(--color-text-muted)] capitalize">{account.status}</span>
                              {account.token_expires_at && (
                                <span className="text-xs text-[var(--color-text-muted)]">
                                  Expires {formatDate(account.token_expires_at)}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {account.status === 'expired' && (
                            <Button variant="ghost" onClick={handleConnect}>
                              <RefreshCw className="h-4 w-4" />
                              Reconnect
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            loading={disconnecting === account.id}
                            onClick={() => handleDisconnect(account.id)}
                          >
                            <Trash2 className="h-4 w-4 text-[var(--color-danger)]" />
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ))}
                  <Button variant="secondary" onClick={handleConnect}>
                    <Globe className="h-4 w-4" />
                    Connect another account
                  </Button>
                </div>
              )}
            </>
          ) : (
            <Card>
              <div className="flex flex-col items-center py-6">
                <Globe className="h-8 w-8 text-[var(--color-text-muted)] mb-3" />
                <p className="text-sm font-medium text-[var(--color-text-primary)] mb-1">Publishing requires a paid plan</p>
                <p className="text-xs text-[var(--color-text-muted)] mb-4 text-center">Upgrade to Starter or Pro to connect accounts and publish content.</p>
                <Button variant="primary" onClick={() => window.location.href = '/settings'}>
                  View plans
                </Button>
              </div>
            </Card>
          )}
        </div>

        {/* Subscription Management */}
        {subscription.status === 'pending' ? null : (
          <div>
            <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-4">Subscription</h2>
            <Card>
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`inline-block h-2 w-2 rounded-full ${
                      subscription.status === 'active' ? 'bg-[var(--color-success)]' :
                      subscription.status === 'canceled' ? 'bg-[var(--color-warning)]' :
                      'bg-[var(--color-text-muted)]'
                    }`} />
                    <p className="text-sm font-medium text-[var(--color-text-primary)] capitalize">{subscription.status}</p>
                  </div>
                  {subscription.expires_at && (
                    <p className="text-xs text-[var(--color-text-muted)]">
                      {subscription.status === 'canceled' ? 'Access until ' : 'Expires '}
                      {formatDate(subscription.expires_at)}
                    </p>
                  )}
                  {subscription.amount_egp && (
                    <p className="text-xs text-[var(--color-text-muted)]">{subscription.amount_egp} EGP/month</p>
                  )}
                </div>
                {subscription.status === 'active' && (
                  <div className="flex items-center gap-2">
                    {showCancelConfirm ? (
                      <>
                        <Button variant="ghost" onClick={() => setShowCancelConfirm(false)}>Keep plan</Button>
                        <Button variant="secondary" loading={cancelling} onClick={handleCancel}>
                          <XCircle className="h-4 w-4" />
                          Confirm cancel
                        </Button>
                      </>
                    ) : (
                      <Button variant="ghost" onClick={() => setShowCancelConfirm(true)}>
                        <CreditCard className="h-4 w-4" />
                        Cancel
                      </Button>
                    )}
                  </div>
                )}
                {subscription.status === 'canceled' && (
                  <Button variant="primary" loading={reactivating} onClick={handleReactivate}>
                    <CheckCircle className="h-4 w-4" />
                    Reactivate
                  </Button>
                )}
              </div>
            </Card>
          </div>
        )}

        {/* Members */}
        {workspaceId && role === 'owner' && (
          <MembersSection workspaceId={workspaceId} currentRole={role} />
        )}

        {/* Publishing History */}
        <div>
          <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-4">Publishing History</h2>
          {initialLogs.length === 0 ? (
            <Card>
              <p className="text-sm text-[var(--color-text-muted)] text-center py-6">No publishing history yet.</p>
            </Card>
          ) : (
            <div className="space-y-2">
              {initialLogs.slice(0, 20).map((log) => (
                <Card key={log.id} padding={false}>
                  <div className="flex items-center justify-between p-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`rounded-full p-1.5 shrink-0 ${
                        log.status === 'published' ? 'bg-[var(--color-success)]/10' :
                        log.status === 'failed' ? 'bg-[var(--color-danger)]/10' :
                        log.status === 'publishing' ? 'bg-[var(--color-warning)]/10' : 'bg-[var(--color-surface-secondary)]'
                      }`}>
                        {log.status === 'published' ? <CheckCircle className="h-4 w-4 text-[var(--color-success)]" /> :
                         log.status === 'failed' ? <AlertCircle className="h-4 w-4 text-[var(--color-danger)]" /> :
                         <RefreshCw className="h-4 w-4 text-[var(--color-warning)] animate-spin" />}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm text-[var(--color-text-primary)] truncate capitalize">{log.status}</p>
                        <p className="text-xs text-[var(--color-text-muted)]">{formatDate(log.attempted_at)}</p>
                        {log.error_message && (
                          <p className="text-xs text-[var(--color-danger)] mt-0.5 truncate max-w-[250px]">{log.error_message}</p>
                        )}
                      </div>
                    </div>
                    {log.platform_post_url && (
                      <a
                        href={log.platform_post_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="shrink-0 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Referrals */}
        <div>
          <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-4">Referrals</h2>
          <Card>
            <div className="flex items-center gap-4">
              <div className="rounded-full bg-[var(--color-primary)]/10 p-3">
                <Users className="h-5 w-5 text-[var(--color-primary)]" />
              </div>
              <div>
                <p className="text-2xl font-bold text-[var(--color-text-primary)]">{referralCount}</p>
                <p className="text-xs text-[var(--color-text-muted)]">people signed up through your shared calendar</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Compare Plans */}
        <div>
          <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-4">Compare plans</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)]">
                  <th className="text-left py-3 pr-4 text-xs font-medium text-[var(--color-text-muted)]">Feature</th>
                  {allPlans.map((p) => (
                    <th key={p.id} className="py-3 px-4 text-left text-xs font-semibold text-[var(--color-text-primary)] capitalize">
                      <div>{p.name}</div>
                      <div className="text-[var(--color-text-muted)] font-normal mt-0.5">
                        {p.price_egp === 0 ? 'Free' : `${p.price_egp} EGP/mo`}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Object.entries(planFeatures).map(([group, features]) => (
                  <Fragment key={group}>
                    {group === 'features' && <tr key="spacer"><td colSpan={4} className="h-2" /></tr>}
                    {features.map((f) => (
                      <tr key={f.label} className="border-b border-[var(--color-border)] last:border-0">
                        <td className="py-3 pr-4 text-sm text-[var(--color-text-secondary)]">{f.label}</td>
                        <td className={`py-3 px-4 ${current.plan.name === 'free' ? 'font-medium text-[var(--color-text-primary)]' : 'text-[var(--color-text-muted)]'}`}>{f.free}</td>
                        <td className={`py-3 px-4 ${current.plan.name === 'starter' ? 'font-medium text-[var(--color-text-primary)]' : 'text-[var(--color-text-muted)]'}`}>{f.starter}</td>
                        <td className={`py-3 px-4 ${current.plan.name === 'pro' ? 'font-medium text-[var(--color-text-primary)]' : 'text-[var(--color-text-muted)]'}`}>{f.pro}</td>
                      </tr>
                    ))}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Upgrade */}
        <div>
          <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-4">Upgrade</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {allPlans.filter((p) => p.name !== 'free').map((plan) => (
              <Card key={plan.id}>
                <h3 className="text-base font-bold text-[var(--color-text-primary)] capitalize mb-1">{plan.name}</h3>
                <p className="text-2xl font-bold text-[var(--color-text-primary)] mb-4">
                  {plan.price_egp} <span className="text-sm font-normal text-[var(--color-text-muted)]">EGP/month</span>
                </p>
                <ul className="space-y-2 mb-6 text-sm text-[var(--color-text-secondary)]">
                  <li className="flex items-center gap-2"><Check className="h-4 w-4 text-[var(--color-success)] shrink-0" />{plan.workspace_limit} workspaces</li>
                  <li className="flex items-center gap-2"><Check className="h-4 w-4 text-[var(--color-success)] shrink-0" />{plan.posts_per_month.toLocaleString()} posts/month</li>
                  <li className="flex items-center gap-2"><Check className="h-4 w-4 text-[var(--color-success)] shrink-0" />{plan.ai_generations_per_day} AI generations/day</li>
                  {plan.has_publishing && <li className="flex items-center gap-2"><Check className="h-4 w-4 text-[var(--color-success)] shrink-0" />Scheduled publishing</li>}
                </ul>
                {current.plan.name === plan.name ? (
                  <div className="flex items-center gap-2 text-xs text-[var(--color-text-muted)]">
                    <CheckCircle className="h-4 w-4 text-[var(--color-success)]" />
                    Current plan
                  </div>
                ) : (
                  <Button
                    variant="secondary"
                    onClick={() => handleSubscribe(plan.name)}
                    loading={subscribing === plan.name}
                    className="w-full"
                  >
                    <CreditCard className="h-4 w-4" />
                    Subscribe
                  </Button>
                )}
              </Card>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function UsageBar({ label, used, limit, unit }: { label: string; used: number; limit: number; unit?: string }) {
  const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-[var(--color-text-secondary)]">{label}</span>
        <span className="text-xs text-[var(--color-text-muted)]">{used}{unit || ''} / {limit}{unit || ''}</span>
      </div>
      <div className="h-2 rounded-full bg-[var(--color-surface-secondary)] overflow-hidden">
        <div className={`h-full rounded-full transition-all ${pct >= 90 ? 'bg-[var(--color-danger)]' : pct >= 70 ? 'bg-[var(--color-warning)]' : 'bg-[var(--color-primary)]'}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}
