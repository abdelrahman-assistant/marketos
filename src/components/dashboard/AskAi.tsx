'use client'

import { useState } from 'react'
import { Sparkles, Loader2, Send } from 'lucide-react'
import { useI18n } from '@/components/I18nProvider'
import { useToast } from '@/components/ui/Toast'
import { askAboutContent } from '@/lib/actions/ai'
import { useAiAvailable } from '@/components/post-studio/AiAssist'

export function AskAi({ workspaceId }: { workspaceId: string }) {
  const { t } = useI18n()
  const { toast } = useToast()
  const on = useAiAvailable(workspaceId)
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const [res, setRes] = useState<{ q: string; a: string; mine: boolean } | null>(null)
  if (!on) return null

  const ask = async () => {
    if (!q.trim() || busy) return
    setBusy(true)
    try {
      const r = await askAboutContent(workspaceId, q)
      if (r.error || !r.answer) throw new Error(r.error || 'AI request failed')
      setRes({ q, a: r.answer, mine: r.scope === 'mine' })
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'AI request failed')
    } finally { setBusy(false) }
  }

  return (
    <section className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5" data-qa="ask-ai">
      <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-[var(--color-text-primary)]">
        <Sparkles className="h-4 w-4 text-[var(--color-primary)]" /> {t('Ask about your content')}
      </h3>
      <div className="flex gap-2">
        <input
          value={q}
          maxLength={300}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && ask()}
          placeholder={t('e.g. How many posts did we publish this month?')}
          className="h-10 flex-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/30 px-3.5 text-sm text-[var(--color-text-primary)] focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20"
        />
        <button type="button" onClick={ask} disabled={busy || !q.trim()} aria-label={t('Ask')} className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-white disabled:opacity-40">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </button>
      </div>
      {res && (
        <div className="mt-4 space-y-1 rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)]/40 p-3">
          <p className="text-xs text-[var(--color-text-muted)]">{res.q}</p>
          <p className="whitespace-pre-wrap text-sm text-[var(--color-text-primary)]" data-qa="ask-ai-answer">{res.a}</p>
          {res.mine && <p className="text-[11px] text-[var(--color-text-muted)]">{t('Based on your assigned work only.')}</p>}
        </div>
      )}
    </section>
  )
}
