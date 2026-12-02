'use client'

import { useCallback, useEffect, useState } from 'react'
import { XCircle, Loader2, ExternalLink, Send, Trash2, RotateCcw, Plug, Lock } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import { useI18n } from '@/components/I18nProvider'
import {
  getSocialState, disconnectSocialAccount, scheduleSocialPost, cancelSocialJob, retrySocialJob, type SocialState,
} from '@/lib/actions/social'

const STATUS_STYLE: Record<string, string> = {
  queued: 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]',
  publishing: 'bg-[var(--color-warning)]/10 text-[var(--color-warning)]',
  published: 'bg-[var(--color-success)]/10 text-[var(--color-success)]',
  failed: 'bg-[var(--color-danger)]/10 text-[var(--color-danger)]',
  canceled: 'bg-[var(--color-border)] text-[var(--color-text-muted)]',
}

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

export function ConnectAccounts({ workspaceId }: { workspaceId: string }) {
  const { t, lang } = useI18n()
  const { toast } = useToast()
  const ar = lang === 'ar'
  const [state, setState] = useState<SocialState | null>(null)
  const [flash, setFlash] = useState<'error' | 'connected' | null>(null)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (q.get('error')) setFlash('error')
    else if (q.get('connected')) setFlash('connected')
  }, [])
  const [busy, setBusy] = useState(false)
  const [text, setText] = useState('')
  const [when, setWhen] = useState('')
  const [accountId, setAccountId] = useState('')

  const load = useCallback(async () => {
    const r = await getSocialState(workspaceId)
    if (r.ok) setState(r.data)
    else toast('error', r.error)
  }, [workspaceId, toast])
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load() }, [load])
  const pending = state?.jobs.some((j) => j.status === 'queued' || j.status === 'publishing')
  useEffect(() => {
    if (!pending) return
    const i = setInterval(() => void load(), 10_000)
    return () => clearInterval(i)
  }, [pending, load])

  if (!state) return <Card className="p-6"><Loader2 className="h-5 w-5 animate-spin" /></Card>
  const fmt = (iso: string) => new Date(iso).toLocaleString(ar ? 'ar-EG' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' })
  const act = async (fn: () => Promise<{ ok: boolean; error?: string }>) => { const r = await fn(); if (!r.ok) { toast('error', r.error || 'Failed'); return } await load() }
  const selected = accountId || state.accounts[0]?.id || ''

  const submit = async () => {
    if (!text.trim() || !when || !selected) return toast('error', t('Write the post and pick a time'))
    setBusy(true)
    try {
      const r = await scheduleSocialPost(workspaceId, { accountId: selected, text, scheduledFor: new Date(when).toISOString() })
      if (!r.ok) {
        toast('error', r.error)
        return
      }
      setText(''); setWhen('')
      await load()
      toast('success', t('Post scheduled'))
    } finally { setBusy(false) }
  }

  return (
    <div className="space-y-6">
      {flash === 'error' && (
        <div role="alert" className="rounded-[14px] border border-[var(--color-danger)]/40 bg-[var(--color-danger)]/10 p-4 text-sm text-[var(--color-danger)]">{t('Could not connect the account. Please try again.')}</div>
      )}
      {flash === 'connected' && (
        <div role="status" className="rounded-[14px] border border-[var(--color-success)]/40 bg-[var(--color-success)]/10 p-4 text-sm text-[var(--color-success)]">{t('Account connected')}</div>
      )}
      <Card className="space-y-4 p-6">
        <div>
          <h3 className="text-base font-semibold text-[var(--color-text-primary)]">{t('Connect Accounts')}</h3>
          <p className="mt-1 text-xs text-[var(--color-text-muted)]">{t('These accounts belong to this workspace only. Every other workspace connects its own.')}</p>
          {!state.canManage && (
            <p className="mt-2 text-xs text-[var(--color-warning)]">{t('Only the workspace owner or a manager can connect or change accounts.')}</p>
          )}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {state.networks.map((n) => {
            const mine = state.accounts.filter((a) => a.network === n.id)
            return (
              <div key={n.id} className={`relative flex items-center gap-3 rounded-[14px] border border-[var(--color-border)] p-4 ${n.available && state.canManage && n.id !== 'mastodon' ? 'cursor-pointer transition-colors hover:bg-[var(--color-surface)]' : ''}`}>
                {n.available && state.canManage && n.id !== 'mastodon' && (
                  <a href={`/api/social/${n.id}/start?workspaceId=${encodeURIComponent(workspaceId)}`} aria-label={`${t('Connect')} ${n.name}`} className="absolute inset-0 z-0 rounded-[14px]" />
                )}
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-surface)]">
                  {n.id === 'bluesky' ? <BlueskyIcon /> : n.id === 'mastodon' ? <MastodonIcon /> : <Lock className="h-5 w-5 text-[var(--color-text-muted)]" />}
                </div>
                <div className="pointer-events-none relative z-10 min-w-0 flex-1">
                  <p className="text-sm font-medium text-[var(--color-text-primary)]">{n.name}</p>
                  {mine.map((a) => (
                    <p key={a.id} className="flex items-center gap-2 truncate text-xs text-[var(--color-text-muted)]">
                      @{a.handle}{a.status !== 'active' && <span className="text-[var(--color-warning)]">· {t('Reconnect needed')}</span>}
                      {state.canManage && (
                        <button type="button" title={t('Disconnect')} className="pointer-events-auto cursor-pointer hover:text-[var(--color-danger)]" onClick={() => act(() => disconnectSocialAccount(workspaceId, a.id))}><Trash2 className="h-3.5 w-3.5" /></button>
                      )}
                    </p>
                  ))}
                  {!n.available && <p className="text-xs text-[var(--color-text-muted)]">{t('Coming soon')}</p>}
                </div>
                {n.available && state.canManage && n.id === 'mastodon' && (
                  <form method="GET" action="/api/social/mastodon/start" className="flex flex-wrap items-center gap-2">
                    <input type="hidden" name="workspaceId" value={workspaceId} />
                    <input name="instance" defaultValue="mastodon.social" dir="ltr" placeholder="mastodon.social" aria-label={t('Mastodon server')} className="w-36 rounded-[12px] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-sm" />
                    <button type="submit" className="inline-flex cursor-pointer items-center gap-1.5 rounded-[12px] border border-[var(--color-border)] px-3 py-1.5 text-sm font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-surface)]"><Plug className="h-4 w-4" /> {t(mine.length ? 'Add another' : 'Connect')}</button>
                  </form>
                )}
                {n.available && state.canManage && n.id !== 'mastodon' && <a href={`/api/social/${n.id}/start?workspaceId=${encodeURIComponent(workspaceId)}`} className="relative z-10 inline-flex items-center gap-1.5 rounded-[12px] border border-[var(--color-border)] px-3 py-1.5 text-sm font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-surface)]"><Plug className="h-4 w-4" /> {t(mine.length ? 'Add another' : 'Connect')}</a>}
              </div>
            )
          })}
        </div>
      </Card>

      <Card className="space-y-5 p-6">
        <h3 className="text-base font-semibold text-[var(--color-text-primary)]">{t('Schedule a post')}</h3>
        {!state.canManage ? (
          <p className="text-sm text-[var(--color-text-muted)]">{t('Only the workspace owner or a manager can schedule posts from this workspace.')}</p>
        ) : state.accounts.length === 0 ? (
          <p className="text-sm text-[var(--color-text-muted)]">{t('Connect an account above to start publishing.')}</p>
        ) : (
          <div className="space-y-3">
            {state.accounts.length > 1 && (
              <select value={selected} onChange={(e) => setAccountId(e.target.value)} className="w-full rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] p-2 text-sm">
                {state.accounts.map((a) => <option key={a.id} value={a.id}>@{a.handle}</option>)}
              </select>
            )}
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={3000} dir="auto" placeholder={t('Post text')}
              className="w-full rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]" />
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-[14rem]"><Input label={t('Publish at')} type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} /></div>
              <Button onClick={submit} loading={busy}><Send className="h-4 w-4" /> {t('Schedule')}</Button>
            </div>
          </div>
        )}
        <div>
          <h4 className="mb-2 text-sm font-semibold text-[var(--color-text-primary)]">{t('Queue')}</h4>
          {state.jobs.length === 0 ? (
            <p className="text-sm text-[var(--color-text-muted)]">{t('No scheduled posts yet.')}</p>
          ) : (
            <ul className="divide-y divide-[var(--color-border)]">
              {state.jobs.map((j) => (
                <li key={j.id} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-[var(--color-text-primary)]">{j.text}</p>
                    <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">{fmt(j.scheduledFor)}{j.error ? ` · ${j.error}` : ''}</p>
                  </div>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[j.status] ?? ''}`}>{t(j.status.charAt(0).toUpperCase() + j.status.slice(1))}</span>
                  {j.externalUrl && <a href={j.externalUrl} target="_blank" rel="noreferrer" className="text-[var(--color-primary)]"><ExternalLink className="h-4 w-4" /></a>}
                  {j.status === 'failed' && <button type="button" title={t('Retry')} className="cursor-pointer" onClick={() => act(() => retrySocialJob(workspaceId, j.id))}><RotateCcw className="h-4 w-4" /></button>}
                  {(j.status === 'queued' || j.status === 'failed') && <button type="button" title={t('Cancel')} className="cursor-pointer" onClick={() => act(() => cancelSocialJob(workspaceId, j.id))}><XCircle className="h-4 w-4" /></button>}
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>
    </div>
  )
}
