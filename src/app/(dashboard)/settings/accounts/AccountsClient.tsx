'use client'

import { useState, useCallback } from 'react'
import Link from 'next/link'
import { Globe, Camera, AtSign, Music2, RefreshCw, Trash2, AlertTriangle, Plus, ArrowLeft } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { disconnectAccount } from '@/lib/actions/publishing'
import { getAccountExpiryLabel } from '@/lib/publishing/validation'
import type { ConnectedAccount } from '@/types'
import { useI18n } from '@/components/I18nProvider'


interface AccountsClientProps {
  workspaceId: string | null
  initialAccounts: Omit<ConnectedAccount, 'access_token' | 'refresh_token'>[]
  canPublish: boolean
}

const PLATFORM_CONFIG: Record<ConnectedAccount['platform'], { label: string; icon: typeof Globe }> = {
  instagram: { label: 'Instagram', icon: Camera },
  facebook: { label: 'Facebook', icon: Globe },
  x: { label: 'X', icon: AtSign },
  tiktok: { label: 'TikTok', icon: Music2 },
}

function PlatformBadge({ platform }: { platform: ConnectedAccount['platform'] }) {
  const config = PLATFORM_CONFIG[platform]
  const Icon = config.icon
  return (
    <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-full)] bg-[var(--color-primary)]/10 px-2.5 py-0.5 text-xs font-medium text-[var(--color-primary)]">
      <Icon className="h-3.5 w-3.5" />
      {config.label}
    </span>
  )
}

function platformConnectUrl(workspaceId: string, platform: ConnectedAccount['platform']): string {
  if (platform === 'x') return `/api/auth/x?workspace_id=${workspaceId}`
  if (platform === 'tiktok') return `/api/auth/tiktok?workspace_id=${workspaceId}`
  return `/api/auth/meta?workspace_id=${workspaceId}&platform=${platform}`
}

export function AccountsClient({ workspaceId, initialAccounts, canPublish }: AccountsClientProps) {
  const { t } = useI18n()
  const { toast } = useToast()
  const [accounts, setAccounts] = useState(initialAccounts)
  const [pending, setPending] = useState<string | null>(null)

  const handleConnect = useCallback((platform: ConnectedAccount['platform']) => {
    if (!workspaceId) return
    window.location.href = platformConnectUrl(workspaceId, platform)
  }, [workspaceId])

  const handleDisconnect = async (id: string) => {
    setPending(id)
    try {
      await disconnectAccount(id)
      setAccounts((prev) => prev.filter((a) => a.id !== id))
      toast('success', t('Account disconnected'))
    } catch {
      toast('error', t('Failed to disconnect account'))
    } finally {
      setPending(null)
    }
  }

  return (
    <div className="mx-auto max-w-3xl p-6">
      <Link
        href="/settings"
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        {t('Back to Settings')}
      </Link>

      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold text-[var(--color-text-primary)]">{t('Connected Accounts')}</h1>
          <p className="mt-1 text-sm text-[var(--color-text-muted)]">
            {t('Manage the social accounts PortfolioHub can publish to. Tokens are encrypted at rest.')}
          </p>
        </div>
      </div>

      {!workspaceId ? (
        <Card>
          <p className="py-8 text-center text-sm text-[var(--color-text-muted)]">
            {t('Open a workspace to connect accounts.')}
          </p>
        </Card>
      ) : !canPublish ? (
        <Card>
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <Globe className="h-10 w-10 text-[var(--color-text-muted)]" />
            <p className="text-sm font-medium text-[var(--color-text-primary)]">{t('Publishing requires a paid plan')}</p>
            <p className="max-w-sm text-xs text-[var(--color-text-muted)]">
              {t('Upgrade to Pro to connect accounts and publish content.')}
            </p>
            <Link href="/settings">
              <Button>{t('View plans')}</Button>
            </Link>
          </div>
        </Card>
      ) : accounts.length === 0 ? (
        <Card>
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <Plus className="h-10 w-10 text-[var(--color-text-muted)]" />
            <p className="text-sm font-medium text-[var(--color-text-primary)]">{t('No accounts connected')}</p>
            <p className="max-w-sm text-xs text-[var(--color-text-muted)]">
              {t('Connect a Facebook, Instagram, X, or TikTok account to schedule and publish content.')}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {(['facebook', 'instagram', 'x', 'tiktok'] as const).map((platform) => {
                const config = PLATFORM_CONFIG[platform]
                const Icon = config.icon
                return (
                  <Button key={platform} variant="secondary" onClick={() => handleConnect(platform)}>
                    <Icon className="h-4 w-4" />
                    {t('Connect')} {config.label}
                  </Button>
                )
              })}
            </div>
            <p className="max-w-sm text-[11px] text-[var(--color-text-muted)]">
              {t('TikTok publishing requires a creator or business account and TikTok app approval.')}
            </p>
          </div>
        </Card>
      ) : (
        <div className="space-y-3">
          {accounts.map((account) => {
            const expiry = getAccountExpiryLabel(account)
            const config = PLATFORM_CONFIG[account.platform]
            const Icon = config.icon
            return (
              <Card key={account.id}>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="rounded-full bg-[var(--color-primary)]/10 p-2">
                      <Icon className="h-5 w-5 text-[var(--color-primary)]" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-[var(--color-text-primary)]">{account.account_name}</p>
                        <PlatformBadge platform={account.platform} />
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-block h-1.5 w-1.5 rounded-full ${
                            account.status === 'connected'
                              ? 'bg-[var(--color-success)]'
                              : account.status === 'expired'
                                ? 'bg-[var(--color-warning)]'
                                : 'bg-[var(--color-danger)]'
                          }`}
                        />
                         <span className="text-xs capitalize text-[var(--color-text-muted)]">{t(account.status)}</span>
                        {account.token_expires_at && (
                          <span className="text-xs text-[var(--color-text-muted)]">
                            {t('Expires')} {new Date(account.token_expires_at).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                      {expiry && (
                        <div
                          className={`mt-2 inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] px-2 py-1 text-xs font-medium ${
                            expiry.state === 'expired'
                              ? 'bg-[var(--color-danger)]/10 text-[var(--color-danger)]'
                              : 'bg-[var(--color-warning)]/10 text-[var(--color-warning)]'
                          }`}
                        >
                          <AlertTriangle className="h-3.5 w-3.5" />
                          {expiry.message}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {expiry?.state === 'expired' ? (
                      <Button variant="secondary" onClick={() => handleConnect(account.platform)}>
                        <RefreshCw className="h-4 w-4" />
                        {t('Reconnect')}
                      </Button>
                    ) : (
                      <Button variant="ghost" onClick={() => handleConnect(account.platform)}>
                        <Plus className="h-4 w-4" />
                        {t('Reconnect')}
                      </Button>
                    )}
                    <Button variant="ghost" loading={pending === account.id} onClick={() => handleDisconnect(account.id)}>
                      <Trash2 className="h-4 w-4 text-[var(--color-danger)]" />
                      {t('Disconnect')}
                    </Button>
                  </div>
                </div>
              </Card>
            )
          })}

          <div className="pt-2">
            <p className="mb-2 text-xs font-medium text-[var(--color-text-muted)]">{t('Connect another account')}</p>
            <div className="flex flex-wrap gap-2">
              {(['facebook', 'instagram', 'x', 'tiktok'] as const).map((platform) => {
                const config = PLATFORM_CONFIG[platform]
                const Icon = config.icon
                return (
                  <Button key={platform} variant="secondary" onClick={() => handleConnect(platform)}>
                    <Icon className="h-4 w-4" />
                    {config.label}
                  </Button>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}