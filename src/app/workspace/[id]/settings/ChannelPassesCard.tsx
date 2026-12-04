'use client'

import { useEffect, useState } from 'react'
import { Globe, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useToast } from '@/components/ui/Toast'
import { useI18n } from '@/components/I18nProvider'
import { PlatformTile, PLATFORM_BRANDS } from '@/components/platform-icons'
import { formatDateUTC } from '@/lib/format-date'
import type { WorkspaceRole } from '@/types/roles'
import { useWorkspaceCaps } from '@/components/workspace/WorkspaceCaps'

interface ChannelBillingRow {
  accountId: string
  network: string
  handle: string
  status: string
  paidUntil: string | null
  paid: boolean
  priceEgp: number
}

interface ChannelBillingStatus {
  enabled: boolean
  pricesKnown: boolean
  channels: ChannelBillingRow[]
}

/**
 * Per-channel billing card: one monthly pass per connected channel, renewed
 * manually through a single itemized checkout. Renders nothing unless the
 * owner has switched per-channel billing on in Admin > Settings.
 */
export function ChannelPassesCard({ workspaceId }: { workspaceId: string; role?: WorkspaceRole | null }) {
  const { can } = useWorkspaceCaps()
  const { t, lang } = useI18n()
  const { toast } = useToast()
  const [data, setData] = useState<ChannelBillingStatus | null>(null)
  const [renewing, setRenewing] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetch(`/api/channel-billing?workspaceId=${encodeURIComponent(workspaceId)}`)
      .then(async (res) => {
        if (!res.ok || cancelled) return
        const json = (await res.json()) as ChannelBillingStatus
        if (!cancelled) setData(json)
      })
      .catch(() => {
        // Leave the card hidden if the status cannot be loaded.
      })
    return () => {
      cancelled = true
    }
  }, [workspaceId])

  if (!data || !data.enabled) return null

  const canManage = can('channels')
  const billable = data.channels.filter((c) => c.status === 'active' && c.priceEgp > 0)
  const total = billable.reduce((sum, c) => sum + c.priceEgp, 0)

  const handleRenew = async () => {
    setRenewing(true)
    try {
      const res = await fetch('/api/channel-billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workspaceId }),
      })
      const json = (await res.json()) as { checkoutUrl?: string; error?: string }
      if (!res.ok || !json.checkoutUrl) {
        toast('error', json.error || t('Could not start the payment. Try again.'))
        return
      }
      window.location.href = json.checkoutUrl
    } catch {
      toast('error', t('Could not start the payment. Try again.'))
    } finally {
      setRenewing(false)
    }
  }

  return (
    <Card className="p-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">{t('Channel passes')}</h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--color-text-muted)]">
            {t('Publishing on each connected channel is unlocked by a monthly channel pass. Renewing covers every channel below for 30 days.')}
          </p>
        </div>
        {canManage && billable.length > 0 && (
          <Button
            variant="primary"
            size="sm"
            loading={renewing}
            disabled={!data.pricesKnown}
            onClick={handleRenew}
            className="shrink-0"
          >
            <RefreshCw className="h-4 w-4" />
            {t('Renew all channels · {total} EGP', { total })}
          </Button>
        )}
      </div>

      {!data.pricesKnown && (
        <p className="mt-3 rounded-[var(--radius-md)] bg-[var(--color-warning)]/10 px-3 py-2 text-xs text-[var(--color-warning)]">
          {t('Channel prices are not configured yet. The platform owner sets them in Admin > Settings.')}
        </p>
      )}

      {data.channels.length === 0 ? (
        <p className="mt-4 text-sm text-[var(--color-text-muted)]">{t('No channels connected yet.')}</p>
      ) : (
        <ul className="mt-4 divide-y divide-[var(--color-border)] border-t border-[var(--color-border)]">
          {data.channels.map((c) => {
            const brand = PLATFORM_BRANDS[c.network as keyof typeof PLATFORM_BRANDS]
            return (
              <li key={c.accountId} className="flex items-center gap-3 py-3">
                {brand ? (
                  <PlatformTile platform={c.network} className="h-8 w-8 rounded-lg" />
                ) : (
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-surface-secondary)]">
                    <Globe className="h-4 w-4 text-[var(--color-text-muted)]" />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-[var(--color-text-primary)]">
                    {brand?.label ?? c.network}
                    <span className="ms-2 text-xs font-normal text-[var(--color-text-muted)]">{c.handle}</span>
                  </p>
                  <p className={`mt-0.5 text-xs ${c.paid ? 'text-emerald-500' : 'text-[var(--color-danger)]'}`}>
                    {c.paid && c.paidUntil
                      ? t('Pass active until {date}', { date: formatDateUTC(new Date(c.paidUntil), lang) })
                      : t('No active pass · publishing is paused')}
                  </p>
                </div>
                {c.priceEgp > 0 && (
                  <span className="shrink-0 text-xs font-medium text-[var(--color-text-secondary)]">
                    {t('{price} EGP / month', { price: c.priceEgp })}
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}
