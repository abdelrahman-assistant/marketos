'use client'

import { useState } from 'react'
import { useToast } from '@/components/ui/Toast'
import { useI18n } from '@/components/I18nProvider'
import { getPlatformPublishing, setPlatformPublishing, type PlatformPublishingRow } from '@/lib/actions/social'

export function PublishingAdminClient({ initial }: { initial: PlatformPublishingRow[] }) {
  const { t } = useI18n()
  const { toast } = useToast()
  const [rows, setRows] = useState(initial)
  const [busy, setBusy] = useState<string | null>(null)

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
    </div>
  )
}
