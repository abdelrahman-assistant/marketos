'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Check, CheckCheck, EyeOff, Filter, Heart, Inbox, Loader2, MessageCircle, MessageSquare, Pin, RefreshCw, Send, Trash2, Zap } from 'lucide-react'
import { AutomationPanel } from './AutomationPanel'
import { PlatformTile, PLATFORM_BRANDS } from '@/components/platform-icons'
import { useI18n } from '@/components/I18nProvider'
import { LocalTime } from '@/components/ui/LocalTime'
import { useConfirm } from '@/components/ui/ConfirmProvider'
import {
  assignInboxItem, deleteInboxItem, getDmInbox, getInbox, hideInboxItem, likeInboxItem, markInboxRead, pinInboxItem, privateReplyInboxItem,
  replyInboxItem, sendDmReply, setInboxStatus, type DmInbox, type InboxEntry, type InboxState,
} from '@/lib/actions/inbox'

type Status = 'open' | 'progress' | 'done'
type Kind = 'all' | 'comment' | 'message'
type Row = {
  key: string
  kind: 'comment' | 'message'
  platform: string
  author: string
  text: string
  at: string | null
  unread: boolean
  comment?: InboxEntry
  dm?: { id: string; withId: string | null; messages: Array<{ id: string; text: string; at: string | null; mine: boolean }> }
}

const NAMES: Record<string, string> = { instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', linkedin: 'LinkedIn', x: 'X', threads: 'Threads', youtube: 'YouTube', bluesky: 'Bluesky', telegram: 'Telegram' }
const STYLE = `
@keyframes mos-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.mos-in{animation:mos-in .35s ease both}
@keyframes mos-fade{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
.mos-fade{animation:mos-fade .22s ease both}
.mos-row{transition:background-color .16s ease,border-color .16s ease}
.mos-row-actions{opacity:0;transition:opacity .16s ease,transform .16s ease;transform:translateY(-50%) scale(.96)}
.group:hover .mos-row-actions,.group:focus-within .mos-row-actions{opacity:1;transform:translateY(-50%) scale(1)}
@media (prefers-reduced-motion:reduce){.mos-in,.mos-fade{animation:none}.mos-row-actions{transition:none}}
`
const LIMITS: Record<string, string> = {
  instagram: 'Instagram: you can reply, like, pin, hide and delete comments. A private message is possible within 7 days of the comment.',
  facebook: 'Facebook: you can reply, like, pin, hide and delete comments. Facebook does not always share the commenter name.',
  tiktok: 'TikTok: you can reply, like, pin and hide. Delete works only for comments written by your own account. The channel must be reconnected once to allow comments.',
  youtube: 'YouTube: you can reply, like, pin, hide and delete comments.',
  linkedin: 'LinkedIn: you can read, reply to and delete comments. Hide, like and pin are not available.',
}
const HUES = [215, 265, 330, 25, 150, 190]
/** One tap sends the emoji as a public reply under the comment. */
const QUICK_EMOJI = ['👍', '❤️', '🙏', '😂', '🎉', '👏']
const hueOf = (s: string) => HUES[[...s].reduce((n, c) => n + c.charCodeAt(0), 0) % HUES.length]

function Avatar({ name, platform, size = 44 }: { name: string; platform: string; size?: number }) {
  const ch = ([...(name.replace(/^@/, '').trim() || '?')][0] ?? '?').toUpperCase()
  const h = hueOf(name)
  return (
    <span className="relative inline-flex shrink-0" style={{ width: size, height: size }}>
      <span className="flex h-full w-full items-center justify-center rounded-full text-base font-semibold text-white" style={{ background: `linear-gradient(135deg, hsl(${h} 70% 55%), hsl(${(h + 40) % 360} 70% 42%))` }}>{ch}</span>
      <span className="absolute -bottom-0.5 -end-0.5 overflow-hidden rounded-md ring-2 ring-[var(--color-surface)]"><PlatformTile platform={platform} className="h-5 w-5 rounded-md" /></span>
    </span>
  )
}

export function InboxView({ workspaceId, initial }: { workspaceId: string; initial: InboxState | null }) {
  const { t, lang } = useI18n()
  const { confirm } = useConfirm()
  const loc = lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en'
  const [state, setState] = useState<InboxState | null>(initial)
  const [dm, setDm] = useState<DmInbox | null>(null)
  const [view, setView] = useState<'inbox' | 'automation'>('inbox')
  const [kind, setKind] = useState<Kind>('all')
  const [plat, setPlat] = useState('')
  const [stat, setStat] = useState<'' | Status | 'mine'>('')
  const [sel, setSel] = useState<string | null>(null)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [err, setErr] = useState('')
  const [draft, setDraft] = useState('')
  const [mode, setMode] = useState<'public' | 'private'>('public')
  const [limit, setLimit] = useState(30)
  const [now] = useState(() => Date.now())

  useEffect(() => {
    let live = true
    getDmInbox(workspaceId).then((d) => { if (live) setDm(d) }).catch(() => {})
    return () => { live = false }
  }, [workspaceId])

  const rtf = useMemo(() => new Intl.RelativeTimeFormat(loc, { numeric: 'auto', style: 'short' }), [loc])
  const ago = (iso: string | null) => {
    if (!iso) return ''
    const s = Math.round((Date.parse(iso) - now) / 1000)
    const a = Math.abs(s)
    if (a < 3600) return rtf.format(Math.round(s / 60), 'minute')
    if (a < 86400) return rtf.format(Math.round(s / 3600), 'hour')
    if (a < 86400 * 45) return rtf.format(Math.round(s / 86400), 'day')
    return new Date(iso).toLocaleDateString(loc, { day: 'numeric', month: 'short', year: 'numeric' })
  }
  const clock = (iso: string | null) => (iso ? new Date(iso).toLocaleString(loc, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '')

  const reload = useCallback(async (refresh = false) => {
    setBusy(refresh ? 'refresh' : 'reload')
    setErr('')
    try {
      const [s, d] = await Promise.all([getInbox(workspaceId, { refresh }), getDmInbox(workspaceId, refresh).catch(() => null)])
      setState(s)
      if (d) setDm(d)
    } catch {
      setErr(t('Could not load the inbox. Try again in a minute.'))
    }
    setBusy(null)
  }, [workspaceId, t])

  const run = async (key: string, fn: () => Promise<unknown>, after: 'comments' | 'dm' = 'comments') => {
    setBusy(key)
    setErr('')
    try {
      const r = await fn()
      if (r && typeof r === 'object' && typeof (r as { error?: unknown }).error === 'string') throw new Error((r as { error: string }).error)
      if (after === 'dm') setDm(await getDmInbox(workspaceId, true))
      else setState(await getInbox(workspaceId))
    } catch (e) {
      setErr(e instanceof Error && e.message && !/^An error occurred/i.test(e.message) ? e.message : t('That did not work. Try again.'))
    }
    setBusy(null)
  }

  const nf = new Intl.NumberFormat(loc)
  const nf0 = nf
  const rows: Row[] = useMemo(() => {
    const out: Row[] = (state?.items ?? []).map((i) => ({ key: `c:${i.id}`, kind: 'comment', platform: i.platform, author: i.author || t(`${PLATFORM_BRANDS[i.platform]?.label ?? i.platform} user (name not shared)`), text: i.replyText && i.repliedAt ? i.replyText : i.text, at: i.repliedAt && i.replyText ? i.repliedAt : i.postedAt, unread: i.unread, comment: i }))
    for (const ch of dm?.channels ?? []) {
      for (const c of ch.conversations) {
        const last = c.messages[c.messages.length - 1]
        out.push({ key: `m:${ch.platform}:${c.id}`, kind: 'message', platform: ch.platform, author: c.with, text: last ? `${last.mine ? `${t('You')}: ` : ''}${last.text}` : '', at: last?.at ?? null, unread: c.unread > 0, dm: { id: c.id, withId: c.withId, messages: c.messages } })
      }
    }
    return out.sort((a, b) => (b.at ? Date.parse(b.at) : 0) - (a.at ? Date.parse(a.at) : 0))
  }, [state, dm, t])

  const meId = state?.meId
  const baseKind = (r: Row) => kind === 'all' || r.kind === kind
  const basePlat = (r: Row) => !plat || r.platform === plat
  const baseStat = (r: Row) => !stat || (r.kind === 'comment' && (stat === 'mine' ? r.comment?.assignedTo === meId && r.comment?.status !== 'done' : r.comment?.status === stat))
  const list = rows.filter((r) => baseKind(r) && basePlat(r) && baseStat(r))
  const cnt = {
    all: rows.filter((r) => basePlat(r) && baseStat(r)).length,
    comment: rows.filter((r) => r.kind === 'comment' && basePlat(r) && baseStat(r)).length,
    message: rows.filter((r) => r.kind === 'message' && basePlat(r) && baseStat(r)).length,
  }
  const platforms = [...new Set(rows.map((r) => r.platform))].sort()
  const byPlat = (p: string) => rows.filter((r) => r.platform === p && baseKind(r) && baseStat(r)).length
  const comments = rows.filter((r) => r.kind === 'comment')
  const byStat = (s: Status) => comments.filter((r) => r.comment?.status === s && baseKind(r) && basePlat(r)).length
  const mineN = comments.filter((r) => r.comment?.assignedTo === meId && r.comment?.status !== 'done').length
  const unreadN = rows.filter((r) => r.unread).length
  const lastAt = rows.reduce<string | null>((m, r) => (r.at && (!m || Date.parse(r.at) > Date.parse(m)) ? r.at : m), null)

  const current = list.find((r) => r.key === sel) ?? (sel === null ? null : null)
  const shown = current ?? list[0] ?? null // desktop shows the first item until one is chosen
  const canReply = !!state?.canReply

  const pick = (r: Row) => {
    setSel(r.key); setDraft(''); setMode('public'); setErr('')
    if (r.kind === 'comment' && r.unread && r.comment) {
      const id = r.comment.id
      setState((s) => (s ? { ...s, items: s.items.map((i) => (i.id === id ? { ...i, unread: false } : i)), counts: { ...s.counts, unread: Math.max(0, s.counts.unread - 1) } } : s))
      void markInboxRead(workspaceId, [id]).catch(() => {})
    }
  }
  const markAll = () => run('markall', () => markInboxRead(workspaceId, 'all'))


  const statusLabel = (s: Status) => (s === 'open' ? t('New') : s === 'progress' ? t('In progress') : t('Resolved'))
  const dot = (c: string) => <span className="h-2.5 w-2.5 rounded-full" style={{ background: c }} />
  const statColor: Record<Status, string> = { open: '#ef4444', progress: '#3b82f6', done: '#22c55e' }

  const fbtn = (active: boolean, onClick: () => void, left: React.ReactNode, label: string, n: number, qa?: string) => (
    <button type="button" onClick={onClick} aria-pressed={active} data-qa={qa} className={`flex h-10 w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 text-sm transition-colors ${active ? 'bg-[var(--color-primary)]/12 font-semibold text-[var(--color-primary)]' : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]'}`}>
      {left}<span className="flex-1 truncate text-start">{label}</span><span className={`min-w-[1.75rem] rounded-full px-2 py-0.5 text-center text-xs tabular-nums ${active ? 'bg-[var(--color-primary)]/15' : 'bg-[var(--color-surface-secondary)]'}`}>{new Intl.NumberFormat(loc).format(n)}</span>
    </button>
  )
  const heading = (s: string) => <p className="mb-1 mt-4 px-3 text-[11px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">{s}</p>

  const header = (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-4">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 text-white shadow-md"><Inbox className="h-7 w-7" /></span>
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">{t('Inbox')}</h1>
          <p className="text-sm text-[var(--color-text-secondary)]">{t('Comments and messages from your channels, in one place')}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div role="tablist" aria-label={t('Inbox')} className="inline-flex rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] p-1">
          {([['inbox', t('Inbox')], ['automation', t('Automatic replies')]] as const).map(([k, label]) => (
            <button key={k} role="tab" aria-selected={view === k} type="button" onClick={() => setView(k)} data-qa={`inbox-tab-${k === 'inbox' ? 'comments' : 'automation'}`} className={`h-9 cursor-pointer rounded-full px-4 text-sm font-medium transition-colors ${view === k ? 'bg-[var(--color-primary)] text-white' : 'text-[var(--color-text-secondary)]'}`}>{label}</button>
          ))}
        </div>
        <button type="button" onClick={() => void reload(true)} disabled={busy === 'refresh'} data-qa="inbox-refresh" className="flex h-10 cursor-pointer items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-4 text-sm font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-surface-secondary)] disabled:opacity-60">
          {busy === 'refresh' ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}{t('Refresh')}
        </button>
        <button type="button" onClick={() => void markAll()} disabled={busy === 'markall' || unreadN === 0} data-qa="inbox-mark-all" className="flex h-10 cursor-pointer items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-4 text-sm font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-surface-secondary)] disabled:cursor-not-allowed disabled:opacity-50">
          <CheckCheck className="h-4 w-4 text-[var(--color-primary)]" />{t('Mark all as read')}
        </button>
      </div>
    </div>
  )

  if (!state) {
    return (
      <div className="w-full">
        {header}
        <p role="alert" className="rounded-[16px] border border-dashed border-[var(--color-border)] p-8 text-center text-sm text-[var(--color-text-secondary)]">{t('Could not load the inbox. Try again in a minute.')}</p>
      </div>
    )
  }
  if (view === 'automation') return <div className="w-full">{header}<AutomationPanel workspaceId={workspaceId} canEdit={canReply} /></div>

  const stats = [
    { label: t('Total'), value: nf.format(rows.length), icon: MessageSquare, c: '59,130,246' },
    { label: t('Comments'), value: nf.format(comments.length), icon: MessageCircle, c: '16,185,129' },
    { label: t('Messages'), value: nf.format(rows.length - comments.length), icon: Send, c: '168,85,247' },
    { label: t('Last activity'), value: lastAt ? ago(lastAt) : '-', icon: Zap, c: '245,158,11' },
  ]

  const c = shown?.comment
  const thread = shown && (
    <section key={shown.key} className="mos-fade flex min-h-[28rem] min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]" data-qa="inbox-thread">
      <div className="flex flex-wrap items-center gap-3 border-b border-[var(--color-border)] p-4">
        <button type="button" onClick={() => setSel(null)} aria-label={t('Back')} className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--color-border)] lg:hidden"><ArrowLeft className="h-4 w-4 rtl:rotate-180" /></button>
        <Avatar name={shown.author} platform={shown.platform} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-semibold text-[var(--color-text-primary)]" dir="auto">{shown.author}</p>
          <p className="truncate text-xs text-[var(--color-text-muted)]">{NAMES[shown.platform] ?? shown.platform}{c?.postTitle ? ` · ${c.postTitle}` : ''}</p>
        </div>
        {c && canReply && (
          <div className="flex flex-wrap items-center gap-1.5">
            <select value={c.status} onChange={(e) => void run(`s${c.id}`, () => setInboxStatus(workspaceId, c.id, e.target.value as Status))} disabled={busy === `s${c.id}`} aria-label={t('Status')} data-qa="inbox-status" className="h-9 cursor-pointer rounded-full border border-[var(--color-border)] bg-[var(--color-page)] px-3 text-xs font-medium text-[var(--color-text-primary)]">
              {(['open', 'progress', 'done'] as Status[]).map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
            </select>
            <select value={c.assignedTo ?? ''} onChange={(e) => void run(`a${c.id}`, () => assignInboxItem(workspaceId, c.id, e.target.value || null))} disabled={busy === `a${c.id}`} aria-label={t('Assign this comment')} className="h-9 max-w-[9rem] cursor-pointer rounded-full border border-[var(--color-border)] bg-[var(--color-page)] px-3 text-xs text-[var(--color-text-primary)]">
              <option value="">{t('Nobody')}</option>
              {state.assignees.map((a) => <option key={a.userId} value={a.userId}>{a.userId === state.meId ? `${a.name} (${t('me')})` : a.name}</option>)}
            </select>
            {['instagram', 'facebook', 'youtube', 'tiktok'].includes(c.platform) && <IconBtn label={c.hidden ? t('Unhide') : t('Hide')} onClick={() => void run(`h${c.id}`, () => hideInboxItem(workspaceId, c.id, !c.hidden))}><EyeOff className="h-4 w-4" /></IconBtn>}
            {['instagram', 'facebook', 'youtube', 'tiktok', 'threads', 'bluesky', 'x'].includes(c.platform) && <IconBtn label={c.liked ? t('Unlike') : t('Like')} qa="inbox-like" on={c.liked} onClick={() => void run(`l${c.id}`, async () => { const r = await likeInboxItem(workspaceId, c.id, !c.liked); if ('error' in r) return r})}><Heart className="h-4 w-4" /></IconBtn>}
            {['instagram', 'facebook', 'youtube', 'tiktok', 'threads', 'bluesky'].includes(c.platform) && c.platformPostId && <IconBtn label={c.pinned ? t('Unpin') : t('Pin')} qa="inbox-pin" on={c.pinned} onClick={() => void run(`p${c.id}`, async () => { const r = await pinInboxItem(workspaceId, c.id, !c.pinned); if ('error' in r) return r})}><Pin className="h-4 w-4" /></IconBtn>}
            {['instagram', 'facebook', 'youtube', 'linkedin', 'tiktok'].includes(c.platform) && <IconBtn label={t('Delete')} qa="inbox-delete" onClick={() => { void (async () => { const ok = await confirm({ title: t('Delete this comment?'), message: t('Delete this comment from the platform? This cannot be undone.'), confirmLabel: t('Delete'), tone: 'danger' }); if (!ok) return; void run(`d${c.id}`, async () => { const r = await deleteInboxItem(workspaceId, c.id); if ('error' in r) return r; setSel(null) }) })() }}><Trash2 className="h-4 w-4" /></IconBtn>}
          </div>
        )}
      </div>
      <div className="min-h-[10rem] flex-1 space-y-3 overflow-y-auto p-4" data-qa="inbox-bubbles">
        {c && (
          <>
            <div className="flex items-end gap-2">
              <Avatar name={shown.author} platform={shown.platform} size={32} />
              <div className="max-w-[85%]">
                <p className="whitespace-pre-wrap break-words rounded-2xl rounded-es-md bg-[var(--color-surface-secondary)] px-4 py-2.5 text-sm text-[var(--color-text-primary)]" dir="auto">{c.text}</p>
                <p className="mt-1 text-[11px] text-[var(--color-text-muted)]">{clock(c.postedAt)}{c.hidden ? ` · ${t('Hidden')}` : ''}</p>
              </div>
            </div>
            {c.replyText && (
              <div className="flex justify-end">
                <div className="max-w-[85%]">
                  <p className="whitespace-pre-wrap break-words rounded-2xl rounded-ee-md bg-[var(--color-primary)] px-4 py-2.5 text-sm text-white" dir="auto">{c.replyText}</p>
                  <p className="mt-1 text-end text-[11px] text-[var(--color-text-muted)]">{t('Your reply')} · {clock(c.repliedAt)}</p>
                </div>
              </div>
            )}
          </>
        )}
        {shown.dm?.messages.map((m) => (
          <div key={m.id || `${m.at}${m.text}`} className={`flex ${m.mine ? 'justify-end' : 'items-end gap-2'}`}>
            {!m.mine && <Avatar name={shown.author} platform={shown.platform} size={32} />}
            <div className="max-w-[85%]">
              <p className={`whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-sm ${m.mine ? 'rounded-ee-md bg-[var(--color-primary)] text-white' : 'rounded-es-md bg-[var(--color-surface-secondary)] text-[var(--color-text-primary)]'}`} dir="auto">{m.text}</p>
              <p className={`mt-1 text-[11px] text-[var(--color-text-muted)] ${m.mine ? 'text-end' : ''}`}>{clock(m.at)}</p>
            </div>
          </div>
        ))}
      </div>
      {c && LIMITS[c.platform] && <p className="border-t border-[var(--color-border)] px-4 py-2.5 text-[11px] leading-relaxed text-[var(--color-text-muted)]" data-qa="inbox-limits">{t(LIMITS[c.platform])}</p>}
      {canReply && ((c && !c.repliedAt) || shown.dm) && (
        <div className="border-t border-[var(--color-border)] p-3">
          {c && (
            <div className="mb-2 flex gap-1" role="tablist">
              <button type="button" role="tab" aria-selected={mode === 'public'} onClick={() => setMode('public')} data-qa="inbox-mode-public" className={`flex h-9 cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-medium ${mode === 'public' ? 'bg-[var(--color-primary)]/12 text-[var(--color-primary)]' : 'text-[var(--color-text-secondary)]'}`}><MessageCircle className="h-4 w-4" />{t('Reply')}</button>
              {c.canPrivateReply && <button type="button" role="tab" aria-selected={mode === 'private'} onClick={() => setMode('private')} data-qa="inbox-mode-private" className={`flex h-9 cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-medium ${mode === 'private' ? 'bg-[var(--color-primary)]/12 text-[var(--color-primary)]' : 'text-[var(--color-text-secondary)]'}`}><Send className="h-4 w-4 rtl:-scale-x-100" />{t('Private message')}</button>}
            </div>
          )}
          {c && mode === 'public' && !c.repliedAt && (
            <div className="mb-2" data-qa="inbox-emoji-strip">
              <p className="mb-1 text-[11px] text-[var(--color-text-muted)]">{t('One tap posts the emoji as a public reply')}</p>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_EMOJI.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    data-qa="inbox-emoji"
                    disabled={!!busy}
                    aria-label={`${t('Reply with')} ${emoji}`}
                    title={`${t('Reply with')} ${emoji}`}
                    onClick={() => {
                      if (!c || busy) return
                      void run('send', async () => {
                        const res = await replyInboxItem(workspaceId, c.id, emoji)
                        if (res && typeof res === 'object' && 'error' in res) return res
                      })
                    }}
                    className="flex h-9 min-w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-page)] px-2 text-lg leading-none transition-transform duration-150 hover:scale-105 hover:border-[var(--color-primary)]/50 hover:bg-[var(--color-surface-secondary)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          )}
          <textarea value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={c ? (mode === 'private' ? 1000 : 1500) : shown.platform === 'bluesky' ? 1000 : 2000} rows={3} dir="auto" placeholder={c ? (mode === 'private' ? t('Write a private message to this person') : t('Write your reply. It is posted publicly from the connected account.')) : t('Write a message')} className="w-full resize-none rounded-xl border border-[var(--color-border)] bg-[var(--color-page)] px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]" data-qa="inbox-reply-text" />
          <div className="mt-2 flex items-center justify-between gap-3">
            <span className="min-w-0 flex-1 text-xs text-[var(--color-text-muted)]">
              {c && mode === 'private' ? t('Instagram allows a private reply within 7 days of the comment.') : shown.dm && shown.platform === 'instagram' ? t('Instagram only lets you reply within 24 hours of their message.') : ''}
            </span>
            <button type="button" disabled={!draft.trim() || !!busy?.startsWith('send')} data-qa="inbox-reply-send" className="flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-full bg-[var(--color-primary)] px-5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
              onClick={() => {
                const text = draft
                if (c) void run('send', async () => { const r = mode === 'private' ? await privateReplyInboxItem(workspaceId, c.id, text) : await replyInboxItem(workspaceId, c.id, text); if (r && typeof r === 'object' && 'error' in r) return r; setDraft(''); setMode('public') })
                else if (shown.dm) void run('send', async () => { const r = await sendDmReply(workspaceId, shown.platform, shown.dm!.id, shown.dm!.withId, text); if (r && typeof r === 'object' && 'error' in r) return r; setDraft('') }, 'dm')
              }}>
              {busy === 'send' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4 rtl:-scale-x-100" />}{t('Send')}
            </button>
          </div>
        </div>
      )}
      {c?.repliedAt && <p className="border-t border-[var(--color-border)] px-4 py-3 text-xs text-[var(--color-text-muted)]"><Check className="me-1 inline h-3.5 w-3.5" />{t('You already replied to this comment.')}</p>}
      {err && <p role="alert" className="border-t border-[var(--color-border)] px-4 py-3 text-sm text-[var(--color-danger)]" data-qa="inbox-error">{err}</p>}
    </section>
  )

  const filters = (
    <aside className="w-full shrink-0 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3 lg:w-60" data-qa="inbox-filters">
      <div className="flex items-center justify-between px-3 py-2">
        <span className="flex items-center gap-2 text-sm font-semibold text-[var(--color-text-primary)]"><Filter className="h-4 w-4" />{t('Filters')}</span>
        <button type="button" onClick={() => { setKind('all'); setPlat(''); setStat('') }} className="cursor-pointer text-xs font-medium text-[var(--color-primary)]">{t('Clear all')}</button>
      </div>
      {fbtn(kind === 'all', () => setKind('all'), <Inbox className="h-4 w-4" />, t('All'), cnt.all, 'inbox-kind-all')}
      {fbtn(kind === 'comment', () => setKind('comment'), <MessageCircle className="h-4 w-4" />, t('Comments'), cnt.comment, 'inbox-kind-comment')}
      {fbtn(kind === 'message', () => setKind('message'), <Send className="h-4 w-4 rtl:-scale-x-100" />, t('Messages'), cnt.message, 'inbox-kind-message')}
      {platforms.length > 0 && heading(t('By platform'))}
      {platforms.map((p) => fbtn(plat === p, () => setPlat(plat === p ? '' : p), <PlatformTile platform={p} className="h-5 w-5 rounded-md" />, NAMES[p] ?? p, byPlat(p), `inbox-plat-${p}`))}
      {heading(t('By status'))}
      {(['open', 'progress', 'done'] as Status[]).map((s) => fbtn(stat === s, () => setStat(stat === s ? '' : s), dot(statColor[s]), statusLabel(s), byStat(s), `inbox-stat-${s}`))}
      {fbtn(stat === 'mine', () => setStat(stat === 'mine' ? '' : 'mine'), dot('#a855f7'), t('Assigned to me'), mineN, 'inbox-stat-mine')}
    </aside>
  )

  const listPane = (
    <section className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]" data-qa="inbox-list">
      {list.length === 0 ? (
        <div className="p-10 text-center" data-qa="inbox-empty">
          <Inbox className="mx-auto h-8 w-8 text-[var(--color-text-muted)]" />
          <p className="mt-3 text-base font-semibold text-[var(--color-text-primary)]">{rows.length === 0 ? t('No comments yet') : t('Nothing here with these filters')}</p>
          {rows.length === 0 && <p className="mx-auto mt-1 max-w-xs text-sm text-[var(--color-text-secondary)]">{t('When people comment on posts you published from MarketOS, they show up here so your team can answer.')}</p>}
          {rows.length === 0 && <Link href={`/workspace/${workspaceId}/connect`} className="mt-5 inline-flex h-10 items-center rounded-full border border-[var(--color-border)] px-5 text-sm font-medium text-[var(--color-text-primary)]">{t('Manage channels')}</Link>}
        </div>
      ) : (
        <ul className="max-h-[42rem] divide-y divide-[var(--color-border)] overflow-y-auto">
          {list.slice(0, limit).map((r, i) => {
            const c0 = r.comment
            const resolved = c0?.status === 'done'
            const mine = !!c0 && c0.assignedTo === meId && c0.status !== 'done'
            return (
              <li key={r.key} className="mos-in" style={{ animationDelay: `${Math.min(i, 10) * 25}ms` }}>
                <div
                  className={`group mos-row relative flex items-stretch border-s-4 ${
                    shown?.key === r.key
                      ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/8'
                      : `border-transparent hover:bg-[var(--color-surface-secondary)] ${r.unread ? 'bg-[var(--color-primary)]/[0.04]' : ''}`
                  }`}
                  data-state={r.unread ? 'unread' : resolved ? 'resolved' : 'read'}
                >
                  <button
                    type="button"
                    onClick={() => pick(r)}
                    data-qa="inbox-item"
                    aria-current={shown?.key === r.key}
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 ps-4 pe-28 py-3 text-start"
                  >
                    <Avatar name={r.author} platform={r.platform} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className={`truncate text-sm ${resolved ? 'text-[var(--color-text-secondary)]' : 'text-[var(--color-text-primary)]'} ${r.unread ? 'font-bold' : 'font-semibold'}`} dir="auto">{r.author}</span>
                        <span className="flex shrink-0 items-center gap-1 text-[11px] text-[var(--color-text-muted)]">
                          {resolved && <Check className="h-3 w-3 text-[#16a34a]" aria-label={t('Resolved')} data-qa="inbox-resolved" />}
                          {c0?.repliedAt && !resolved && <CheckCheck className="h-3 w-3 text-[var(--color-primary)]" aria-label={t('Replied')} />}
                          {c0?.hidden && <EyeOff className="h-3 w-3" aria-label={t('Hidden')} />}
                          {ago(r.at)}
                        </span>
                      </span>
                      <span className="mt-0.5 flex items-center gap-2">
                        <span className={`line-clamp-1 flex-1 text-sm ${r.unread ? 'text-[var(--color-text-primary)]' : 'text-[var(--color-text-secondary)]'}`} dir="auto">{r.text}</span>
                        {mine && <span className="shrink-0 rounded-full bg-[#a855f7]/12 px-1.5 py-0.5 text-[10px] font-semibold text-[#a855f7]" data-qa="inbox-mine">{t('Mine')}</span>}
                        {r.unread && <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[var(--color-primary)]" aria-label={t('Unread')} data-qa="inbox-unread" />}
                      </span>
                    </span>
                  </button>
                  <div className="mos-row-actions pointer-events-none absolute end-2 top-1/2 flex -translate-y-1/2 items-center gap-1 group-hover:pointer-events-auto group-focus-within:pointer-events-auto">
                    {c0 && canReply && (
                      <>
                        {['instagram', 'facebook', 'youtube', 'tiktok', 'threads', 'bluesky', 'x'].includes(c0.platform) && (
                          <RowAction
                            label={c0.liked ? t('Unlike') : t('Like')}
                            qa="inbox-row-like"
                            active={c0.liked}
                            disabled={busy === `rl${c0.id}`}
                            onClick={() => void run(`rl${c0.id}`, async () => { const res = await likeInboxItem(workspaceId, c0.id, !c0.liked); if (res && typeof res === 'object' && 'error' in res) return res })}
                          >
                            <Heart className={`h-3.5 w-3.5 ${c0.liked ? 'fill-current' : ''}`} />
                          </RowAction>
                        )}
                        <RowAction
                          label={resolved ? t('Reopen') : t('Resolve')}
                          qa="inbox-row-resolve"
                          active={resolved}
                          disabled={busy === `rs${c0.id}`}
                          onClick={() => void run(`rs${c0.id}`, () => setInboxStatus(workspaceId, c0.id, resolved ? 'open' : 'done'))}
                        >
                          <Check className="h-3.5 w-3.5" />
                        </RowAction>
                      </>
                    )}
                    <RowAction label={t('Open')} qa="inbox-row-open" onClick={() => pick(r)}>
                      <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" />
                    </RowAction>
                  </div>
                </div>
              </li>
            )
          })}
          {list.length > limit && (
            <li className="p-3 text-center">
              <button type="button" onClick={() => setLimit((n) => n + 30)} data-qa="inbox-more" className="h-10 cursor-pointer rounded-full border border-[var(--color-border)] px-5 text-sm font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-surface-secondary)]">{t('Show more')} ({nf0.format(list.length - limit)})</button>
            </li>
          )}
        </ul>
      )}
    </section>
  )

  return (
    <div className="w-full">
      <style>{STYLE}</style>
      {header}
      <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4" data-qa="inbox-stats">
        {stats.map((s, i) => (
          <div key={s.label} className="mos-in flex items-center gap-3 rounded-2xl border border-[var(--color-border)] p-3 sm:gap-4 sm:p-4" style={{ background: `linear-gradient(135deg, rgba(${s.c},0.14), rgba(${s.c},0.03))`, animationDelay: `${i * 50}ms` }}>
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-white" style={{ background: `rgb(${s.c})` }}><s.icon className="h-5 w-5" /></span>
            <div className="min-w-0">
              <p className="text-lg font-bold leading-6 text-[var(--color-text-primary)] sm:text-2xl sm:leading-7">{s.value}</p>
              <p className="truncate text-sm text-[var(--color-text-secondary)]">{s.label}</p>
            </div>
          </div>
        ))}
      </div>
      <p className="mb-3 text-xs text-[var(--color-text-muted)]" data-qa="inbox-covered">
        {state.syncedAt ? `${t('Last updated')} ` : ''}{state.syncedAt ? <LocalTime iso={state.syncedAt} lang={lang} /> : null}{state.syncedAt ? ' · ' : ''}
        {t('Shows comments on the latest Instagram, Facebook, YouTube, LinkedIn Page and TikTok posts of the connected accounts, in the last 30 days.')}
        {state.coverage ? ` ${t('Checked now')}: ${state.coverage.posts} ${t('posts')}.` : ''}
        {' '}{t('Direct messages: Instagram, Bluesky and Telegram.')}
      </p>
      {state.notice && <p role="status" className="mb-4 rounded-xl border border-[var(--color-warning,#d97706)]/40 bg-[var(--color-warning,#d97706)]/10 px-4 py-3 text-sm text-[var(--color-text-primary)]">{state.notice}</p>}
      <button type="button" onClick={() => setFiltersOpen((o) => !o)} aria-expanded={filtersOpen} className="mb-3 flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] text-sm font-medium text-[var(--color-text-primary)] lg:hidden" data-qa="inbox-filters-toggle">
        <Filter className="h-4 w-4" />{t('Filters')}
      </button>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-stretch">
        <div className={`${filtersOpen ? 'block' : 'hidden'} lg:block`}>{filters}</div>
        <div className={`${sel !== null && shown ? 'hidden lg:flex' : 'flex'} min-w-0 flex-col lg:w-[22rem] lg:shrink-0 xl:w-[26rem]`}>{listPane}</div>
        {thread && <div className={`${sel === null ? 'hidden lg:flex' : 'flex'} min-w-0 flex-1 flex-col`}>{thread}</div>}
        {!thread && <div className="hidden min-h-[28rem] flex-1 items-center justify-center rounded-2xl border border-dashed border-[var(--color-border)] text-sm text-[var(--color-text-muted)] lg:flex">{t('Select a conversation')}</div>}
      </div>
    </div>
  )
}

function RowAction({ label, onClick, children, active, disabled, qa }: { label: string; onClick: () => void; children: React.ReactNode; active?: boolean; disabled?: boolean; qa?: string }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      data-qa={qa}
      onClick={(e) => { e.stopPropagation(); onClick() }}
      className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border bg-[var(--color-surface)] shadow-xs transition-colors disabled:opacity-50 ${active ? 'border-[var(--color-primary)] text-[var(--color-primary)]' : 'border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]'}`}
    >
      {children}
    </button>
  )
}

function IconBtn({ label, onClick, children, on, qa }: { label: string; onClick: () => void; children: React.ReactNode; on?: boolean; qa?: string }) {
  return (
    <button type="button" onClick={onClick} title={label} aria-label={label} aria-pressed={on} data-qa={qa} className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition-colors ${on ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/12 text-[var(--color-primary)]' : 'border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]'}`}>{children}</button>
  )
}
