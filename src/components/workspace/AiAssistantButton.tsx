'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { Sparkles, Loader2, Send, X, Settings } from 'lucide-react'
import { useI18n } from '@/components/I18nProvider'
import { askAboutContent } from '@/lib/actions/ai'
import { useAiAvailable } from '@/components/post-studio/AiAssist'
import type { WorkspaceRole } from '@/types/roles'

type Turn = { q: string; a: string; mine: boolean; err?: boolean }

/** Header entry point for the AI assistant. Always visible; the panel explains setup when no provider is connected. */
export function AiAssistantButton({ workspaceId, role }: { workspaceId: string; role?: WorkspaceRole | null }) {
  const { t } = useI18n()
  const on = useAiAvailable(workspaceId)
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const [turns, setTurns] = useState<Turn[]>([])
  const [pending, setPending] = useState<string | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const canSetup = role === 'admin' || role === 'manager'

  useEffect(() => {
    if (!open) return
    const down = (e: PointerEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false) }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', down)
    document.addEventListener('keydown', key)
    return () => { document.removeEventListener('pointerdown', down); document.removeEventListener('keydown', key) }
  }, [open])
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }) }, [turns, busy])

  const ask = async () => {
    const text = q.trim()
    if (!text || busy) return
    setBusy(true)
    setPending(text)
    setQ('')
    try {
      const r = await askAboutContent(workspaceId, text)
      if (r.error || !r.answer) throw new Error(r.error || t('AI request failed'))
      setTurns((p) => [...p, { q: text, a: r.answer as string, mine: r.scope === 'mine' }])
    } catch (e) {
      setTurns((p) => [...p, { q: text, a: e instanceof Error ? e.message : t('AI request failed'), mine: false, err: true }])
    } finally { setBusy(false); setPending(null) }
  }

  return (
    <div ref={box} className="relative flex shrink-0 items-center">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        data-qa="ai-assistant-button"
        aria-label={t('AI assistant')}
        title={t('AI assistant')}
        aria-expanded={open}
        className="relative flex h-9 items-center justify-center gap-1.5 rounded-full border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/10 px-3 text-xs font-semibold text-[var(--color-primary)] shadow-xs transition-colors hover:bg-[var(--color-primary)]/15 cursor-pointer"
      >
        <Sparkles className="h-4 w-4" />
        <span className="hidden sm:inline">{t('AI assistant')}</span>
        {on && <span className="absolute -end-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-[var(--color-surface-secondary)] bg-emerald-500" aria-hidden="true" />}
      </button>

      {open && (
        <div
          data-qa="ai-assistant-panel"
          className="fixed inset-x-3 top-[64px] z-50 flex max-h-[min(560px,calc(100dvh-80px))] flex-col overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xl sm:absolute sm:inset-x-auto sm:end-0 sm:top-[calc(100%+8px)] sm:w-[400px]"
        >
          <div className="flex items-center justify-between border-b border-[var(--color-border)] px-4 py-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--color-text-primary)]">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--color-primary)]/10 text-[var(--color-primary)]"><Sparkles className="h-4 w-4" /></span>
              {t('AI assistant')}
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label={t('Close')} className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)]">
              <X className="h-4 w-4" />
            </button>
          </div>

          {!on ? (
            <div className="space-y-3 p-5 text-sm">
              <p className="font-medium text-[var(--color-text-primary)]">{t('The AI assistant is not connected yet.')}</p>
              <p className="text-[var(--color-text-secondary)]">
                {canSetup
                  ? t('Add an AI provider and key in Workspace Settings to turn on title and caption suggestions and questions about your content.')
                  : t('Ask a workspace admin or manager to connect an AI provider.')}
              </p>
              {canSetup && (
                <Link href={`/workspace/${workspaceId}/settings?tab=ai`} onClick={() => setOpen(false)} className="inline-flex h-9 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-3.5 text-xs font-semibold text-white hover:opacity-90">
                  <Settings className="h-3.5 w-3.5" /> {t('Open AI settings')}
                </Link>
              )}
            </div>
          ) : (
            <>
              <div className="min-h-[140px] flex-1 space-y-4 overflow-y-auto p-4">
                {turns.length === 0 && !busy && (
                  <div className="space-y-2 text-sm text-[var(--color-text-secondary)]">
                    <p>{t('Ask about your content. Answers are based on your real posts and counts.')}</p>
                    {[t('How many posts do we have?'), t('How many posts are waiting for review?')].map((s) => (
                      <button key={s} type="button" onClick={() => setQ(s)} className="block w-full cursor-pointer rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-2 text-start text-xs text-[var(--color-text-primary)] hover:bg-[var(--color-surface-hover)]">{s}</button>
                    ))}
                  </div>
                )}
                {turns.map((m, i) => (
                  <div key={i} className="space-y-1.5">
                    <p className="ms-auto w-fit max-w-[85%] rounded-2xl bg-[var(--color-primary)] px-3 py-2 text-sm text-white">{m.q}</p>
                    <p data-qa="ai-assistant-answer" className={`w-fit max-w-[92%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm ${m.err ? 'bg-red-500/10 text-red-500' : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-primary)]'}`}>{m.a}</p>
                    {m.mine && !m.err && <p className="text-[11px] text-[var(--color-text-muted)]">{t('Based on your assigned work only.')}</p>}
                  </div>
                ))}
                {busy && pending && <p className="ms-auto w-fit max-w-[85%] rounded-2xl bg-[var(--color-primary)] px-3 py-2 text-sm text-white">{pending}</p>}
                {busy && <div className="flex items-center gap-2 text-xs text-[var(--color-text-muted)]"><Loader2 className="h-3.5 w-3.5 animate-spin" /> {t('Thinking...')}</div>}
                <div ref={endRef} />
              </div>
              <div className="flex gap-2 border-t border-[var(--color-border)] p-3">
                <input
                  value={q}
                  maxLength={300}
                  onChange={(e) => setQ(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && ask()}
                  placeholder={t('Ask about your content')}
                  className="h-10 min-w-0 flex-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/30 px-3.5 text-sm text-[var(--color-text-primary)] focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20"
                />
                <button type="button" onClick={ask} disabled={busy || !q.trim()} aria-label={t('Ask')} className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-white disabled:opacity-40">
                  <Send className="h-4 w-4 rtl:-scale-x-100" />
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
