'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Check, EyeOff, Heart, Inbox, Pin, Trash2, Loader2, MessageCircle, RefreshCw, Send, Undo2 } from 'lucide-react'
import { AutomationPanel } from './AutomationPanel'
import { DmPanel } from './DmPanel'
import { PlatformTile } from '@/components/platform-icons'
import { useI18n } from '@/components/I18nProvider'
import { assignInboxItem, deleteInboxItem, getInbox, hideInboxItem, likeInboxItem, pinInboxItem, replyInboxItem, setInboxStatus, type InboxEntry, type InboxState } from '@/lib/actions/inbox'

type Filter = 'open' | 'mine' | 'done'

export function InboxView({ workspaceId, initial }: { workspaceId: string; initial: InboxState | null }) {
  const { t, lang } = useI18n()
  const [state, setState] = useState<InboxState | null>(initial)
  const [filter, setFilter] = useState<Filter>('open')
  const [tab, setTab] = useState<'comments' | 'messages' | 'automation'>('comments')
  const [busy, setBusy] = useState<string | null>(null)
  const [replyOpen, setReplyOpen] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [err, setErr] = useState('')
  const [marks, setMarks] = useState<{ liked: Set<string>; pinned: Set<string> }>({ liked: new Set(), pinned: new Set() })
  const toggleMark = (k: 'liked' | 'pinned', id: string) => setMarks((m) => { const n = new Set(m[k]); if (n.has(id)) n.delete(id); else n.add(id); return { ...m, [k]: n } })

  const reload = async (refresh = false) => {
    setBusy(refresh ? 'refresh' : 'reload')
    try {
      setState(await getInbox(workspaceId, { refresh }))
    } catch {
      setErr(t('Could not load the inbox. Try again in a minute.'))
    }
    setBusy(null)
  }

  const run = async (key: string, fn: () => Promise<unknown>) => {
    setBusy(key)
    setErr('')
    try {
      await fn()
      setState(await getInbox(workspaceId))
    } catch (e) {
      setErr(e instanceof Error && e.message && !/^An error occurred/i.test(e.message) ? e.message : t('That did not work. Try again.'))
    }
    setBusy(null)
  }

  const nameOf = (id: string | null) => (id ? state?.assignees.find((a) => a.userId === id)?.name || t('Member') : null)
  const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '')

  const header = (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]"><Inbox className="h-5 w-5" /></span>
        <div>
          <h1 className="text-xl font-bold text-[var(--color-text-primary)]">{t('Inbox')}</h1>
          <p className="text-sm text-[var(--color-text-secondary)]">{t('Comments and messages from your channels, in one place')}</p>
        </div>
      </div>
      <button type="button" onClick={() => void reload(true)} disabled={busy === 'refresh'} data-qa="inbox-refresh" className="flex h-10 cursor-pointer items-center gap-2 rounded-full border border-[var(--color-border)] px-4 text-sm font-medium text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface-secondary)] disabled:cursor-not-allowed disabled:opacity-60">
        {busy === 'refresh' ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
        {t('Refresh')}
      </button>
    </div>
  )

  if (!state) {
    return (
      <div className="mx-auto w-full max-w-4xl">
        {header}
        <p role="alert" className="rounded-[16px] border border-dashed border-[var(--color-border)] p-8 text-center text-sm text-[var(--color-text-secondary)]">{t('Could not load the inbox. Try again in a minute.')}</p>
      </div>
    )
  }

  const list = state.items.filter((i) => (filter === 'done' ? i.status === 'done' : filter === 'mine' ? i.status === 'open' && i.assignedTo === state.meId : i.status === 'open'))
  const tabs: Array<[Filter, string, number]> = [['open', t('Open'), state.counts.open], ['mine', t('Assigned to me'), state.counts.mine], ['done', t('Done'), state.counts.done]]

  const card = (i: InboxEntry) => (
    <li key={i.id} className="rounded-[16px] border border-[var(--color-border)] bg-[var(--color-surface)] p-4" data-qa="inbox-item">
      <div className="flex items-start gap-3">
        <PlatformTile platform={i.platform} className="h-9 w-9 rounded-xl" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-sm font-semibold text-[var(--color-text-primary)]" dir="auto">{i.author || t('Someone')}</span>
            <span className="text-xs text-[var(--color-text-muted)]">{when(i.postedAt)}</span>
            {i.hidden && <span className="rounded-md border border-[var(--color-border)] px-1.5 py-0.5 text-[10px] text-[var(--color-text-muted)]">{t('Hidden')}</span>}
          </div>
          <p className="mt-1 whitespace-pre-wrap break-words text-sm text-[var(--color-text-primary)]" dir="auto">{i.text}</p>
          {i.postTitle && <p className="mt-1 truncate text-xs text-[var(--color-text-muted)]">{t('On')}: {i.postTitle}</p>}
          {i.replyText && (
            <div className="mt-3 rounded-xl bg-[var(--color-surface-secondary)] px-3 py-2 text-sm" dir="auto">
              <p className="text-[11px] font-medium text-[var(--color-text-secondary)]">{t('Your reply')} · {when(i.repliedAt)}</p>
              <p className="mt-0.5 whitespace-pre-wrap break-words text-[var(--color-text-primary)]">{i.replyText}</p>
            </div>
          )}
        </div>
      </div>

      {state.canReply && (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--color-border)] pt-3">
          <label className="flex items-center gap-2 text-xs text-[var(--color-text-secondary)]">
            <span>{t('Assigned to')}</span>
            <select
              value={i.assignedTo ?? ''}
              onChange={(e) => void run(`a${i.id}`, () => assignInboxItem(workspaceId, i.id, e.target.value || null))}
              disabled={busy === `a${i.id}`}
              aria-label={t('Assign this comment')}
              className="h-8 max-w-[11rem] cursor-pointer rounded-full border border-[var(--color-border)] bg-[var(--color-page)] px-2 text-xs text-[var(--color-text-primary)]"
            >
              <option value="">{t('Nobody')}</option>
              {state.assignees.map((a) => <option key={a.userId} value={a.userId}>{a.userId === state.meId ? `${a.name} (${t('me')})` : a.name}</option>)}
            </select>
          </label>
          <span className="flex-1" />
          {!i.repliedAt && (
            <button type="button" onClick={() => { setReplyOpen(replyOpen === i.id ? null : i.id); setDraft('') }} className="flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--color-primary)]/40 bg-[var(--color-primary)]/10 px-3 text-xs font-semibold text-[var(--color-primary)]" data-qa="inbox-reply-open">
              <MessageCircle className="h-3.5 w-3.5" />{t('Reply')}
            </button>
          )}
          {['instagram', 'facebook', 'youtube', 'tiktok'].includes(i.platform) && (
            <button type="button" onClick={() => void run(`h${i.id}`, () => hideInboxItem(workspaceId, i.id, !i.hidden))} disabled={busy === `h${i.id}`} className="flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--color-border)] px-3 text-xs font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] disabled:opacity-60">
              <EyeOff className="h-3.5 w-3.5" />{i.hidden ? t('Unhide') : t('Hide')}
            </button>
          )}
          {['instagram', 'facebook', 'youtube', 'tiktok', 'threads', 'bluesky', 'x'].includes(i.platform) && (
            <button type="button" onClick={() => void run(`l${i.id}`, async () => { const on = !marks.liked.has(i.id); await likeInboxItem(workspaceId, i.id, on); toggleMark('liked', i.id) })} disabled={busy === `l${i.id}`} className="flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--color-border)] px-3 text-xs font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] disabled:opacity-60" data-qa="inbox-like">
              <Heart className="h-3.5 w-3.5" />{marks.liked.has(i.id) ? t('Unlike') : t('Like')}
            </button>
          )}
          {['instagram', 'facebook', 'youtube', 'tiktok', 'threads', 'bluesky'].includes(i.platform) && i.platformPostId && (
            <button type="button" onClick={() => void run(`p${i.id}`, async () => { const on = !marks.pinned.has(i.id); await pinInboxItem(workspaceId, i.id, on); toggleMark('pinned', i.id) })} disabled={busy === `p${i.id}`} className="flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--color-border)] px-3 text-xs font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] disabled:opacity-60" data-qa="inbox-pin">
              <Pin className="h-3.5 w-3.5" />{marks.pinned.has(i.id) ? t('Unpin') : t('Pin')}
            </button>
          )}
          {['instagram', 'facebook', 'youtube', 'linkedin', 'tiktok'].includes(i.platform) && (
            <button type="button" onClick={() => { if (window.confirm(t('Delete this comment from the platform? This cannot be undone.'))) void run(`d${i.id}`, () => deleteInboxItem(workspaceId, i.id)) }} disabled={busy === `d${i.id}`} className="flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--color-border)] px-3 text-xs font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] disabled:opacity-60" data-qa="inbox-delete">
              <Trash2 className="h-3.5 w-3.5" />{t('Delete')}
            </button>
          )}
          <button type="button" onClick={() => void run(`s${i.id}`, () => setInboxStatus(workspaceId, i.id, i.status === 'done' ? 'open' : 'done'))} disabled={busy === `s${i.id}`} className="flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--color-border)] px-3 text-xs font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] disabled:opacity-60" data-qa="inbox-toggle-done">
            {i.status === 'done' ? <><Undo2 className="h-3.5 w-3.5" />{t('Reopen')}</> : <><Check className="h-3.5 w-3.5" />{t('Mark done')}</>}
          </button>
        </div>
      )}

      {replyOpen === i.id && (
        <div className="mt-3">
          <textarea value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={1500} rows={3} dir="auto" placeholder={t('Write your reply. It is posted publicly from the connected account.')} className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-page)] px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]" data-qa="inbox-reply-text" />
          <div className="mt-2 flex justify-end gap-2">
            <button type="button" onClick={() => setReplyOpen(null)} className="h-9 cursor-pointer rounded-full border border-[var(--color-border)] px-4 text-sm text-[var(--color-text-secondary)]">{t('Cancel')}</button>
            <button type="button" disabled={!draft.trim() || busy === `r${i.id}`} onClick={() => void run(`r${i.id}`, async () => { await replyInboxItem(workspaceId, i.id, draft); setReplyOpen(null); setDraft('') })} className="flex h-9 cursor-pointer items-center gap-2 rounded-full bg-[var(--color-primary)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50" data-qa="inbox-reply-send">
              {busy === `r${i.id}` ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4 rtl:-scale-x-100" />}{t('Send reply')}
            </button>
          </div>
        </div>
      )}
      {i.assignedTo && !state.canReply && <p className="mt-2 text-xs text-[var(--color-text-muted)]">{t('Assigned to')} {nameOf(i.assignedTo)}</p>}
    </li>
  )

  return (
    <div className="mx-auto w-full max-w-4xl">
      {header}
      <div role="tablist" aria-label={t('Inbox')} className="mb-4 inline-flex rounded-full border border-[var(--color-border)] p-1">
        {([['comments', t('Comments')], ['messages', t('Messages')], ['automation', t('Automatic replies')]] as const).map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} type="button" onClick={() => setTab(k)} data-qa={`inbox-tab-${k}`} className={`h-8 cursor-pointer rounded-full px-4 text-sm font-medium transition-colors ${tab === k ? 'bg-[var(--color-primary)] text-white' : 'text-[var(--color-text-secondary)]'}`}>{label}</button>
        ))}
      </div>
      {tab === 'automation' ? <AutomationPanel workspaceId={workspaceId} canEdit={state.canReply} /> : tab === 'messages' ? <DmPanel workspaceId={workspaceId} /> : <>
      <p className="mb-3 text-xs text-[var(--color-text-muted)]" data-qa="inbox-covered">
        {state.syncedAt ? `${t('Last updated')} ${new Date(state.syncedAt).toLocaleTimeString(lang === 'ar' ? 'ar-EG' : 'en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}. ` : ''}
        {t('Shows comments on the latest Instagram, Facebook, YouTube, LinkedIn Page and TikTok posts of the connected accounts, in the last 30 days.')}
        {state.coverage ? ` ${t('Checked now')}: ${state.coverage.posts} ${t('posts')}.` : ''}
      </p>
      {state.notice && <p role="status" className="mb-4 rounded-xl border border-[var(--color-warning,#d97706)]/40 bg-[var(--color-warning,#d97706)]/10 px-4 py-3 text-sm text-[var(--color-text-primary)]">{state.notice}</p>}
      <div role="tablist" className="mb-4 flex gap-2 overflow-x-auto">
        {tabs.map(([k, label, n]) => (
          <button key={k} role="tab" aria-selected={filter === k} type="button" onClick={() => setFilter(k)} className={`flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors ${filter === k ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]' : 'border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]'}`}>
            {label}<span className="tabular-nums text-xs opacity-80">{n}</span>
          </button>
        ))}
      </div>
      {list.length === 0 ? (
        <div className="rounded-[16px] border border-dashed border-[var(--color-border)] p-10 text-center" data-qa="inbox-empty">
          <Inbox className="mx-auto h-8 w-8 text-[var(--color-text-muted)]" />
          <p className="mt-3 text-base font-semibold text-[var(--color-text-primary)]">{state.items.length === 0 ? t('No comments yet') : filter === 'done' ? t('Nothing marked done yet') : t('You are all caught up')}</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-[var(--color-text-secondary)]">{state.items.length === 0 ? t('When people comment on posts you published from MarketOS, they show up here so your team can answer.') : ''}</p>
          {state.items.length === 0 && <Link href={`/workspace/${workspaceId}/connect`} className="mt-5 inline-flex h-10 items-center rounded-full border border-[var(--color-border)] px-5 text-sm font-medium text-[var(--color-text-primary)]">{t('Manage channels')}</Link>}
        </div>
      ) : (
        <ul className="space-y-3" data-qa="inbox-list">{list.map(card)}</ul>
      )}
      {err && <p role="alert" className="mt-3 text-sm text-[var(--color-danger)]" data-qa="inbox-error">{err}</p>}
      </>}
    </div>
  )
}
