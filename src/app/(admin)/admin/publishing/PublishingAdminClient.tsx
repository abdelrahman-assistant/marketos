'use client'

import { useEffect, useState } from 'react'
import { useToast } from '@/components/ui/Toast'
import { useI18n } from '@/components/I18nProvider'
import { getPlatformPublishing, setPlatformPublishing, type PlatformPublishingRow } from '@/lib/actions/social'
import { getPostizOverview, type PostizOverview } from '@/lib/actions/admin'

export function PublishingAdminClient({ initial }: { initial: PlatformPublishingRow[] }) {
  const { t } = useI18n()
  const { toast } = useToast()
  const [rows, setRows] = useState(initial)
  const [busy, setBusy] = useState<string | null>(null)
  const [postiz, setPostiz] = useState<PostizOverview | null>(null)

  useEffect(() => {
    getPostizOverview().then((r) => {
      if (r.ok) setPostiz(r.data)
    })
  }, [])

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
