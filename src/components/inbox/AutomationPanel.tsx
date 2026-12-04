'use client'

import { useEffect, useState } from 'react'
import { Loader2, Pause, Play, Trash2, Plus } from 'lucide-react'
import { useI18n } from '@/components/I18nProvider'
import { useConfirm } from '@/components/ui/ConfirmProvider'
import { createAutoRule, getAutomation, setAutoMonitor, setAutoRule, startAutoMonitor } from '@/lib/actions/inbox'

type State = Awaited<ReturnType<typeof getAutomation>>
type Btn = { title: string; url: string }

const TRIGGERS: Array<[string, string]> = [
  ['comment', 'A comment on any post or reel'],
  ['story_reply', 'A reply to your story'],
  ['story_mention', 'Someone mentions you in a story'],
  ['dm_keyword', 'A message with a keyword'],
]
const NAMES: Record<string, string> = { instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', facebook: 'Facebook', threads: 'Threads', bluesky: 'Bluesky' }

const field = 'w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-page)] px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]'
const pill = 'flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--color-border)] px-3 text-xs font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] disabled:opacity-60'

function ButtonsEditor({ value, onChange }: { value: Btn[]; onChange: (v: Btn[]) => void }) {
  const { t } = useI18n()
  return (
    <div className="space-y-2">
      {value.map((b, i) => (
        <div key={i} className="flex gap-2">
          <input value={b.title} maxLength={20} onChange={(e) => onChange(value.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} placeholder={t('Button title')} dir="auto" className={`${field} w-40 shrink-0`} />
          <input value={b.url} onChange={(e) => onChange(value.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))} placeholder="https://" dir="ltr" className={field} />
          <button type="button" aria-label={t('Delete')} onClick={() => onChange(value.filter((_, j) => j !== i))} className={pill}><Trash2 className="h-3.5 w-3.5" /></button>
        </div>
      ))}
      {value.length < 3 && <button type="button" onClick={() => onChange([...value, { title: '', url: '' }])} className={pill}><Plus className="h-3.5 w-3.5" />{t('Add a button with a link')}</button>}
    </div>
  )
}

const kw = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean)

export function AutomationPanel({ workspaceId, canEdit }: { workspaceId: string; canEdit: boolean }) {
  const { t } = useI18n()
  const { confirm } = useConfirm()
  const [st, setSt] = useState<State | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [err, setErr] = useState('')
  const [rule, setRule] = useState({ message: '', triggers: ['comment'] as string[], keywords: '', buttons: [] as Btn[], open: false })
  const [mon, setMon] = useState({ platform: '', postUrl: '', message: '', keywords: '', buttons: [] as Btn[], open: false })

  const reload = async () => { try { setSt(await getAutomation(workspaceId)) } catch { setErr(t('That did not work. Try again.')) } }
  useEffect(() => {
    let live = true
    getAutomation(workspaceId).then((d) => { if (live) setSt(d) }).catch(() => { if (live) setErr('x') })
    return () => { live = false }
  }, [workspaceId])

  const run = async (key: string, fn: () => Promise<unknown>) => {
    setBusy(key); setErr('')
    try { await fn(); await reload() } catch (e) { setErr(e instanceof Error && e.message && !/^An error occurred/i.test(e.message) ? e.message : t('That did not work. Try again.')) }
    setBusy(null)
  }

  if (!st) return <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin text-[var(--color-text-muted)]" /></div>
  if (!st.available) return <p className="rounded-xl border border-dashed border-[var(--color-border)] p-6 text-sm text-[var(--color-text-secondary)]">{t('Automatic replies are not switched on for this platform yet')}</p>
  const platforms = st.monitorPlatforms
  const monPlatform = mon.platform || platforms[0] || ''

  return (
    <div className="space-y-8" data-qa="automation">
      <p className="text-xs text-[var(--color-text-muted)]">{t('Automatic replies answer people for you, even when nobody is online. Messages are sent from your connected account. Test with a second account before relying on it.')}</p>
      {err && <p role="alert" className="rounded-xl border border-[var(--color-danger,#c0392b)]/40 bg-[var(--color-danger,#c0392b)]/10 px-4 py-3 text-sm text-[var(--color-text-primary)]">{err === 'x' ? t('That did not work. Try again.') : err}</p>}
      {st.error && <p className="text-xs text-[var(--color-text-muted)]">{st.error}</p>}

      <section data-qa="auto-rules">
        <div className="mb-2 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[var(--color-text-primary)]">{t('Instagram automatic message')}</h2>
            <p className="text-xs text-[var(--color-text-muted)]">{t('Works on the whole account. Up to 10 rules. The person gets one automatic message, then a pause before the next.')}</p>
          </div>
          {canEdit && st.instagram && st.rulesEnabled && <button type="button" onClick={() => setRule({ ...rule, open: !rule.open })} className={pill} data-qa="auto-rule-new"><Plus className="h-3.5 w-3.5" />{t('New rule')}</button>}
        </div>
        {!st.instagram && <p className="rounded-xl bg-[var(--color-surface-secondary)] px-3 py-3 text-xs text-[var(--color-text-secondary)]">{t('Connect Instagram to use this.')}</p>}
        {st.instagram && !st.rulesEnabled && <p className="rounded-xl bg-[var(--color-surface-secondary)] px-3 py-3 text-xs text-[var(--color-text-secondary)]">{t('Automatic replies are switched off by the provider right now.')}</p>}
        {rule.open && (
          <div className="mb-3 space-y-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
            <fieldset>
              <legend className="mb-1 text-xs font-medium text-[var(--color-text-secondary)]">{t('Reply when')}</legend>
              {TRIGGERS.map(([k, label]) => (
                <label key={k} className="flex cursor-pointer items-center gap-2 py-0.5 text-sm text-[var(--color-text-primary)]">
                  <input type="checkbox" className="h-4 w-4 accent-[var(--color-primary)]" checked={rule.triggers.includes(k)} onChange={(e) => setRule({ ...rule, triggers: e.target.checked ? [...rule.triggers, k] : rule.triggers.filter((x) => x !== k) })} />{t(label)}
                </label>
              ))}
            </fieldset>
            <label className="block"><span className="text-xs text-[var(--color-text-secondary)]">{t('Only when the text has one of these words (separate with commas, leave empty for all)')}</span>
              <input value={rule.keywords} onChange={(e) => setRule({ ...rule, keywords: e.target.value })} dir="auto" className={`${field} mt-1`} data-qa="auto-rule-keywords" />
            </label>
            <label className="block"><span className="text-xs text-[var(--color-text-secondary)]">{t('Message to send')}</span>
              <textarea value={rule.message} onChange={(e) => setRule({ ...rule, message: e.target.value })} rows={3} maxLength={rule.buttons.length ? 640 : 1000} dir="auto" className={`${field} mt-1`} data-qa="auto-rule-message" />
            </label>
            <ButtonsEditor value={rule.buttons} onChange={(buttons) => setRule({ ...rule, buttons })} />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRule({ ...rule, open: false })} className="h-9 cursor-pointer rounded-full border border-[var(--color-border)] px-4 text-sm text-[var(--color-text-secondary)]">{t('Cancel')}</button>
              <button type="button" disabled={busy === 'newrule' || !rule.message.trim() || !rule.triggers.length} onClick={() => void run('newrule', async () => { await createAutoRule(workspaceId, { message: rule.message, triggers: rule.triggers, keywords: kw(rule.keywords), buttons: rule.buttons.filter((b) => b.title || b.url) }); setRule({ message: '', triggers: ['comment'], keywords: '', buttons: [], open: false }) })} className="flex h-9 cursor-pointer items-center gap-2 rounded-full bg-[var(--color-primary)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50" data-qa="auto-rule-save">
                {busy === 'newrule' && <Loader2 className="h-4 w-4 animate-spin" />}{t('Turn on')}
              </button>
            </div>
          </div>
        )}
        {st.rules.length === 0 && st.instagram && st.rulesEnabled && !rule.open && <p className="rounded-xl border border-dashed border-[var(--color-border)] p-5 text-center text-sm text-[var(--color-text-secondary)]">{t('No automatic messages yet.')}</p>}
        <ul className="space-y-2">
          {st.rules.map((r) => (
            <li key={r.id} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3" data-qa="auto-rule">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${r.status === 'active' && !r.paused ? 'bg-emerald-500/15 text-emerald-600' : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)]'}`}>{r.paused ? t('Paused') : r.status === 'reconnect_required' ? t('Reconnect Instagram') : r.status === 'active' ? t('Active') : r.status}</span>
                <span className="text-xs text-[var(--color-text-muted)]">{r.triggers.map((k) => t(TRIGGERS.find((x) => x[0] === k)?.[1] ?? k)).join(' · ')}</span>
                <span className="flex-1" />
                {canEdit && (
                  <>
                    <button type="button" disabled={busy === `r${r.id}`} onClick={() => void run(`r${r.id}`, () => setAutoRule(workspaceId, r.id, r.paused ? 'resume' : 'pause'))} className={pill}>{r.paused ? <><Play className="h-3.5 w-3.5" />{t('Resume')}</> : <><Pause className="h-3.5 w-3.5" />{t('Pause')}</>}</button>
                    <button type="button" disabled={busy === `r${r.id}`} onClick={() => { void (async () => { const ok = await confirm({ title: t('Delete this automatic reply?'), confirmLabel: t('Delete'), tone: 'danger' }); if (ok) void run(`r${r.id}`, () => setAutoRule(workspaceId, r.id, 'delete')) })() }} className={pill}><Trash2 className="h-3.5 w-3.5" />{t('Delete')}</button>
                  </>
                )}
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm text-[var(--color-text-primary)]" dir="auto">{r.message}</p>
              {r.keywords.length > 0 && <p className="mt-1 text-xs text-[var(--color-text-muted)]" dir="auto">{t('Words')}: {r.keywords.join(', ')}</p>}
            </li>
          ))}
        </ul>
      </section>

      <section data-qa="auto-monitors">
        <div className="mb-2 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[var(--color-text-primary)]">{t('Reply to comments on one post')}</h2>
            <p className="text-xs text-[var(--color-text-muted)]">{t('Instagram answers with a private message. TikTok, YouTube, Facebook, Threads and Bluesky answer publicly. Checked about every 15 minutes. A new monitor lasts a limited time and the provider caps how many you can start per day.')}</p>
          </div>
          {canEdit && platforms.length > 0 && <button type="button" onClick={() => setMon({ ...mon, open: !mon.open })} className={pill} data-qa="auto-monitor-new"><Plus className="h-3.5 w-3.5" />{t('New monitor')}</button>}
        </div>
        {platforms.length === 0 && <p className="rounded-xl bg-[var(--color-surface-secondary)] px-3 py-3 text-xs text-[var(--color-text-secondary)]">{t('Connect Instagram, TikTok, YouTube, Facebook, Threads or Bluesky to use this.')}</p>}
        {mon.open && (
          <div className="mb-3 space-y-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
            <label className="block"><span className="text-xs text-[var(--color-text-secondary)]">{t('Channel')}</span>
              <select value={monPlatform} onChange={(e) => setMon({ ...mon, platform: e.target.value })} className={`${field} mt-1`}>{platforms.map((p) => <option key={p} value={p}>{NAMES[p] ?? p}</option>)}</select>
            </label>
            <label className="block"><span className="text-xs text-[var(--color-text-secondary)]">{t('Link of the post')}</span>
              <input value={mon.postUrl} onChange={(e) => setMon({ ...mon, postUrl: e.target.value })} placeholder="https://" dir="ltr" className={`${field} mt-1`} data-qa="auto-monitor-url" />
            </label>
            <label className="block"><span className="text-xs text-[var(--color-text-secondary)]">{t('Only comments with one of these words (separate with commas, leave empty for all)')}</span>
              <input value={mon.keywords} onChange={(e) => setMon({ ...mon, keywords: e.target.value })} dir="auto" className={`${field} mt-1`} />
            </label>
            <label className="block"><span className="text-xs text-[var(--color-text-secondary)]">{t('Reply to send')}</span>
              <textarea value={mon.message} onChange={(e) => setMon({ ...mon, message: e.target.value })} rows={3} maxLength={1000} dir="auto" className={`${field} mt-1`} data-qa="auto-monitor-message" />
            </label>
            {monPlatform === 'instagram' && <ButtonsEditor value={mon.buttons} onChange={(buttons) => setMon({ ...mon, buttons })} />}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setMon({ ...mon, open: false })} className="h-9 cursor-pointer rounded-full border border-[var(--color-border)] px-4 text-sm text-[var(--color-text-secondary)]">{t('Cancel')}</button>
              <button type="button" disabled={busy === 'newmon' || !mon.message.trim() || !mon.postUrl.trim()} onClick={() => void run('newmon', async () => { await startAutoMonitor(workspaceId, { platform: monPlatform, postUrl: mon.postUrl, message: mon.message, keywords: kw(mon.keywords), buttons: mon.buttons.filter((b) => b.title || b.url) }); setMon({ platform: '', postUrl: '', message: '', keywords: '', buttons: [], open: false }) })} className="flex h-9 cursor-pointer items-center gap-2 rounded-full bg-[var(--color-primary)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50" data-qa="auto-monitor-save">
                {busy === 'newmon' && <Loader2 className="h-4 w-4 animate-spin" />}{t('Start')}
              </button>
            </div>
          </div>
        )}
        {st.monitors.length === 0 && platforms.length > 0 && !mon.open && <p className="rounded-xl border border-dashed border-[var(--color-border)] p-5 text-center text-sm text-[var(--color-text-secondary)]">{t('No post monitors yet.')}</p>}
        <ul className="space-y-2">
          {st.monitors.map((m) => (
            <li key={m.id} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3" data-qa="auto-monitor">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium text-[var(--color-text-primary)]">{NAMES[m.platform] ?? m.platform}</span>
                <span className="rounded-full bg-[var(--color-surface-secondary)] px-2 py-0.5 text-xs text-[var(--color-text-secondary)]">{m.status === 'running' ? t('Active') : m.status === 'paused' ? t('Paused') : m.status === 'expired' ? t('Expired') : t('Stopped')}</span>
                <span className="text-xs text-[var(--color-text-muted)]">{t('Sent')}: {m.sent}{m.failed ? ` · ${t('Failed')}: ${m.failed}` : ''}</span>
                <span className="flex-1" />
                {canEdit && (m.status === 'running' || m.status === 'paused') && (
                  <>
                    <button type="button" disabled={busy === `m${m.id}`} onClick={() => void run(`m${m.id}`, () => setAutoMonitor(workspaceId, m.id, m.paused ? 'resume' : 'pause'))} className={pill}>{m.paused ? <><Play className="h-3.5 w-3.5" />{t('Resume')}</> : <><Pause className="h-3.5 w-3.5" />{t('Pause')}</>}</button>
                    <button type="button" disabled={busy === `m${m.id}`} onClick={() => { void (async () => { const ok = await confirm({ title: t('Stop this monitor?'), confirmLabel: t('Stop'), tone: 'danger' }); if (ok) void run(`m${m.id}`, () => setAutoMonitor(workspaceId, m.id, 'stop')) })() }} className={pill}>{t('Stop')}</button>
                  </>
                )}
              </div>
              {m.postUrl && <p className="mt-1 truncate text-xs text-[var(--color-text-muted)]" dir="ltr">{m.postUrl}</p>}
              <p className="mt-1 whitespace-pre-wrap text-sm text-[var(--color-text-primary)]" dir="auto">{m.message}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
