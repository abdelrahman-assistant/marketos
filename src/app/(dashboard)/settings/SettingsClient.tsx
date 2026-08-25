'use client'

import { useState, useCallback, Fragment } from 'react'
import Link from 'next/link'
import { Check, CheckCircle, Globe, Camera, AtSign, Music2, ExternalLink, RefreshCw, Trash2, AlertCircle, CreditCard, XCircle, Users, Eye, Gift, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useToast } from '@/components/ui/Toast'
import { UpgradeBadge } from '@/components/UpgradeOverlay'
import { cancelSubscription, reactivateSubscription } from '@/lib/actions/billing'
import { disconnectAccount } from '@/lib/actions/publishing'
import { getAccountExpiryLabel } from '@/lib/publishing/validation'
import { MembersSection } from './MembersSection'
import type { CurrentPlanInfo } from '@/lib/actions/billing'
import type { Plan, ConnectedAccount, PublishLog, Subscription } from '@/types'
import type { WorkspaceRole } from '@/types/roles'
import { useI18n } from '@/components/I18nProvider'


const planFeatures: Record<string, { label: string; values: Record<string, string> }[]> = {
  basics: [
    { label: 'Workspaces', values: { free: '1', pro: '5' } },
    { label: 'Posts per month', values: { free: '30', pro: 'Unlimited' } },
  ],
  features: [
    { label: 'Strategy', values: { free: '✓', pro: '✓' } },
    { label: 'Planning', values: { free: '✓', pro: '✓' } },
    { label: 'Post Studio', values: { free: '✓', pro: '✓' } },
    { label: 'Calendar', values: { free: '✓', pro: '✓' } },
    { label: 'Media Library', values: { free: '✓', pro: '✓' } },
    { label: 'Share Links', values: { free: '✓', pro: '✓' } },
    { label: 'Scheduled publishing', values: { free: '—', pro: '✓' } },
  ],
}

interface SettingsClientProps {
  current: CurrentPlanInfo
  allPlans: Plan[]
  workspaceId: string | null
  connectedAccounts: Omit<ConnectedAccount, 'access_token' | 'refresh_token'>[]
  publishLogs: PublishLog[]
  canPublish: boolean
  subscription: Subscription
  referralCount: number
  role: WorkspaceRole | null
}

type TabId = 'plan' | 'publishing' | 'members' | 'referrals'

const tabs: { id: TabId; label: string; icon: typeof CreditCard }[] = [
  { id: 'plan', label: 'Plan & Billing', icon: CreditCard },
  { id: 'publishing', label: 'Publishing', icon: Globe },
  { id: 'members', label: 'Members', icon: Users },
  { id: 'referrals', label: 'Referrals', icon: Gift },
]

export default function SettingsClient({
  current, allPlans, workspaceId,
  connectedAccounts: initialAccounts, publishLogs: initialLogs, canPublish, subscription, referralCount, role,
}: SettingsClientProps) {
  const { t } = useI18n()
  const { toast } = useToast()
  const [activeTab, setActiveTab] = useState<TabId>('plan')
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
      toast('success', t('Account disconnected'))
    } catch {
      toast('error', t('Failed to disconnect account'))
    } finally {
      setDisconnecting(null)
    }
  }, [toast])

  const handleConnect = useCallback((platform: 'facebook' | 'instagram' | 'x' | 'tiktok' = 'facebook') => {
    if (!workspaceId) return
    if (platform === 'x') {
      window.location.href = `/api/auth/x?workspace_id=${workspaceId}`
      return
    }
    if (platform === 'tiktok') {
      window.location.href = `/api/auth/tiktok?workspace_id=${workspaceId}`
      return
    }
    window.location.href = `/api/auth/meta?workspace_id=${workspaceId}&platform=${platform}`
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
        toast('error', data.error || t('Failed to start payment'))
      }
    } catch {
      toast('error', t('Failed to start payment'))
    } finally {
      setSubscribing(null)
    }
  }, [toast])

  const handleReactivate = useCallback(async () => {
    setReactivating(true)
    try {
      await reactivateSubscription()
      toast('success', t('Subscription reactivated'))
    } catch {
      toast('error', t('Failed to reactivate subscription'))
    } finally {
      setReactivating(false)
    }
  }, [toast])

  const handleCancel = useCallback(async () => {
    setCancelling(true)
    try {
      await cancelSubscription()
      setShowCancelConfirm(false)
      toast('success', t('Subscription canceled. Access continues until period end.'))
    } catch {
      toast('error', t('Failed to cancel subscription'))
    } finally {
      setCancelling(false)
    }
  }, [toast])

  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })

  const platformIcon = (platform: ConnectedAccount['platform']) => {
    if (platform === 'x') return AtSign
    if (platform === 'tiktok') return Music2
    if (platform === 'instagram') return Camera
    return Globe
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-[var(--color-text-primary)]">{t('Settings')}</h1>
        {role === 'employee' && (
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-[var(--radius-md)] bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/20 text-xs text-[var(--color-warning)] font-medium">
            <Eye className="h-3.5 w-3.5" />
            {t('Employee access')}
          </div>
        )}
      </div>

      <div className="flex items-center gap-1 overflow-x-auto mb-6 border-b border-[var(--color-border)] pb-px">
        {tabs.map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 -mb-px text-sm font-medium rounded-t-[var(--radius-md)] border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
                  : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t(tab.label)}
            </button>
          )
        })}
      </div>

      <div className="max-w-2xl space-y-8">
        {activeTab === 'plan' && (
          <>
            {/* Plan Card */}
            <Card>
              <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-1">{t('Current plan')}</h2>
              <p className="text-xs text-[var(--color-text-muted)] mb-4 capitalize">
                {current.plan.name} &mdash; {current.plan.price_egp === 0 ? t('Free') : `${current.plan.price_egp} EGP/month`}
              </p>
              <div className="space-y-3">
                <UsageBar label={t('Workspaces')} used={current.usage.workspaces} limit={current.plan.workspace_limit} />
                <UsageBar label={t('Posts this month')} used={current.usage.postsThisMonth} limit={current.plan.posts_per_month} />
              </div>
            </Card>

            {/* Subscription Management */}
            {subscription.status === 'pending' ? null : (
              <div>
                <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-4">{t('Subscription')}</h2>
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
                          {subscription.status === 'canceled' ? t('Access until ') : t('Expires ')}
                          {formatDate(subscription.expires_at)}
                        </p>
                      )}
                      {subscription.amount_egp && (
                        <p className="text-xs text-[var(--color-text-muted)]">{subscription.amount_egp} {t('EGP/month')}</p>
                      )}
                    </div>
                    {subscription.status === 'active' && (
                      <div className="flex items-center gap-2">
                        {showCancelConfirm ? (
                          <>
                            <Button variant="ghost" onClick={() => setShowCancelConfirm(false)}>{t('Keep plan')}</Button>
                            <Button variant="secondary" loading={cancelling} onClick={handleCancel}>
                              <XCircle className="h-4 w-4" />
                              {t('Confirm cancel')}
                            </Button>
                          </>
                        ) : (
                          <Button variant="ghost" onClick={() => setShowCancelConfirm(true)}>
                            <CreditCard className="h-4 w-4" />
                            {t('Cancel')}
                          </Button>
                        )}
                      </div>
                    )}
                    {subscription.status === 'canceled' && (
                      <Button variant="primary" loading={reactivating} onClick={handleReactivate}>
                        <CheckCircle className="h-4 w-4" />
                        {t('Reactivate')}
                      </Button>
                    )}
                  </div>
                </Card>
              </div>
            )}

            {/* Compare Plans */}
            <div>
              <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-4">{t('Compare plans')}</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[var(--color-border)]">
                      <th className="text-left py-3 pr-4 text-xs font-medium text-[var(--color-text-muted)]">{t('Feature')}</th>
                      {allPlans.map((p) => (
                        <th key={p.id} className="py-3 px-4 text-left text-xs font-semibold text-[var(--color-text-primary)] capitalize">
                          <div>{t(p.name)}</div>
                          <div className="text-[var(--color-text-muted)] font-normal mt-0.5">
                            {p.price_egp === 0 ? t('Free') : `${p.price_egp} EGP/mo`}
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(planFeatures).map(([group, features]) => (
                      <Fragment key={group}>
                        {group === 'features' && <tr key="spacer"><td colSpan={allPlans.length + 1} className="h-2" /></tr>}
                        {features.map((f) => (
                          <tr key={f.label} className="border-b border-[var(--color-border)] last:border-0">
                            <td className="py-3 pr-4 text-sm text-[var(--color-text-secondary)]">{t(f.label)}</td>
                            {allPlans.map((p) => (
                              <td key={p.id} className={`py-3 px-4 ${current.plan.name === p.name ? 'font-medium text-[var(--color-text-primary)]' : 'text-[var(--color-text-muted)]'}`}>
                                {t(f.values[p.name] ?? '—')}
                              </td>
                            ))}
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
              <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-4">{t('Upgrade')}</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                {allPlans.filter((p) => p.name !== 'free').map((plan) => (
                  <Card key={plan.id}>
                    <h3 className="text-base font-bold text-[var(--color-text-primary)] capitalize mb-1">{plan.name}</h3>
                    <p className="text-2xl font-bold text-[var(--color-text-primary)] mb-4">
                      {plan.price_egp} <span className="text-sm font-normal text-[var(--color-text-muted)]">{t('EGP/month')}</span>
                    </p>
                    <ul className="space-y-2 mb-6 text-sm text-[var(--color-text-secondary)]">
                      <li className="flex items-center gap-2"><Check className="h-4 w-4 text-[var(--color-success)] shrink-0" />{plan.workspace_limit} {t('workspaces')}</li>
                      <li className="flex items-center gap-2"><Check className="h-4 w-4 text-[var(--color-success)] shrink-0" />                       {plan.posts_per_month < 0 ? t('Unlimited') : `${plan.posts_per_month.toLocaleString()} ${t('posts/month')}`}</li>
                      {plan.has_publishing && <li className="flex items-center gap-2"><Check className="h-4 w-4 text-[var(--color-success)] shrink-0" />{t('Scheduled publishing')}</li>}
                    </ul>
                    {current.plan.name === plan.name ? (
                      <div className="flex items-center gap-2 text-xs text-[var(--color-text-muted)]">
                        <CheckCircle className="h-4 w-4 text-[var(--color-success)]" />
                        {t('Current plan')}
                      </div>
                    ) : (
                      <Button
                        variant="secondary"
                        onClick={() => handleSubscribe(plan.name)}
                        loading={subscribing === plan.name}
                        className="w-full"
                      >
                        <CreditCard className="h-4 w-4" />
                        {t('Subscribe')}
                      </Button>
                    )}
                  </Card>
                ))}
              </div>
            </div>
          </>
        )}

        {activeTab === 'publishing' && (
          <>
            {/* Connected Accounts */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">{t('Connected Accounts')}</h2>
                {!canPublish && <UpgradeBadge />}
              </div>

              {canPublish ? (
                <>
                  {accounts.length === 0 ? (
                    <Card>
                      <div className="flex flex-col items-center py-6">
                        <Globe className="h-8 w-8 text-[var(--color-text-muted)] mb-3" />
                        <p className="text-sm font-medium text-[var(--color-text-primary)] mb-1">{t('No accounts connected')}</p>
                        <p className="text-xs text-[var(--color-text-muted)] mb-4">{t('Connect a social account to publish content.')}</p>
                        <div className="flex flex-wrap justify-center gap-2">
                          <Button variant="secondary" onClick={() => handleConnect('facebook')}>
                            <Globe className="h-4 w-4" />
                            {t('Connect Facebook')}
                          </Button>
                          <Button variant="secondary" onClick={() => handleConnect('instagram')}>
                            <Camera className="h-4 w-4" />
                            {t('Connect Instagram')}
                          </Button>
                          <Button variant="secondary" onClick={() => handleConnect('x')}>
                            <AtSign className="h-4 w-4" />
                            {t('Connect X')}
                          </Button>
                          <Button variant="secondary" onClick={() => handleConnect('tiktok')}>
                            <Music2 className="h-4 w-4" />
                            {t('Connect TikTok')}
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ) : (
                    <div className="space-y-3">
                      {accounts.map((account) => {
                        const expiry = getAccountExpiryLabel(account)
                        const Icon = platformIcon(account.platform)
                        return (
                          <Card key={account.id} padding={false}>
                            <div className="flex items-center justify-between p-4">
                              <div className="flex items-center gap-3">
                                <div className="rounded-full bg-[var(--color-primary)]/10 p-2">
                                  <Icon className="h-5 w-5 text-[var(--color-primary)]" />
                                </div>
                                <div>
                                  <p className="text-sm font-medium text-[var(--color-text-primary)]">{account.account_name}</p>
                                  <div className="flex items-center gap-2 mt-0.5">
                                    <span className={`inline-block h-1.5 w-1.5 rounded-full ${
                                      account.status === 'connected' ? 'bg-[var(--color-success)]' : account.status === 'expired' ? 'bg-[var(--color-warning)]' : 'bg-[var(--color-danger)]'
                                    }`} />
                                    <span className="text-xs text-[var(--color-text-muted)] capitalize">{t(account.status)}</span>
                                    {account.token_expires_at && (
                                      <span className="text-xs text-[var(--color-text-muted)]">
                                        {t('Expires')} {formatDate(account.token_expires_at)}
                                      </span>
                                    )}
                                  </div>
                                  {expiry && (
                                    <div className={`mt-1.5 inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] px-2 py-1 text-xs font-medium ${
                                      expiry.state === 'expired'
                                        ? 'bg-[var(--color-danger)]/10 text-[var(--color-danger)]'
                                        : 'bg-[var(--color-warning)]/10 text-[var(--color-warning)]'
                                    }`}>
                                      <AlertTriangle className="h-3.5 w-3.5" />
                                      {expiry.message}
                                    </div>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                {(expiry?.state === 'expired') && (
                                  <Button variant="ghost" onClick={() => handleConnect(account.platform)}>
                                    <RefreshCw className="h-4 w-4" />
                                    {t('Reconnect')}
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
                        )
                      })}
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="flex gap-2">
                          <Button variant="secondary" onClick={() => handleConnect('facebook')}>
                            <Globe className="h-4 w-4" />
                            {t('Facebook')}
                          </Button>
                          <Button variant="secondary" onClick={() => handleConnect('instagram')}>
                            <Camera className="h-4 w-4" />
                            {t('Instagram')}
                          </Button>
                          <Button variant="secondary" onClick={() => handleConnect('x')}>
                            <AtSign className="h-4 w-4" />
                            X
                          </Button>
                          <Button variant="secondary" onClick={() => handleConnect('tiktok')}>
                            <Music2 className="h-4 w-4" />
                            {t('TikTok')}
                          </Button>
                        </div>
                        <Link href="/settings/accounts">
                          <Button variant="ghost">
                            {t('Manage all accounts')}
                          </Button>
                        </Link>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <Card>
                  <div className="flex flex-col items-center py-6">
                    <Globe className="h-8 w-8 text-[var(--color-text-muted)] mb-3" />
                    <p className="text-sm font-medium text-[var(--color-text-primary)] mb-1">{t('Publishing requires a paid plan')}</p>
                    <p className="text-xs text-[var(--color-text-muted)] mb-4 text-center">{t('Upgrade to Pro to connect accounts and publish content.')}</p>
                    <Button variant="primary" onClick={() => window.location.href = '/settings'}>
                      {t('View plans')}
                    </Button>
                  </div>
                </Card>
              )}
            </div>

            {/* Publishing History */}
            <div>
              <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-4">{t('Publishing History')}</h2>
              {initialLogs.length === 0 ? (
                <Card>
                  <p className="text-sm text-[var(--color-text-muted)] text-center py-6">{t('No publishing history yet.')}</p>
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
          </>
        )}

        {activeTab === 'members' && (
          workspaceId && (role === 'admin' || role === 'manager') ? (
            <MembersSection workspaceId={workspaceId} currentRole={role} />
          ) : (
            <Card>
              <div className="flex flex-col items-center py-8">
                <Users className="h-8 w-8 text-[var(--color-text-muted)] mb-3" />
                <p className="text-sm font-medium text-[var(--color-text-primary)] mb-1">
                  {workspaceId ? t('Only admins and managers can manage members') : t('No workspace selected')}
                </p>
                <p className="text-xs text-[var(--color-text-muted)] text-center">
                  {workspaceId
                    ? t('Ask the workspace admin to manage members for you.')
                    : t('Open a workspace from the Workspaces page to manage its members.')}
                </p>
              </div>
            </Card>
          )
        )}

        {activeTab === 'referrals' && (
          <div>
            <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-4">{t('Referrals')}</h2>
            <Card>
              <div className="flex items-center gap-4">
                <div className="rounded-full bg-[var(--color-primary)]/10 p-3">
                  <Users className="h-5 w-5 text-[var(--color-primary)]" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-[var(--color-text-primary)]">{referralCount}</p>
                  <p className="text-xs text-[var(--color-text-muted)]">{t('people signed up through your shared calendar')}</p>
                </div>
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}

function UsageBar({ label, used, limit, unit }: { label: string; used: number; limit: number; unit?: string }) {
  const unlimited = limit < 0
  const pct = !unlimited && limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-[var(--color-text-secondary)]">{label}</span>
        <span className="text-xs text-[var(--color-text-muted)]">{used}{unit || ''}{unlimited ? ' used' : ` / ${limit}${unit || ''}`}</span>
      </div>
      <div className="h-2 rounded-full bg-[var(--color-surface-secondary)] overflow-hidden">
        <div className={`h-full rounded-full transition-all ${pct >= 90 ? 'bg-[var(--color-danger)]' : pct >= 70 ? 'bg-[var(--color-warning)]' : 'bg-[var(--color-primary)]'}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}
