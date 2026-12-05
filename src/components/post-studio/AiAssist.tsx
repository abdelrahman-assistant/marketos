'use client'

import { useEffect, useState } from 'react'
import { Sparkles, History, Loader2, Check, X } from 'lucide-react'
import { useI18n } from '@/components/I18nProvider'
import { useToast } from '@/components/ui/Toast'
import { getAiAvailable, improveText, listContentVersions, type ContentVersionRow } from '@/lib/actions/ai'

const btn = 'flex h-7 items-center gap-1 rounded-[var(--radius-sm)] px-2 text-[11px] font-medium text-[var(--color-primary)] hover:bg-[var(--color-primary)]/10 transition-colors cursor-pointer disabled:opacity-40'

/** Hidden unless the workspace has an enabled AI provider and model. */
export function useAiAvailable(workspaceId: string) {
  const [ok, setOk] = useState(false)
  useEffect(() => {
    let off = false
    getAiAvailable(workspaceId).then((r) => !off && r.ok && setOk(r.data.available)).catch(() => {})
    return () => { off = true }
  }, [workspaceId])
  return ok
}

export function AiImproveButton({ contentId, field, text, platform, current, onApply }: {
  contentId: string; field: 'title' | 'caption'; text: string; platform?: string; current: string; onApply: (v: string) => void
}) {
  const { t } = useI18n()
  const { toast } = useToast()
  const [busy, setBusy] = useState(false)
  const [suggestion, setSuggestion] = useState<string | null>(null)

  const run = async () => {
    setBusy(true)
    try {
      const r = await improveText(contentId, { field, text, platform })
      if (r.error || !r.suggestion) throw new Error(r.error || 'AI request failed')
      setSuggestion(r.suggestion)
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'AI request failed')
    } finally { setBusy(false) }
  }

  return (
    <>
      <button type="button" className={btn} onClick={run} disabled={busy || !text.trim()} data-qa={`ai-improve-${field}`}>
        {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
        <span>{field === 'title' ? t('Improve title') : t('Improve caption')}</span>
      </button>
      {suggestion !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg space-y-4 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-xl">
            <h3 className="flex items-center gap-2 text-base font-semibold text-[var(--color-text-primary)]"><Sparkles className="h-4 w-4 text-[var(--color-primary)]" /> {t('AI suggestion')}</h3>
            <div>
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">{t('Current')}</p>
              <p className="max-h-32 overflow-auto whitespace-pre-wrap rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)]/40 p-3 text-sm text-[var(--color-text-secondary)]">{current}</p>
            </div>
            <div>
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-primary)]">{t('Suggested')}</p>
              <textarea
                value={suggestion}
                onChange={(e) => setSuggestion(e.target.value)}
                rows={field === 'title' ? 2 : 7}
                className="w-full rounded-[var(--radius-md)] border border-[var(--color-primary)]/40 bg-[var(--color-surface)] p-3 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/30"
              />
            </div>
            <p className="text-xs text-[var(--color-text-muted)]">{t('Nothing changes until you accept. The previous text stays in version history.')}</p>
            <div className="flex justify-end gap-2">
              <button type="button" className="flex h-9 cursor-pointer items-center gap-1 rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]" onClick={() => setSuggestion(null)}><X className="h-4 w-4" /> {t('Discard')}</button>
              <button type="button" className="flex h-9 cursor-pointer items-center gap-1 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-3 text-sm font-medium text-white hover:opacity-90" onClick={() => { onApply(suggestion); setSuggestion(null) }}><Check className="h-4 w-4" /> {t('Accept')}</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export function VersionHistoryButton({ contentId, onRestore }: { contentId: string; onRestore: (v: { title: string; caption: string }) => void }) {
  const { t, lang } = useI18n()
  const { toast } = useToast()
  const [open, setOpen] = useState(false)
  const [rows, setRows] = useState<ContentVersionRow[] | null>(null)

  const show = async () => {
    setOpen(true)
    setRows(null)
    const r = await listContentVersions(contentId)
    if (r.ok) setRows(r.data)
    else { toast('error', r.error); setOpen(false) }
  }
  const fmt = (iso: string) => new Date(iso).toLocaleString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' })

  return (
    <>
      <button type="button" className={btn} onClick={show} data-qa="version-history"><History className="h-3 w-3" /><span>{t('History')}</span></button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
          <div className="flex max-h-[80vh] w-full max-w-lg flex-col gap-4 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-semibold text-[var(--color-text-primary)]"><History className="h-4 w-4 text-[var(--color-primary)]" /> {t('Version history')}</h3>
              <button type="button" aria-label={t('Close')} className="cursor-pointer text-[var(--color-text-muted)]" onClick={() => setOpen(false)}><X className="h-4 w-4" /></button>
            </div>
            <div className="min-h-0 flex-1 overflow-auto">
              {rows === null ? <p className="text-sm text-[var(--color-text-muted)]">{t('Loading…')}</p> : rows.length === 0 ? (
                <p className="text-sm text-[var(--color-text-muted)]">{t('No earlier versions yet. Versions are saved when you change the title or caption.')}</p>
              ) : (
                <ul className="divide-y divide-[var(--color-border)]">
                  {rows.map((r) => (
                    <li key={r.id} className="space-y-1 py-3">
                      <div className="flex items-center justify-between gap-2 text-xs text-[var(--color-text-muted)]">
                        <span>{fmt(r.createdAt)}{r.by ? ` · ${r.by}` : ''}</span>
                        <button type="button" className="cursor-pointer font-medium text-[var(--color-primary)] hover:underline" onClick={() => { onRestore({ title: r.title, caption: r.caption }); setOpen(false); toast('success', t('Restored into the editor. Save to keep it.')) }}>{t('Restore')}</button>
                      </div>
                      {r.title && <p className="text-sm font-medium text-[var(--color-text-primary)]">{r.title}</p>}
                      <p className="line-clamp-3 whitespace-pre-wrap text-sm text-[var(--color-text-secondary)]">{r.caption}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
