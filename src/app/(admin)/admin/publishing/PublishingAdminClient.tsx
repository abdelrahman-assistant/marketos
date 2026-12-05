'use client'

import { useEffect, useState } from 'react'
import { useToast } from '@/components/ui/Toast'
import { useI18n } from '@/components/I18nProvider'
import { getPlatformPublishing, setPlatformPublishing, type PlatformPublishingRow } from '@/lib/actions/social'
import { getUploadPostOverview, setUploadPostKey, enableUploadPostWebhooks, getChannelBilling, setChannelBillingEnabled, getAdminPublishingStats,  type UploadPostOverview, type ChannelBillingOverview } from '@/lib/actions/admin'
import { fmtDate } from '@/lib/format-localized'

export function PublishingAdminClient({ initial }: { initial: PlatformPublishingRow[] }) {
  const { t } = useI18n()
  const { toast } = useToast()
  const [rows, setRows] = useState(initial)
  const [busy, setBusy] = useState<string | null>(null)
  const [up, setUp] = useState<UploadPostOverview | null>(null)
  const [upKey, setUpKey] = useState('')
  const [upBusy, setUpBusy] = useState(false)
  const [hooksBusy, setHooksBusy] = useState(false)
  const [billing, setBilling] = useState<ChannelBillingOverview | null>(null)
  const [billingBusy, setBillingBusy] = useState(false)
  const [stats, setStats] = useState<{ published: number; scheduled: number; failed: number; recent: { id: string; workspace: string; provider: string; text: string; status: string; error: string | null; createdAt: string }[] } | null>(null)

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
    getUploadPostOverview().then((r) => {
      if (r.ok) setUp(r.data)
    })
    getChannelBilling().then((r) => {
      if (r.ok) setBilling(r.data)
    })
    getAdminPublishingStats().then((r) => {
      if (r.ok) setStats({ published: r.data.published, scheduled: r.data.scheduled, failed: r.data.failed, recent: r.data.recent })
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
      {/* Publishing numbers and the last jobs */}
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3" data-qa="publishing-stats">
        {[
          { key: 'published', label: t('Published'), value: stats?.published ?? 0, tone: 'text-emerald-500' },
          { key: 'scheduled', label: t('Scheduled'), value: stats?.scheduled ?? 0, tone: 'text-blue-500' },
          { key: 'failed', label: t('Failed'), value: stats?.failed ?? 0, tone: 'text-red-500' },
        ].map((card) => (
          <div key={card.key} className="rounded-[var(--radius-lg)] border border-[var(--color-border)] p-4">
            <p className="text-xs text-[var(--color-text-muted)]">{card.label}</p>
            <p className={`mt-2 text-2xl font-bold tabular-nums ${card.tone}`}>{card.value}</p>
          </div>
        ))}
      </div>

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


      {/* Recent publishing jobs */}
      <div className="mt-6 overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)]" data-qa="publishing-logs">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--color-border)] p-3">
          <h2 className="text-sm font-bold text-[var(--color-text-primary)]">{t('Recent publishing jobs')}</h2>
          <span className="text-xs text-[var(--color-text-muted)]">{t('Last 20')}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--color-surface)] text-xs text-[var(--color-text-muted)]">
              <tr>
                <th className="p-3 text-start">{t('Workspace')}</th>
                <th className="p-3 text-start">{t('Platform')}</th>
                <th className="p-3 text-start">{t('Post')}</th>
                <th className="p-3 text-start">{t('Status')}</th>
                <th className="p-3 text-start">{t('Error')}</th>
                <th className="p-3 text-start">{t('Created at')}</th>
              </tr>
            </thead>
            <tbody>
              {!stats || stats.recent.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-xs text-[var(--color-text-muted)]">{t('No publishing jobs yet')}</td>
                </tr>
              ) : (
                stats.recent.map((job) => (
                  <tr key={job.id} className="border-t border-[var(--color-border)]">
                    <td className="p-3 font-medium text-[var(--color-text-primary)]">{job.workspace}</td>
                    <td className="p-3 capitalize text-[var(--color-text-secondary)]">{job.provider}</td>
                    <td className="max-w-[240px] truncate p-3 text-[var(--color-text-secondary)]">{job.text || '-'}</td>
                    <td className="p-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        job.status === 'published' ? 'bg-emerald-500/10 text-emerald-500'
                          : job.status === 'failed' ? 'bg-red-500/10 text-red-500'
                          : 'bg-blue-500/10 text-blue-500'
                      }`}>{job.status}</span>
                    </td>
                    <td className="max-w-[220px] truncate p-3 text-xs text-red-400">{job.error || '-'}</td>
                    <td className="whitespace-nowrap p-3 text-xs tabular-nums text-[var(--color-text-muted)]">{fmtDate(job.createdAt, { day: 'numeric', month: 'short', time: true })}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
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

    </div>
  )
}
