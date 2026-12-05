'use client'

import { useEffect, useState } from 'react'
import { Loader2, RefreshCw, Send } from 'lucide-react'
import { PlatformTile } from '@/components/platform-icons'
import { useI18n } from '@/components/I18nProvider'
import { getDmInbox, sendDmReply, type DmInbox } from '@/lib/actions/inbox'

export function DmPanel({ workspaceId }: { workspaceId: string }) {
  const { t, lang } = useI18n()
  const [data, setData] = useState<DmInbox | null>(null)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [err, setErr] = useState('')

  useEffect(() => {
    let live = true
    getDmInbox(workspaceId).then((r) => { if (live) setData(r) }).catch(() => { if (live) setFailed(true) })
    return () => { live = false }
  }, [workspaceId])

  const refresh = async () => {
    setBusy('refresh')
    try { setData(await getDmInbox(workspaceId, true)); setFailed(false) } catch { setFailed(true) }
    setBusy(null)
  }

  const send = async (platform: string, convId: string, recipientId: string | null) => {
    setBusy(convId)
    setErr('')
    try {
      await sendDmReply(workspaceId, platform, convId, recipientId, draft)
      setDraft('')
      setData(await getDmInbox(workspaceId, true))
    } catch (e) {
      setErr(e instanceof Error && e.message && !/^An error occurred/i.test(e.message) ? e.message : t('That did not work. Try again.'))
    }
    setBusy(null)
  }

  const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '')

  if (failed) return <p role="alert" className="rounded-[16px] border border-dashed border-[var(--color-border)] p-8 text-center text-sm text-[var(--color-text-secondary)]">{t('Could not load the messages. Try again in a minute.')}</p>
  if (!data) return <Loader2 className="mx-auto mt-10 h-6 w-6 animate-spin text-[var(--color-text-muted)]" />
  const empty = !data.available || data.channels.length === 0

  return (
    <div data-qa="dm-panel">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="max-w-xl text-xs text-[var(--color-text-muted)]" data-qa="dm-covered">
          {data.fetchedAt ? `${t('Last updated')} ${new Date(data.fetchedAt).toLocaleTimeString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}. ` : ''}
          {t('Shows direct messages of Instagram, Bluesky and Telegram. Instagram message requests from people you do not follow may not show up. WhatsApp is not available yet.')}
        </p>
        <button type="button" onClick={() => void refresh()} disabled={busy === 'refresh'} className="flex h-9 cursor-pointer items-center gap-2 rounded-full border border-[var(--color-border)] px-4 text-sm font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-surface-secondary)] disabled:opacity-60">
          {busy === 'refresh' ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}{t('Refresh')}
        </button>
      </div>
      {empty ? (
        <div className="rounded-[16px] border border-dashed border-[var(--color-border)] p-10 text-center" data-qa="dm-empty">
          <p className="text-base font-semibold text-[var(--color-text-primary)]">{t('No message channel connected')}</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-[var(--color-text-secondary)]">{t('Connect Instagram, Bluesky or Telegram to answer direct messages here.')}</p>
        </div>
      ) : (
        <div className="space-y-6">
          {data.channels.map((ch) => (
            <section key={ch.platform}>
              <div className="mb-2 flex items-center gap-2">
                <PlatformTile platform={ch.platform} className="h-7 w-7 rounded-lg" />
                <h2 className="text-sm font-semibold capitalize text-[var(--color-text-primary)]">{ch.platform}</h2>
                {ch.handle && <span className="text-xs text-[var(--color-text-muted)]" dir="ltr">{ch.handle}</span>}
              </div>
              {ch.error ? (
                <p className="rounded-xl bg-[var(--color-surface-secondary)] px-3 py-2 text-sm text-[var(--color-text-secondary)]">{ch.error}</p>
              ) : ch.conversations.length === 0 ? (
                <p className="rounded-xl bg-[var(--color-surface-secondary)] px-3 py-2 text-sm text-[var(--color-text-secondary)]">{t('No conversations yet.')}</p>
              ) : (
                <ul className="space-y-3">
                  {ch.conversations.map((c) => {
                    const last = c.messages[c.messages.length - 1]
                    const isOpen = open === c.id
                    return (
                      <li key={c.id} className="rounded-[16px] border border-[var(--color-border)] bg-[var(--color-surface)] p-4" data-qa="dm-item">
                        <button type="button" onClick={() => { setOpen(isOpen ? null : c.id); setDraft(''); setErr('') }} className="flex w-full cursor-pointer items-start justify-between gap-3 text-start">
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold text-[var(--color-text-primary)]" dir="auto">{c.with}{c.unread > 0 ? ` · ${c.unread}` : ''}</span>
                            {last && <span className="mt-0.5 block truncate text-sm text-[var(--color-text-secondary)]" dir="auto">{last.mine ? `${t('You')}: ` : ''}{last.text}</span>}
                          </span>
                          <span className="shrink-0 text-xs text-[var(--color-text-muted)]">{when(last?.at ?? null)}</span>
                        </button>
                        {isOpen && (
                          <div className="mt-3 border-t border-[var(--color-border)] pt-3">
                            <ul className="max-h-72 space-y-2 overflow-y-auto">
                              {c.messages.map((m) => (
                                <li key={m.id || m.at || m.text} className={`flex ${m.mine ? 'justify-end' : 'justify-start'}`}>
                                  <span className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-sm ${m.mine ? 'bg-[var(--color-primary)] text-white' : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-primary)]'}`} dir="auto">{m.text}</span>
                                </li>
                              ))}
                            </ul>
                            {data.canReply && (
                              <div className="mt-3">
                                <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={2} dir="auto" maxLength={ch.platform === 'bluesky' ? 1000 : 2000} placeholder={t('Write a message')} className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-page)] px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]" />
                                <div className="mt-2 flex items-center justify-between gap-2">
                                  <span className="text-xs text-[var(--color-text-muted)]">{ch.platform === 'instagram' ? t('Instagram only lets you reply within 24 hours of their message.') : ''}</span>
                                  <button type="button" disabled={!draft.trim() || busy === c.id} onClick={() => void send(ch.platform, c.id, c.withId)} className="flex h-9 cursor-pointer items-center gap-2 rounded-full bg-[var(--color-primary)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50" data-qa="dm-send">
                                    {busy === c.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4 rtl:-scale-x-100" />}{t('Send')}
                                  </button>
                                </div>
                                {err && <p role="alert" className="mt-2 text-sm text-[var(--color-danger)]">{err}</p>}
                              </div>
                            )}
                          </div>
                        )}
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
