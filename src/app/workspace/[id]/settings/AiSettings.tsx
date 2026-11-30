'use client'

import { useCallback, useEffect, useState } from 'react'
import { CheckCircle, XCircle, Plus, Trash2, Sparkles, Star } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import { useI18n } from '@/components/I18nProvider'
import {
  getAiState, saveAiProvider, deleteAiProvider, addAiModel, removeAiModel, setDefaultAiModel, testAiProvider,
  type AiState,
} from '@/lib/actions/ai'

type Prov = AiState['providers'][number]

const PRESETS = [
  { name: 'NVIDIA', baseUrl: 'https://integrate.api.nvidia.com/v1', model: 'meta/llama-3.1-70b-instruct' },
  { name: 'OpenRouter', baseUrl: 'https://openrouter.ai/api/v1', model: 'meta-llama/llama-3.3-70b-instruct:free' },
]

export function AiSettings({ workspaceId }: { workspaceId: string }) {
  const { t } = useI18n()
  const { toast } = useToast()
  const [state, setState] = useState<AiState | null>(null)
  const [error, setError] = useState('')
  const [adding, setAdding] = useState(false)

  const load = useCallback(async () => {
    try { setState(await getAiState(workspaceId)); setError('') } catch (e) { setError(e instanceof Error ? e.message : 'Failed to load') }
  }, [workspaceId])
  useEffect(() => {
    let off = false
    getAiState(workspaceId).then((s) => !off && setState(s)).catch((e) => !off && setError(e instanceof Error ? e.message : 'Failed to load'))
    return () => { off = true }
  }, [workspaceId])

  if (error) return <Card className="p-6 text-sm text-[var(--color-danger)]">{error}</Card>
  if (!state) return <Card className="p-6 text-sm text-[var(--color-text-muted)]">{t('Loading…')}</Card>

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="mb-1 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[var(--color-primary)]" />
          <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">{t('AI assistant')}</h2>
        </div>
        <p className="text-sm text-[var(--color-text-muted)]">
          {t('Connect any OpenAI-compatible provider with your own API key. Keys are stored encrypted and are never shown again. Your team can then improve titles and captions and ask questions about their content.')}
        </p>
        <div className="mt-4">
          <Button onClick={() => setAdding(true)} disabled={adding}><Plus className="h-4 w-4" /> {t('Add provider')}</Button>
        </div>
      </Card>

      {adding && <ProviderCard key="new" workspaceId={workspaceId} onDone={async () => { setAdding(false); await load() }} onCancel={() => setAdding(false)} />}
      {state.providers.map((p) => (
        <ProviderCard key={p.id} workspaceId={workspaceId} provider={p} onDone={load} toast={toast} />
      ))}
      {!adding && state.providers.length === 0 && (
        <Card className="p-6 text-sm text-[var(--color-text-muted)]">{t('No AI provider yet. Add one to turn on the AI buttons.')}</Card>
      )}
    </div>
  )
}

function ProviderCard({ workspaceId, provider, onDone, onCancel, toast: toastProp }: {
  workspaceId: string; provider?: Prov; onDone: () => Promise<unknown>; onCancel?: () => void; toast?: ReturnType<typeof useToast>['toast']
}) {
  const { t } = useI18n()
  const hook = useToast()
  const toast = toastProp ?? hook.toast
  const [name, setName] = useState(provider?.name ?? '')
  const [baseUrl, setBaseUrl] = useState(provider?.baseUrl ?? '')
  const [apiKey, setApiKey] = useState('')
  const [enabled, setEnabled] = useState(provider?.enabled ?? true)
  const [modelId, setModelId] = useState('')
  const [busy, setBusy] = useState('')
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(
    provider?.lastStatus ? { ok: provider.lastStatus === 'ok', text: provider.lastStatus === 'ok' ? t('Connection works') : provider.lastError || t('Connection failed') } : null,
  )

  const run = async (kind: string, fn: () => Promise<void>) => {
    setBusy(kind)
    try { await fn() } catch (e) { toast('error', e instanceof Error ? e.message : 'Failed') } finally { setBusy('') }
  }
  const save = () => run('save', async () => {
    await saveAiProvider(workspaceId, { id: provider?.id, name, baseUrl, apiKey, enabled })
    setApiKey('')
    toast('success', t('Saved'))
    await onDone()
  })
  const test = () => run('test', async () => {
    const r = await testAiProvider(workspaceId, provider!.id)
    setResult({ ok: r.ok, text: r.ok ? t('Connection works') : r.error || t('Connection failed') })
    await onDone()
  })
  const remove = () => run('remove', async () => { await deleteAiProvider(workspaceId, provider!.id); await onDone() })
  const addModel = () => run('model', async () => {
    if (!modelId.trim()) return
    await addAiModel(workspaceId, provider!.id, { modelId })
    setModelId('')
    await onDone()
  })

  return (
    <Card className="space-y-5 p-6">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-base font-semibold text-[var(--color-text-primary)]">{provider ? provider.name : t('New provider')}</h3>
        {provider && (
          <label className="flex cursor-pointer items-center gap-2 text-sm text-[var(--color-text-muted)]">
            <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} /> {t('Enabled')}
          </label>
        )}
      </div>

      {!provider && (
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button key={p.name} type="button" className="cursor-pointer rounded-full border border-[var(--color-border)] px-3 py-1 text-xs text-[var(--color-text-muted)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
              onClick={() => { setName(p.name); setBaseUrl(p.baseUrl) }}>{p.name}</button>
          ))}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Input label={`${t('Name')} *`} id={`ai-name-${provider?.id ?? 'new'}`} value={name} onChange={(e) => setName(e.target.value)} />
        <Input label={`${t('Base URL')} *`} id={`ai-url-${provider?.id ?? 'new'}`} dir="ltr" value={baseUrl} placeholder="https://…/v1" onChange={(e) => setBaseUrl(e.target.value)} />
        <div className="sm:col-span-2">
          <Input
            label={`${t('API key')}${provider ? '' : ' *'}`} id={`ai-key-${provider?.id ?? 'new'}`} type="password" dir="ltr" autoComplete="off" spellCheck={false}
            value={apiKey} onChange={(e) => setApiKey(e.target.value)}
            placeholder={provider ? `••••${provider.keyHint}  ${t('(saved, leave blank to keep)')}` : ''}
          />
        </div>
      </div>

      {result && (
        <div className={`flex items-center gap-2 rounded-[12px] px-3 py-2 text-sm ${result.ok ? 'bg-[var(--color-success)]/10 text-[var(--color-success)]' : 'bg-[var(--color-danger)]/10 text-[var(--color-danger)]'}`}>
          {result.ok ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
          <span>{result.text}</span>
        </div>
      )}

      {provider && (
        <div>
          <h4 className="mb-2 text-sm font-semibold text-[var(--color-text-primary)]">{t('Models')}</h4>
          <ul className="divide-y divide-[var(--color-border)]">
            {provider.models.map((m) => (
              <li key={m.id} className="flex items-center gap-3 py-2 text-sm">
                <span className="min-w-0 flex-1 truncate text-[var(--color-text-primary)]" dir="ltr">{m.modelId}</span>
                {m.isDefault ? (
                  <span className="flex items-center gap-1 rounded-full bg-[var(--color-primary)]/10 px-2 py-0.5 text-xs text-[var(--color-primary)]"><Star className="h-3 w-3" /> {t('Default')}</span>
                ) : (
                  <button type="button" className="cursor-pointer text-xs text-[var(--color-text-muted)] hover:text-[var(--color-primary)]" onClick={() => run('def', async () => { await setDefaultAiModel(workspaceId, m.id); await onDone() })}>{t('Make default')}</button>
                )}
                <button type="button" aria-label={t('Remove')} className="cursor-pointer text-[var(--color-text-muted)] hover:text-[var(--color-danger)]" onClick={() => run('rm', async () => { await removeAiModel(workspaceId, m.id); await onDone() })}><Trash2 className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex items-end gap-2">
            <div className="flex-1"><Input label={t('Add model id')} id={`ai-model-${provider.id}`} dir="ltr" value={modelId} placeholder="meta/llama-3.1-70b-instruct" onChange={(e) => setModelId(e.target.value)} /></div>
            <Button variant="secondary" onClick={addModel} loading={busy === 'model'}><Plus className="h-4 w-4" /> {t('Add')}</Button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={save} loading={busy === 'save'}>{t('Save')}</Button>
        {provider && <Button variant="secondary" onClick={test} loading={busy === 'test'} disabled={provider.models.length === 0}>{t('Test connection')}</Button>}
        {onCancel && <Button variant="ghost" onClick={onCancel}>{t('Cancel')}</Button>}
        {provider && <Button variant="ghost" onClick={remove} loading={busy === 'remove'} className="ms-auto"><Trash2 className="h-4 w-4" /> {t('Remove provider')}</Button>}
      </div>
    </Card>
  )
}
