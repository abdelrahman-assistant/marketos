'use client'

import { useEffect, useState } from 'react'
import { useToast } from '@/components/ui/Toast'
import { useI18n } from '@/components/I18nProvider'
import { getPlatformPublishing, setPlatformPublishing, type PlatformPublishingRow } from '@/lib/actions/social'
import { getPostizOverview, getUploadPostOverview, setUploadPostKey, enableUploadPostWebhooks, getChannelBilling, setChannelBillingEnabled, type PostizOverview, type UploadPostOverview, type ChannelBillingOverview } from '@/lib/actions/admin'

export function PublishingAdminClient({ initial }: { initial: PlatformPublishingRow[] }) {
  const { t } = useI18n()
  const { toast } = useToast()
  const [rows, setRows] = useState(initial)
  const [busy, setBusy] = useState<string | null>(null)
  const [postiz, setPostiz] = useState<PostizOverview | null>(null)
  const [up, setUp] = useState<UploadPostOverview | null>(null)
  const [upKey, setUpKey] = useState('')
  const [upBusy, setUpBusy] = useState(false)
  const [hooksBusy, setHooksBusy] = useState(false)
  const [billing, setBilling] = useState<ChannelBillingOverview | null>(null)
  const [billingBusy, setBillingBusy] = useState(false)

  const enableWebhooks = async () => {
    setHooksBusy(true)
    const r = await enableUploadPostWebhooks()
    setHooksBusy(false)
    if (!r.ok || !r.data.ok) {
      toast('error', (!r.ok ? r.error : r.data.error) || t('Error'))
      return
    }
    toast('success', t('Saved'))
  }

  useEffect(() => {
    getPostizOverview().then((r) => {
      if (r.ok) setPostiz(r.data)
    })
    getUploadPostOverview().then((r) => {
      if (r.ok) setUp(r.data)
    })
    getChannelBilling().then((r) => {
      if (r.ok) setBilling(r.data)
    })
  }, [])

  const toggleBilling = async (next: boolean) => {
    setBillingBusy(true)
    const r = await setChannelBillingEnabled(next)
    setBillingBusy(false)
    if (!r.ok) {
      toast('error', r.error)
      return
    }
    setBilling((b) => ({ enabled: r.data.enabled, prices: b?.prices ?? { default: 0, networks: {} } }))
    toast('success', t('Saved'))
  }

  const saveUploadPostKey = async (value: string) => {
    setUpBusy(true)
    const r = await setUploadPostKey(value)
    setUpBusy(false)
    if (!r.ok) {
      toast('error', r.error)
      return
    }
    if (r.data.error && !r.data.verified) {
      toast('error', r.data.error)
      return
    }
    setUpKey('')
    setUp({ configured: r.data.configured, profiles: r.data.profiles, status: r.data.configured ? 'ok' : 'unconfigured' })
    toast('success', t('Saved'))
  }

  const save = async (network: string, provider: string, enabled: boolean) => {
    setBusy(network)
    const r = await setPlatformPublishing(network, { provider, enabled })
    if (!r.ok) {
      toast('error', r.error)
      setBusy(null)
      return
    }
    const rows = await getPlatformPublishing()
    if (rows.ok) setRows(rows.data)
    toast('success', t('Saved'))
    setBusy(null)
  }

  return (
    <div className="p-6 max-w-3xl">
      <h1 className="text-xl font-bold text-[var(--color-text-primary)]">{t('Publishing providers')}</h1>
      <p className="mt-1 mb-6 text-sm text-[var(--color-text-muted)]">
        {t('Choose which provider serves each network. Users only see a Connect button and never see the provider.')}
      </p>
      <div className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)]">
        <table className="w-full text-sm" data-qa="platform-providers">
          <thead className="bg-[var(--color-surface)] text-start text-xs text-[var(--color-text-muted)]">
            <tr>
              <th className="p-3 text-start">{t('Network')}</th>
              <th className="p-3 text-start">{t('Provider')}</th>
              <th className="p-3 text-start">{t('Status')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const cur = r.providers.find((p) => p.id === r.provider)
              return (
                <tr key={r.network} className="border-t border-[var(--color-border)]">
                  <td className="p-3 font-semibold capitalize text-[var(--color-text-primary)]">{r.network}</td>
                  <td className="p-3">
                    <select
                      value={r.provider}
                      disabled={busy === r.network}
                      onChange={(e) => save(r.network, e.target.value, false)}
                      className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1"
                    >
                      {r.providers.map((p) => (
                        <option key={p.id} value={p.id}>{p.name}{p.implemented ? '' : ` (${t('Coming soon')})`}</option>
                      ))}
                    </select>
                  </td>
                  <td className="p-3">
                    <button
                      type="button"
                      disabled={busy === r.network || !cur?.implemented}
                      onClick={() => save(r.network, r.provider, !r.enabled)}
                      className="cursor-pointer rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-1 text-xs font-semibold disabled:opacity-50"
                    >
                      {r.enabled ? t('Enabled') : cur?.implemented ? t('Disabled') : t('Coming soon')}
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>


      {/* Channel passes: the switch that turns the per-channel payment requirement on and off */}
      <div className="mt-6 rounded-[var(--radius-lg)] border border-[var(--color-border)] p-4" data-qa="channel-billing-card">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-[var(--color-text-primary)]">{t('Channel passes')}</h2>
          {billing && (
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                billing.enabled ? 'bg-emerald-500/10 text-emerald-500' : 'bg-amber-500/10 text-amber-500'
              }`}
            >
              {billing.enabled ? t('Payments required') : t('Free for now')}
            </span>
          )}
        </div>
        <p className="mt-1 text-xs text-[var(--color-text-muted)]">
          {t('When this is off, connecting a channel and publishing are free for every workspace. Turn it on to require a paid pass per channel.')}
        </p>
        <button
          type="button"
          disabled={billingBusy || !billing}
          onClick={() => toggleBilling(!billing?.enabled)}
          className="mt-3 cursor-pointer rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-2 text-xs font-semibold disabled:opacity-50"
          data-qa="channel-billing-toggle"
        >
          {billingBusy ? t('Saving') : billing?.enabled ? t('Turn off payments') : t('Turn on payments')}
        </button>
      </div>

      {/* Upload-Post platform key: one key for every workspace profile */}
      <div className="mt-6 rounded-[var(--radius-lg)] border border-[var(--color-border)] p-4" data-qa="uploadpost-card">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-[var(--color-text-primary)]">{t('Upload-Post API key')}</h2>
          {up && (
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                up.status === 'ok'
                  ? 'bg-emerald-500/10 text-emerald-500'
                  : up.status === 'error'
                    ? 'bg-amber-500/10 text-amber-500'
                    : 'bg-zinc-500/10 text-zinc-500'
              }`}
            >
              {up.status === 'ok' ? t('Connected') : up.status === 'error' ? (up.error || t('Error')) : t('Not configured')}
            </span>
          )}
        </div>
        <p className="mt-1 text-xs text-[var(--color-text-muted)]">
          {t('One key covers every workspace profile. It is stored encrypted and never shown again.')}
        </p>
        {up?.profiles != null && (
          <p className="mt-2 text-xs text-[var(--color-text-secondary)]">
            {t('Profiles')}: <span className="tabular-nums font-semibold">{up.profiles}</span>
          </p>
        )}
        {up?.usage && (
          <p className="mt-1 text-xs text-[var(--color-text-secondary)]" data-qa="up-usage">
            {t('Plan')}: <span className="font-semibold">{up.usage.plan ?? '-'}</span>
            {' · '}
            {up.usage.unlimited ? t('Uploads: unlimited') : up.usage.limit != null ? <>{t('Uploads this month')}: <span className="tabular-nums font-semibold" dir="ltr">{up.usage.used ?? 0} / {up.usage.limit}</span>{up.usage.resetsAt ? ` · ${t('Resets')} ${new Date(up.usage.resetsAt).toLocaleDateString()}` : ''}</> : null}
          </p>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <input
            type="password"
            value={upKey}
            onChange={(e) => setUpKey(e.target.value)}
            placeholder={up?.configured ? t('Paste a new key to replace the saved one') : t('Paste the Upload-Post API key')}
            className="min-w-[260px] flex-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm"
            dir="ltr"
            autoComplete="off"
            data-qa="uploadpost-key-input"
          />
          <button
            type="button"
            disabled={upBusy || !upKey.trim()}
            onClick={() => saveUploadPostKey(upKey)}
            className="cursor-pointer rounded-[var(--radius-md)] bg-[var(--color-primary)] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
            data-qa="uploadpost-key-save"
          >
            {upBusy ? t('Saving') : t('Save key')}
          </button>
          {up?.configured && (
            <>
              <button
                type="button"
                disabled={upBusy || hooksBusy}
                onClick={enableWebhooks}
                className="cursor-pointer rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-2 text-xs font-semibold disabled:opacity-50"
                data-qa="uploadpost-webhooks"
              >
                {hooksBusy ? t('Saving') : t('Enable result webhooks')}
              </button>
              <button
                type="button"
                disabled={upBusy}
                onClick={() => saveUploadPostKey('')}
                className="cursor-pointer rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-2 text-xs font-semibold disabled:opacity-50"
              >
                {t('Clear key')}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Postiz platform status */}
      <div className="mt-6 rounded-[var(--radius-lg)] border border-[var(--color-border)] p-4" data-qa="postiz-card">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-[var(--color-text-primary)]">{t('Postiz connection')}</h2>
          {postiz && (
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                postiz.status === 'ok'
                  ? 'bg-emerald-500/10 text-emerald-500'
                  : postiz.status === 'error'
                    ? 'bg-amber-500/10 text-amber-500'
                    : 'bg-zinc-500/10 text-zinc-500'
              }`}
            >
              {postiz.status === 'ok' ? t('Connected') : postiz.status === 'error' ? (postiz.error || t('Error')) : t('Not configured')}
            </span>
          )}
        </div>
        <dl className="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-[var(--color-text-muted)]">{t('Base URL')}</dt>
            <dd className="mt-0.5 font-mono text-xs text-[var(--color-text-primary)]" dir="ltr">
              {postiz?.baseUrls?.length ? postiz.baseUrls.join(', ') : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--color-text-muted)]">{t('API key')}</dt>
            <dd className="mt-0.5 text-[var(--color-text-primary)]">
              {postiz ? (postiz.withKey > 0 ? t('Set') : t('Missing')) : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--color-text-muted)]">{t('Channels')}</dt>
            <dd className="mt-0.5 tabular-nums text-[var(--color-text-primary)]">
              {postiz?.channels != null ? `${postiz.channels} / ${postiz.cap}` : `— / ${postiz?.cap ?? 100}`}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--color-text-muted)]">{t('Connections using Postiz')}</dt>
            <dd className="mt-0.5 tabular-nums text-[var(--color-text-primary)]">{postiz?.connections ?? 0}</dd>
          </div>
        </dl>
        {postiz?.channels != null && (
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--color-surface)]">
            <div
              className={`h-full rounded-full ${postiz.channels >= postiz.cap ? 'bg-red-500' : postiz.channels >= postiz.cap * 0.8 ? 'bg-amber-500' : 'bg-emerald-500'}`}
              style={{ width: `${Math.min(100, Math.round((postiz.channels / postiz.cap) * 100))}%` }}
            />
          </div>
        )}
      </div>
    </div>
  )
}
