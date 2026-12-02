'use client'

import { useCallback, useEffect, useState } from 'react'
import { Loader2, MessageCircle, Hash, Plus } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { useToast } from '@/components/ui/Toast'
import { useI18n } from '@/components/I18nProvider'
import { getSocialState, disconnectSocialAccount, type SocialState } from '@/lib/actions/social'

function MastodonIcon({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="#6364ff" aria-hidden="true">
      <path d="M21.3 13.6c-.3 1.6-2.8 3.3-5.7 3.7-1.5.2-3 .3-4.6.2-2.6-.1-4.6-.6-4.6-.6 0 .3 0 .5.1.7.3 2 2 2.1 3.700 2.200 1.700.1 3.200-.4 3.200-.4l.1 1.500s-1.200.6-3.300.7c-1.200.1-2.600 0-4.300-.5-3.600-1-4.200-5-4.300-9 0-1.200 0-2.300 0-3.200 0-4 2.600-5.200 2.600-5.200C6.600 2 8.800 1.700 11.100 1.700h.1c2.300 0 4.500.3 5.800.9 0 0 2.600 1.200 2.600 5.200 0 0 .1 3-.3 5.800zM17.500 8.400v4.900h-2V8.600c0-1-.4-1.500-1.200-1.500-.9 0-1.300.6-1.300 1.800v2.600h-2V8.900c0-1.200-.4-1.800-1.300-1.800-.8 0-1.200.5-1.200 1.500v4.700h-2V8.400c0-1 .3-1.800.8-2.400.5-.6 1.200-.9 2.100-.9 1 0 1.800.4 2.300 1.200l.5.8.5-.8c.5-.8 1.300-1.200 2.300-1.200.9 0 1.600.3 2.100.9.5.6.8 1.400.8 2.400z" />
    </svg>
  )
}

function BlueskyIcon({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 600 530" className={className} fill="#1185fe" aria-hidden="true">
      <path d="M135.7 44.3C202.2 94.2 273.6 195.4 300 249.7c26.4-54.3 97.8-155.5 164.3-205.4C512.3 8.3 590-19.5 590 69.2c0 17.7-10.2 148.8-16.1 170.1-20.7 74-96.1 92.9-163.2 81.5 117.3 20 147.1 86.1 82.7 152.2-122.4 125.6-175.9-31.5-189.6-71.8-2.5-7.4-3.7-10.8-3.7-7.9 0-2.9-1.2.5-3.7 7.9-13.7 40.3-67.2 197.4-189.6 71.8-64.4-66.1-34.6-132.2 82.7-152.2-67.1 11.4-142.5-7.5-163.2-81.5C20.2 218 10 86.9 10 69.2 10-19.5 87.700 8.3 135.7 44.3z" />
    </svg>
  )
}

const DESC: Record<string, string> = {
  bluesky: 'Publish posts to your Bluesky profile',
  mastodon: 'Publish posts to your Mastodon account',
  discord: 'Send posts to a Discord channel',
  slack: 'Send posts to a Slack channel',
  facebook: 'Publish posts to your Facebook page',
  instagram: 'Publish posts to your Instagram account',
}

function NetIcon({ id }: { id: string }) {
  if (id === 'bluesky') return <BlueskyIcon />
  if (id === 'mastodon') return <MastodonIcon />
  if (id === 'discord') return <MessageCircle className="h-6 w-6 text-[#5865F2]" />
  if (id === 'slack') return <Hash className="h-6 w-6 text-[#E01E5A]" />
  if (id === 'facebook') return <svg viewBox="0 0 24 24" className="h-6 w-6" fill="#1877F2" aria-hidden="true"><path d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.69.24 2.69.24v2.97h-1.52c-1.49 0-1.96.93-1.96 1.88v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07z" /></svg>
  return <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="#E4405F" strokeWidth="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="#E4405F" stroke="none" /></svg>
}

export function ConnectAccounts({ workspaceId }: { workspaceId: string }) {
  const { t } = useI18n()
  const { toast } = useToast()
  const [state, setState] = useState<SocialState | null>(null)
  const [flash, setFlash] = useState<'error' | 'connected' | null>(null)
  const [busyNet, setBusyNet] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [pendingDisconnect, setPendingDisconnect] = useState<{ netId: string; netName: string; accountIds: string[] } | null>(null)
  const [paywallNet, setPaywallNet] = useState<string | null>(null)
  const [paywallPrice, setPaywallPrice] = useState<number | null>(null)
  const [payBusy, setPayBusy] = useState(false)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (q.get('error')) setFlash('error')
    else if (q.get('connected')) setFlash('connected')
    const pw = q.get('paywall')
    if (pw) setPaywallNet(pw)
  }, [])

  useEffect(() => {
    if (!paywallNet) return
    let alive = true
    fetch(`/api/channel-billing?workspaceId=${encodeURIComponent(workspaceId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!alive || !d) return
        const p = d?.prices?.networks?.[paywallNet] ?? d?.prices?.default
        if (typeof p === 'number' && p > 0) setPaywallPrice(p)
      })
      .catch(() => {})
    return () => { alive = false }
  }, [paywallNet, workspaceId])

  const payAndConnect = async () => {
    if (!paywallNet || payBusy) return
    setPayBusy(true)
    try {
      const res = await fetch('/api/channel-billing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workspaceId, network: paywallNet }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data.checkoutUrl) { window.location.assign(data.checkoutUrl); return }
      toast('error', data.error || t('Could not start the payment. Please try again.'))
    } catch {
      toast('error', t('Could not start the payment. Please try again.'))
    }
    setPayBusy(false)
  }

  const load = useCallback(async () => {
    const r = await getSocialState(workspaceId)
    if (r.ok) setState(r.data)
    else toast('error', r.error)
  }, [workspaceId, toast])
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load() }, [load])

  if (!state) return <Card className="p-6"><Loader2 className="h-5 w-5 animate-spin" /></Card>

  const connectedNets = state.networks.filter((n) => state.accounts.some((a) => a.network === n.id))
  const unconnectedNets = state.networks.filter((n) => !state.accounts.some((a) => a.network === n.id))

  const connect = (netId: string) => {
    window.location.assign(`/api/social/${netId}/start?workspaceId=${encodeURIComponent(workspaceId)}`)
  }

  const toggle = (netId: string, netName: string, on: boolean, accountIds: string[]) => {
    if (!on) { connect(netId); return }
    setPendingDisconnect({ netId, netName, accountIds })
  }

  const confirmDisconnect = async () => {
    if (!pendingDisconnect) return
    const { netId, accountIds } = pendingDisconnect
    setBusyNet(netId)
    for (const id of accountIds) {
      const r = await disconnectSocialAccount(workspaceId, id)
      if (!r.ok) { toast('error', r.error || 'Failed'); break }
    }
    await load()
    setBusyNet('')
    setPendingDisconnect(null)
  }

  return (
    <div className="space-y-6">
      {flash === 'error' && (
        <div role="alert" className="rounded-[14px] border border-[var(--color-danger)]/40 bg-[var(--color-danger)]/10 p-4 text-sm text-[var(--color-danger)]">{t('Could not connect the account. Please try again.')}</div>
      )}
      {flash === 'connected' && (
        <div role="status" className="rounded-[14px] border border-[var(--color-success)]/40 bg-[var(--color-success)]/10 p-4 text-sm text-[var(--color-success)]">{t('Account connected')}</div>
      )}
      {paywallNet && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-label={t('Channel pass')}>
          <Card className="w-full max-w-md p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--color-surface-secondary)]"><NetIcon id={paywallNet} /></div>
              <div>
                <h3 className="text-base font-semibold text-[var(--color-text-primary)]">{t('Channel pass')}</h3>
                <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">{t('Every channel publishes with its own monthly pass. Plans only set limits.')}</p>
              </div>
            </div>
            <p className="mt-4 text-sm text-[var(--color-text-primary)]">{t('To connect this channel, get its monthly pass first.')}</p>
            {paywallPrice !== null && (
              <p className="mt-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/40 px-4 py-3 text-center text-lg font-bold text-[var(--color-text-primary)] tabular-nums">
                {paywallPrice} {t('EGP / month')}
              </p>
            )}
            <div className="mt-5 flex items-center justify-end gap-2">
              <button type="button" onClick={() => setPaywallNet(null)} className="rounded-full px-4 py-2 text-sm font-medium text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text-primary)] cursor-pointer">
                {t('Not now')}
              </button>
              <button
                type="button"
                onClick={() => void payAndConnect()}
                disabled={payBusy || paywallPrice === null}
                className="flex items-center gap-2 rounded-full bg-[var(--color-primary)] px-5 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
              >
                {payBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                {t('Pay and connect')}
              </button>
            </div>
          </Card>
        </div>
      )}
      <Card className="p-0">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--color-border)] p-6">
          <div>
            <h3 className="text-base font-semibold text-[var(--color-text-primary)]">{t('Connected Apps')}</h3>
            <p className="mt-1 text-xs text-[var(--color-text-muted)]">{t('These accounts belong to this workspace only. Every other workspace connects its own.')}</p>
            {!state.canManage && (
              <p className="mt-2 text-xs text-[var(--color-warning)]">{t('Only the workspace owner or a manager can connect or change accounts.')}</p>
            )}
          </div>
          {state.canManage && (
            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              aria-expanded={showAdd}
              className="flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/50 px-3.5 text-xs font-semibold text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface-secondary)] cursor-pointer"
            >
              <Plus className={`h-4 w-4 transition-transform ${showAdd ? 'rotate-45' : ''}`} />
              {t('Add app')}
            </button>
          )}
        </div>

        {showAdd && (
          <ul className="divide-y divide-[var(--color-border)] border-b border-[var(--color-border)] bg-[var(--color-surface-secondary)]/20" data-qa="add-app-panel">
            {unconnectedNets.length === 0 && (
              <li className="px-6 py-4 text-xs text-[var(--color-text-muted)]">{t('All available apps are connected.')}</li>
            )}
            {unconnectedNets.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  disabled={!n.available || busyNet === n.id}
                  onClick={() => connect(n.id)}
                  aria-label={`${t('Connect')} ${n.name}`}
                  className="flex w-full items-center gap-4 px-6 py-4 text-start transition-colors hover:bg-[var(--color-surface-secondary)]/40 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--color-surface-secondary)]"><NetIcon id={n.id} /></div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[15px] font-semibold text-[var(--color-text-primary)]">{n.name}</p>
                      {!n.available && <span className="rounded-md border border-[var(--color-border)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--color-text-muted)]">{t('Coming soon')}</span>}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-[var(--color-text-muted)]" dir="auto">{t(DESC[n.id] || '')}</p>
                  </div>
                  {busyNet === n.id
                    ? <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[var(--color-primary)]" />
                    : n.available && <Plus className="h-4 w-4 shrink-0 text-[var(--color-text-muted)]" />}
                </button>
              </li>
            ))}
          </ul>
        )}

        {connectedNets.length === 0 ? (
          <div className="p-6 text-sm text-[var(--color-text-muted)]" data-qa="no-accounts">{t('No accounts connected yet.')}</div>
        ) : (
          <ul className="divide-y divide-[var(--color-border)]">
            {connectedNets.map((n) => {
              const mine = state.accounts.filter((a) => a.network === n.id)
              const on = mine.length > 0
              const canToggle = n.available && state.canManage && busyNet !== n.id
              return (
                <li key={n.id} className="flex items-center gap-4 px-6 py-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--color-surface-secondary)]"><NetIcon id={n.id} /></div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[15px] font-semibold text-[var(--color-text-primary)]">{n.name}</p>
                      {on && <span className="rounded-md border border-[var(--color-success)]/50 px-1.5 py-0.5 text-[11px] font-medium text-[var(--color-success)]">{t('Connected')}</span>}
                      {mine.some((a) => a.status !== 'active') && <span className="rounded-md border border-[var(--color-warning)]/50 px-1.5 py-0.5 text-[11px] font-medium text-[var(--color-warning)]">{t('Reconnect needed')}</span>}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-[var(--color-text-muted)]" dir="auto">{mine.map((a) => `@${a.handle}`).join(', ')}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={on}
                    aria-label={`${on ? t('Disconnect') : t('Connect')} ${n.name}`}
                    disabled={!canToggle}
                    onClick={() => void toggle(n.id, n.name, on, mine.map((a) => a.id))}
                    className={`relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${on ? 'bg-[var(--color-success)]' : 'bg-[var(--color-border)]'}`}
                  >
                    <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? 'start-[22px]' : 'start-0.5'}`} />
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </Card>
      <ConfirmDialog
        open={pendingDisconnect !== null}
        onClose={() => setPendingDisconnect(null)}
        onConfirm={() => void confirmDisconnect()}
        title={pendingDisconnect ? `${t('Disconnect')} ${pendingDisconnect.netName}?` : ''}
        message={t('Posts will no longer be published to this account. You can reconnect it anytime.')}
        confirmLabel={t('Disconnect')}
        variant="danger"
        loading={pendingDisconnect !== null && busyNet === pendingDisconnect.netId}
      />
    </div>
  )
}
