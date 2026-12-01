'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Building2, Copy, KeyRound, Plug, Trash2 } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { useI18n } from '@/components/I18nProvider'
import { createPersonalToken, getConnectedApps, revokeConnectedApp, type ConnectedApps } from '@/lib/actions/mcp'
import { buildMcpSetupPrompt } from '@/lib/mcp-setup-prompt'
import { getWorkspaces } from '@/lib/actions/workspace'

type WorkspaceRow = { id: string; name: string }

function fmt(iso: string | null, locale: string) {
  if (!iso) return '-'
  try {
    return new Date(iso).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' })
  } catch {
    return iso
  }
}

function rowKey(app: { kind: string; clientId: string | null; clientName: string; createdAt: string; origin: string | null }) {
  return `${app.kind}|${app.clientName}|${app.origin ?? app.clientId ?? ''}|${app.createdAt}`
}

export default function ConnectedAppsPanel() {
  const { t, lang } = useI18n()
  const locale = lang === 'ar' ? 'ar-EG' : 'en-US'
  const [data, setData] = useState<ConnectedApps | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const [promptCopied, setPromptCopied] = useState(false)
  const [workspaces, setWorkspaces] = useState<WorkspaceRow[]>([])
  // Which row is asking for confirmation before anything is revoked.
  const [confirming, setConfirming] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setData(await getConnectedApps())
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load connected apps')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load the account's app data and workspace list once on mount
    void load()
    getWorkspaces()
      .then((list) => setWorkspaces((list || []).map((w) => ({ id: w.id, name: w.name }))))
      .catch(() => {})
  }, [load])

  async function onRevoke(input: { clientId?: string | null; clientIds?: string[] | null; tokenId?: string | null }) {
    setBusy(true)
    try {
      await revokeConnectedApp(input)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not disconnect')
    } finally {
      setBusy(false)
    }
  }

  async function onCreateToken() {
    setBusy(true)
    setToken(null)
    try {
      const res = await createPersonalToken('Personal token')
      setToken(res.token)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create a token')
    } finally {
      setBusy(false)
    }
  }

  const setupPrompt = buildMcpSetupPrompt(lang)

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(setupPrompt)
      setPromptCopied(true)
      setTimeout(() => setPromptCopied(false), 2200)
    } catch {
      /* clipboard blocked */
    }
  }

  async function copy() {
    if (!token) return
    try {
      await navigator.clipboard.writeText(token)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* clipboard blocked */
    }
  }

  const apps = data?.apps ?? []

  return (
    <div className="space-y-8">
      <Card className="p-6">
        <div className="mb-1 flex items-center gap-2">
          <Building2 className="h-4 w-4 text-[var(--color-text-muted)]" />
          <h2 className="text-base font-semibold text-[var(--color-text-primary)]">{t('Workspace app connections')}</h2>
        </div>
        <p className="mb-4 text-sm text-[var(--color-text-muted)]">
          {t('Social accounts are connected inside each workspace, not from this page. Every workspace keeps its own connections, separate from the others.')}
        </p>
        <ul className="space-y-2">
          {workspaces.map((w) => (
            <li
              key={w.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--color-border)] px-4 py-3"
            >
              <span className="min-w-0 truncate text-sm font-medium text-[var(--color-text-primary)]">{w.name}</span>
              <Link
                href={`/workspace/${w.id}/connect`}
                className="rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface-hover)]"
              >
                {t('Connect accounts')}
              </Link>
            </li>
          ))}
          {workspaces.length === 0 && (
            <li className="text-sm text-[var(--color-text-muted)]">{t('No workspaces yet.')}</li>
          )}
        </ul>
      </Card>

      <Card className="p-6">
        <div className="mb-1 flex items-center gap-2">
          <Plug className="h-4 w-4 text-[var(--color-text-muted)]" />
          <h2 className="text-base font-semibold text-[var(--color-text-primary)]">{t('Connected AI apps')}</h2>
        </div>
        <p className="mb-1 text-sm text-[var(--color-text-muted)]">
          {t('AI tools connected to your MarketOS account through MCP. Each one acts as you and can only reach your own workspaces.')}
        </p>
        <p className="mb-5 text-xs text-[var(--color-text-muted)]">
          {t('This is account-level AI access, not your workspace social accounts.')}
        </p>

        {loading && <p className="text-sm text-[var(--color-text-muted)]">{t('Loading...')}</p>}
        {error && <p className="mb-3 text-sm text-[var(--color-danger)]">{error}</p>}

        {!loading && apps.length === 0 && (
          <div className="flex flex-col items-center rounded-[var(--radius-md)] border border-dashed border-[var(--color-border)] px-4 py-7 text-center">
            <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)]">
              <Plug className="h-4 w-4" aria-hidden="true" />
            </span>
            <p className="text-sm font-semibold text-[var(--color-text-primary)]">{t('No apps connected yet')}</p>
            <p className="mt-1 max-w-[360px] text-xs leading-relaxed text-[var(--color-text-muted)]">
              {t('Connect one from Claude, ChatGPT or Cursor with this address:')}
            </p>
            <span
              dir="ltr"
              className="mt-3 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-2.5 py-1 font-mono text-xs text-[var(--color-text-secondary)]"
            >
              https://marktos.online/mcp
            </span>
          </div>
        )}

        <ul className="space-y-2">
          {apps.map((app) => (
            <li
              key={`${app.kind}-${app.clientId ?? app.clientName}-${app.createdAt}`}
              className="rounded-[var(--radius-md)] border border-[var(--color-border)] px-4 py-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-[var(--color-text-primary)]">{app.clientName}</p>
                <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
                  {app.kind === 'token' ? t('Personal token') : t('Connected app')} · {t('Added')} {fmt(app.createdAt, locale)}
                  {app.lastUsedAt
                    ? ` · ${t('Last used')} ${fmt(app.lastUsedAt, locale)}`
                    : ` · ${t('Authorized, no calls yet')}`}
                  {app.origin ? ` · ${app.origin.replace(/^https?:\/\//, '')}` : ''}
                </p>
                {app.clientIds.length > 1 && (
                  <p className="mt-1 text-[11px] text-[var(--color-text-muted)]">
                    {t('This app registered more than once; disconnecting removes all of its registrations.')}
                  </p>
                )}
              </div>
              {confirming !== rowKey(app) ? (
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={busy}
                  data-qa="disconnect-app"
                  onClick={() => setConfirming(rowKey(app))}
                >
                  <Trash2 className="me-1.5 h-3.5 w-3.5" />
                  {t('Disconnect')}
                </Button>
              ) : (
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm" disabled={busy} onClick={() => setConfirming(null)}>
                    {t('Keep it')}
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    disabled={busy}
                    data-qa="confirm-disconnect"
                    onClick={() => {
                      setConfirming(null)
                      void onRevoke(app.kind === 'token' ? { tokenId: app.tokenId } : { clientIds: app.clientIds })
                    }}
                  >
                    {t('Disconnect')}
                  </Button>
                </div>
              )}
              </div>
              {confirming === rowKey(app) && (
                <div
                  data-qa="disconnect-scope"
                  className="mt-3 rounded-[var(--radius-sm)] border border-[var(--color-danger)]/30 bg-[var(--color-danger)]/5 px-3 py-2 text-xs text-[var(--color-text-secondary)]"
                >
                  {app.kind === 'token' ? (
                    <p>{t('This revokes this personal token. Nothing else is affected.')}</p>
                  ) : (
                    <>
                      <p className="font-medium text-[var(--color-text-primary)]">
                        {app.clientName}
                        {app.origin ? ` · ${app.origin.replace(/^https?:\/\//, '')}` : ''}
                        {` · ${app.clientIds.length} ${app.clientIds.length === 1 ? t('registration') : t('registrations')}`}
                      </p>
                      <p className="mt-1">
                        {t('Every credential this app registered is revoked, including repeat registrations. No other app is affected.')}
                      </p>
                    </>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>

        <div className="mt-6 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/50 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[var(--color-text-primary)]">{t('Copy setup prompt')}</p>
              <p className="mt-0.5 max-w-[520px] text-xs leading-relaxed text-[var(--color-text-muted)]">
                {t('Paste this into Claude, ChatGPT or Cursor and it walks you through connecting this account, step by step, with the steps for its own app.')}
              </p>
            </div>
            <Button variant="secondary" size="sm" onClick={copyPrompt} data-qa="copy-setup-prompt">
              <Copy className="me-1.5 h-3.5 w-3.5" />
              {promptCopied ? t('Prompt copied') : t('Copy prompt')}
            </Button>
          </div>
          <details className="mt-3">
            <summary className="cursor-pointer text-xs font-medium text-[var(--color-primary)]">{t('Preview the prompt')}</summary>
            <pre
              dir={lang === 'ar' ? 'rtl' : 'ltr'}
              data-qa="setup-prompt-text"
              className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-[11px] leading-relaxed text-[var(--color-text-secondary)]"
            >
              {setupPrompt}
            </pre>
          </details>
        </div>
      </Card>

      <Card className="p-6">
        <div className="mb-1 flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-[var(--color-text-muted)]" />
          <h2 className="text-base font-semibold text-[var(--color-text-primary)]">{t('Personal access token')}</h2>
        </div>
        <p className="mb-4 text-sm text-[var(--color-text-muted)]">
          {t('For clients that ask for a header instead of a sign-in (Cursor, Claude Code). Treat it like a password.')}
        </p>
        <Button variant="secondary" size="sm" disabled={busy} onClick={onCreateToken}>
          {t('Create token')}
        </Button>
        {token && (
          <div className="mt-4 rounded-[var(--radius-md)] border border-[var(--color-warning)]/30 bg-[var(--color-warning)]/10 p-3">
            <p className="mb-2 text-xs font-medium text-[var(--color-warning)]">
              {t('Copy it now, it will not be shown again.')}
            </p>
            <div className="flex items-center gap-2">
              <code dir="ltr" className="min-w-0 flex-1 truncate rounded bg-[var(--color-surface)] px-2 py-1.5 font-mono text-xs">
                {token}
              </code>
              <Button variant="secondary" size="sm" onClick={copy}>
                <Copy className="me-1.5 h-3.5 w-3.5" />
                {copied ? t('Copied') : t('Copy')}
              </Button>
            </div>
          </div>
        )}
      </Card>

      {data && data.recentCalls.length > 0 && (
        <Card className="p-6">
          <h2 className="mb-3 text-base font-semibold text-[var(--color-text-primary)]">{t('Recent AI activity')}</h2>
          <ul className="space-y-1.5 text-sm">
            {data.recentCalls.map((call) => (
              <li key={call.id} className="flex items-center justify-between gap-3 text-[var(--color-text-secondary)]">
                <span className="truncate font-mono text-xs" dir="ltr">
                  {call.tool}
                </span>
                <span className="shrink-0 text-xs text-[var(--color-text-muted)]">{fmt(call.createdAt, locale)}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  )
}
