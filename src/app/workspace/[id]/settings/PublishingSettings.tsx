'use client'

import { useCallback, useEffect, useState } from 'react'
import { CheckCircle, XCircle, Loader2, ExternalLink, Send, Trash2, RotateCcw, Lock } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import { useI18n } from '@/components/I18nProvider'
import {
  getPublishingState,
  savePublishingConnection,
  removePublishingConnection,
  testPublishingConnection,
  setActivePublisher,
  schedulePublishPost,
  cancelPublishJob,
  retryPublishJob,
  type PublishingState,
} from '@/lib/actions/publishing'

type Provider = PublishingState['providers'][number]

const STATUS_STYLE: Record<string, string> = {
  queued: 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]',
  publishing: 'bg-[var(--color-warning)]/10 text-[var(--color-warning)]',
  published: 'bg-[var(--color-success)]/10 text-[var(--color-success)]',
  failed: 'bg-[var(--color-danger)]/10 text-[var(--color-danger)]',
  canceled: 'bg-[var(--color-border)] text-[var(--color-text-muted)]',
}

export function PublishingSettings({ workspaceId }: { workspaceId: string }) {
  const { t, lang } = useI18n()
  const { toast } = useToast()
  const ar = lang === 'ar'
  const [state, setState] = useState<PublishingState | null>(null)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState<string>('bluesky')

  const load = useCallback(async () => {
    const r = await getPublishingState(workspaceId)
    if (!r.ok) {
      setError(r.error)
      return undefined
    }
    setState(r.data)
    setError('')
    return r.data
  }, [workspaceId])

  useEffect(() => {
    let cancelled = false
    getPublishingState(workspaceId)
      .then((r) => {
        if (cancelled) return
        if (!r.ok) {
          setError(r.error)
          return
        }
        setState(r.data)
        if (r.data.activeProvider) setSelected(r.data.activeProvider)
      })
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : 'Failed to load'))
    return () => {
      cancelled = true
    }
  }, [workspaceId])

  // refresh the queue while jobs are pending
  const pending = state?.jobs.some((j) => j.status === 'queued' || j.status === 'publishing')
  useEffect(() => {
    if (!pending) return
    const id = setInterval(() => void load(), 10000)
    return () => clearInterval(id)
  }, [pending, load])

  if (error) return <Card className="p-6 text-sm text-[var(--color-danger)]">{error}</Card>
  if (!state) return <Card className="p-6 text-sm text-[var(--color-text-muted)]">{t('Loading…')}</Card>

  const provider = state.providers.find((p) => p.id === selected) ?? state.providers[0]

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="mb-1 flex items-center gap-2">
          <Lock className="h-4 w-4 text-[var(--color-text-muted)]" />
          <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">{t('Publishing provider')}</h2>
        </div>
        <p className="mb-5 text-sm text-[var(--color-text-muted)]">
          {t('Choose where scheduled posts are published. Only the workspace owner can see and change this. Keys are stored encrypted and are never shown again.')}
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          {state.providers.map((p) => {
            const active = state.activeProvider === p.id
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelected(p.id)}
                className={`cursor-pointer rounded-[14px] border p-4 text-start transition-colors ${
                  selected === p.id ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/5' : 'border-[var(--color-border)] hover:border-[var(--color-primary)]/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--color-text-primary)]">{p.name}</span>
                  {active ? (
                    <span className="rounded-full bg-[var(--color-success)]/10 px-2 py-0.5 text-xs font-medium text-[var(--color-success)]">{t('Active')}</span>
                  ) : !p.implemented ? (
                    <span className="rounded-full bg-[var(--color-border)] px-2 py-0.5 text-xs text-[var(--color-text-muted)]">{t('Coming soon')}</span>
                  ) : p.connected ? (
                    <span className="rounded-full bg-[var(--color-primary)]/10 px-2 py-0.5 text-xs text-[var(--color-primary)]">{t('Saved')}</span>
                  ) : null}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--color-text-muted)]">{ar ? p.descriptionAr : p.description}</p>
              </button>
            )
          })}
        </div>
      </Card>

      <ProviderForm key={provider.id} workspaceId={workspaceId} provider={provider} activeId={state.activeProvider} ar={ar} onChanged={load} toast={toast} t={t} />

      <QueueCard workspaceId={workspaceId} state={state} ar={ar} onChanged={load} toast={toast} t={t} />
    </div>
  )
}

type ToastFn = ReturnType<typeof useToast>['toast']
type TFn = ReturnType<typeof useI18n>['t']

function ProviderForm({ workspaceId, provider, activeId, ar, onChanged, toast, t }: {
  workspaceId: string; provider: Provider; activeId: string | null; ar: boolean
  onChanged: () => Promise<unknown>; toast: ToastFn; t: TFn
}) {
  const [values, setValues] = useState<Record<string, string>>({ ...provider.values })
  const [busy, setBusy] = useState<'' | 'save' | 'test' | 'activate' | 'remove'>('')
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(
    provider.lastStatus ? { ok: provider.lastStatus === 'ok', text: provider.lastStatus === 'ok' ? t('Connection works') : provider.lastError || t('Connection failed') } : null,
  )
  const isActive = activeId === provider.id

  const run = async (kind: typeof busy, fn: () => Promise<void>) => {
    setBusy(kind)
    try { await fn() } catch (e) { toast('error', e instanceof Error ? e.message : 'Failed') } finally { setBusy('') }
  }
  const save = () => run('save', async () => {
    const r = await savePublishingConnection(workspaceId, provider.id, values)
    if (!r.ok) {
      setResult({ ok: false, text: r.error })
      return
    }
    setValues((v) => Object.fromEntries(Object.entries(v).map(([k, x]) => [k, provider.fields.find((f) => f.key === k)?.secret ? '' : x])))
    setResult(null)
    await onChanged()
    toast('success', t('Saved'))
  })
  const test = () => run('test', async () => {
    const res = await testPublishingConnection(workspaceId, provider.id)
    if (!res.ok) {
      setResult({ ok: false, text: res.error })
      return
    }
    const r = res.data
    setResult({ ok: r.ok, text: r.ok ? `${t('Connection works')}${r.account ? ` (${r.account})` : ''}` : r.error || t('Connection failed') })
    await onChanged()
  })
  const activate = () => run('activate', async () => {
    const r = await setActivePublisher(workspaceId, isActive ? null : provider.id)
    if (!r.ok) {
      toast('error', r.error)
      return
    }
    await onChanged()
    toast('success', isActive ? t('Publishing turned off') : t('Provider activated'))
  })
  const remove = () => run('remove', async () => {
    const r = await removePublishingConnection(workspaceId, provider.id)
    if (!r.ok) {
      toast('error', r.error)
      return
    }
    setValues({}); setResult(null)
    await onChanged()
  })

  return (
    <Card className="space-y-5 p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-[var(--color-text-primary)]">{provider.name}</h3>
          {!provider.implemented && (
            <p className="mt-1 text-xs text-[var(--color-text-muted)]">
              {t('This provider is not enabled yet. You can save its keys now; publishing turns on when the adapter is released.')}
            </p>
          )}
        </div>
        <a href={provider.docsUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-xs text-[var(--color-primary)] hover:underline">
          {t('Docs')} <ExternalLink className="h-3 w-3" />
        </a>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {provider.fields.map((f) => {
          const isSet = provider.secretSet.includes(f.key)
          return (
            <div key={f.key}>
              <Input
                label={`${ar ? f.labelAr : f.label}${f.required ? ' *' : ''}`}
                id={`pub-${provider.id}-${f.key}`}
                type={f.secret ? 'password' : 'text'}
                autoComplete="off"
                spellCheck={false}
                dir="ltr"
                value={values[f.key] ?? ''}
                placeholder={f.secret && isSet ? '••••••••  ' + t('(saved, leave blank to keep)') : f.placeholder}
                onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
              />
              {(f.help || f.helpAr) && <p className="mt-1 text-xs text-[var(--color-text-muted)]">{ar ? f.helpAr ?? f.help : f.help}</p>}
            </div>
          )
        })}
      </div>

      {result && (
        <div className={`flex items-center gap-2 rounded-[12px] px-3 py-2 text-sm ${result.ok ? 'bg-[var(--color-success)]/10 text-[var(--color-success)]' : 'bg-[var(--color-danger)]/10 text-[var(--color-danger)]'}`}>
          {result.ok ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
          <span>{result.text}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={save} loading={busy === 'save'}>{t('Save')}</Button>
        <Button variant="secondary" onClick={test} loading={busy === 'test'} disabled={!provider.connected}>{t('Test connection')}</Button>
        <Button variant="secondary" onClick={activate} loading={busy === 'activate'} disabled={!provider.connected || !provider.implemented}>
          {isActive ? t('Turn off') : t('Make active')}
        </Button>
        {provider.connected && (
          <Button variant="ghost" onClick={remove} loading={busy === 'remove'} className="ms-auto">
            <Trash2 className="h-4 w-4" /> {t('Remove keys')}
          </Button>
        )}
      </div>
    </Card>
  )
}

function QueueCard({ workspaceId, state, ar, onChanged, toast, t }: {
  workspaceId: string; state: PublishingState; ar: boolean; onChanged: () => Promise<unknown>; toast: ToastFn; t: TFn
}) {
  const [text, setText] = useState('')
  const [when, setWhen] = useState('')
  const [busy, setBusy] = useState(false)
  const fmt = (iso: string) => new Date(iso).toLocaleString(ar ? 'ar-EG' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' })
  const hasActive = !!state.activeProvider
  const activeName = state.providers.find((p) => p.id === state.activeProvider)?.name

  const submit = async () => {
    if (!text.trim() || !when) return toast('error', t('Write the post and pick a time'))
    setBusy(true)
    try {
      const r = await schedulePublishPost(workspaceId, { text, scheduledFor: new Date(when).toISOString() })
      if (!r.ok) {
        toast('error', r.error)
        return
      }
      setText(''); setWhen('')
      await onChanged()
      toast('success', t('Post scheduled'))
    } finally { setBusy(false) }
  }
  const act = async (fn: () => Promise<{ ok: boolean; error?: string }>) => { const r = await fn(); if (!r.ok) { toast('error', r.error || 'Failed'); return } await onChanged() }

  return (
    <Card className="space-y-5 p-6">
      <div>
        <h3 className="text-base font-semibold text-[var(--color-text-primary)]">{t('Schedule a post')}</h3>
        <p className="mt-1 text-xs text-[var(--color-text-muted)]">
          {hasActive ? `${t('Will be published through')} ${activeName}.` : t('Choose and activate a provider above first.')}
        </p>
      </div>
      <div className="space-y-3">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={3}
          maxLength={3000}
          placeholder={t('Post text')}
          className="w-full rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
        />
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[14rem]">
            <Input label={t('Publish at')} type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
          </div>
          <Button onClick={submit} loading={busy} disabled={!hasActive}><Send className="h-4 w-4" /> {t('Schedule')}</Button>
        </div>
      </div>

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
                  <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
                    {fmt(j.scheduledFor)} · {j.provider}{j.error ? ` · ${j.error}` : ''}
                  </p>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[j.status] ?? ''}`}>{t(j.status.charAt(0).toUpperCase() + j.status.slice(1))}</span>
                {j.externalUrl && <a href={j.externalUrl} target="_blank" rel="noreferrer" className="text-[var(--color-primary)]"><ExternalLink className="h-4 w-4" /></a>}
                {j.status === 'failed' && <button type="button" title={t('Retry')} className="cursor-pointer text-[var(--color-text-muted)] hover:text-[var(--color-primary)]" onClick={() => act(() => retryPublishJob(workspaceId, j.id))}><RotateCcw className="h-4 w-4" /></button>}
                {(j.status === 'queued' || j.status === 'failed') && <button type="button" title={t('Cancel')} className="cursor-pointer text-[var(--color-text-muted)] hover:text-[var(--color-danger)]" onClick={() => act(() => cancelPublishJob(workspaceId, j.id))}><XCircle className="h-4 w-4" /></button>}
                {j.status === 'publishing' && <Loader2 className="h-4 w-4 animate-spin text-[var(--color-warning)]" />}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  )
}
