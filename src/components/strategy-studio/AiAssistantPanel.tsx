'use client'

import { useState } from 'react'
import {
  Sparkles, Wand2, ListTree, RefreshCw, Languages, Lightbulb,
  CalendarRange, Expand, Minimize2, SpellCheck, PenLine, Copy,
  FileDown, X, Loader2, Check,
} from 'lucide-react'
import { generateAiSuggestions } from '@/lib/ai/service'
import type { StrategyMeta } from './StrategyMetaSidebar'
import { useI18n } from '@/components/I18nProvider'


const AI_ACTIONS = [
  { id: 'improve', label: 'Improve writing', hint: 'Make the text stronger and clearer', icon: Wand2 },
  { id: 'summarize', label: 'Summarize', hint: 'A focused summary of the text', icon: ListTree },
  { id: 'rewrite', label: 'Rewrite', hint: 'A different take on the same idea', icon: RefreshCw },
  { id: 'translate', label: 'Translate', hint: 'Translate the text to Arabic or English', icon: Languages },
  { id: 'ideas', label: 'New ideas', hint: 'Creative suggestions related to the topic', icon: Lightbulb },
  { id: 'monthly', label: 'Monthly plan', hint: 'Generate a complete monthly plan', icon: CalendarRange },
  { id: 'expand', label: 'Expand paragraph', hint: 'Enrich the text with more details', icon: Expand },
  { id: 'shorten', label: 'Shorten', hint: 'Make the text concise and effective', icon: Minimize2 },
  { id: 'grammar', label: 'Grammar check', hint: 'Fix grammar and spelling errors', icon: SpellCheck },
  { id: 'arabic', label: 'Polish Arabic', hint: 'Professional formal Arabic phrasing', icon: PenLine },
] as const

type AiActionId = (typeof AI_ACTIONS)[number]['id']

interface AiAssistantPanelProps {
  text: string
  meta: StrategyMeta
  onClose: () => void
  onInsert: (text: string) => void
}

export function AiAssistantPanel({ text, meta, onClose, onInsert }: AiAssistantPanelProps) {
  const { t } = useI18n()
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<{ action: string; items: string[]; model: string } | null>(null)
  const [copied, setCopied] = useState(false)

  const run = async (action: AiActionId) => {
    setLoading(true)
    setResults(null)
    const actionMeta = AI_ACTIONS.find((a) => a.id === action)!
    try {
      const brandContext = [
        `brand: ${meta.brand_name}`,
        `industry: ${meta.target_audience ? `audience: ${meta.target_audience}` : ''}`,
        meta.tone_of_voice ? `tone: ${meta.tone_of_voice}` : '',
      ].filter(Boolean).join('\n')

      const out = await generateAiSuggestions({
        brandContext,
        contentDraft: text,
        title: actionMeta.label,
        platform: 'strategy',
        actionType: 'strategy',
        language: meta.language || 'mixed',
      })
      setResults({ action: actionMeta.label, items: out.suggestions, model: out.model })
    } catch {
        setResults({ action: actionMeta.label, items: [t('Could not reach the AI assistant. Try again later.')], model: '' })
    } finally {
      setLoading(false)
    }
  }

  const copyAll = async () => {
    if (!results) return
    await navigator.clipboard.writeText(results.items.join('\n\n'))
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="flex h-full flex-col rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/95 shadow-[var(--shadow-xl)] backdrop-blur">
      <div className="flex shrink-0 items-center justify-between border-b border-[var(--color-border)] px-4 py-3">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-[var(--color-text-primary)]">
          <Sparkles className="h-4 w-4 text-[var(--color-primary)]" />
          {t('AI Assistant')}
        </p>
        <button
          onClick={onClose}
          className="cursor-pointer rounded-[var(--radius-sm)] p-1 text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
          aria-label={t('Close')}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-4 scrollbar-thin">
        {results ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-[var(--color-primary)]">{t(results.action)}</p>
              <div className="flex items-center gap-1.5">
                {results.model && <span className="text-[10px] text-[var(--color-text-muted)]">{results.model}</span>}
                <button
                  onClick={copyAll}
                  className="flex cursor-pointer items-center gap-1 rounded-[var(--radius-sm)] px-2 py-1 text-[11px] font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] transition-colors"
                >
                  {copied ? <Check className="h-3 w-3 text-[var(--color-success)]" /> : <Copy className="h-3 w-3" />}
                  {copied ? t('Copied') : t('Copy')}
                </button>
              </div>
            </div>
            {results.items.map((item, i) => (
              <div key={i} className="space-y-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] p-3">
                <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-[var(--color-text-secondary)]">{item}</p>
                <button
                  onClick={() => onInsert(item)}
                  className="flex cursor-pointer items-center gap-1 text-[11px] font-medium text-[var(--color-primary)] hover:underline"
                >
                  <FileDown className="h-3 w-3" />
                  {t('Insert into document')}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-1.5">
            {AI_ACTIONS.map((a) => {
              const Icon = a.icon
              return (
                <button
                  key={a.id}
                  onClick={() => run(a.id)}
                  disabled={loading}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-[var(--radius-md)] border border-transparent px-2.5 py-2 text-left hover:border-[var(--color-border)] hover:bg-[var(--color-surface-secondary)] disabled:opacity-50 transition-colors"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-medium text-[var(--color-text-primary)]">{t(a.label)}</span>
                    <span className="block truncate text-[11px] text-[var(--color-text-muted)]">{t(a.hint)}</span>
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-[var(--color-border)] px-4 py-2.5">
        {loading ? (
          <p className="flex items-center gap-2 text-xs text-[var(--color-text-muted)]">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            {t('AI is writing…')}
          </p>
        ) : (
          <p className="truncate text-[11px] text-[var(--color-text-muted)]">
            {text.trim().length > 0
              ? `${t('Context:')} ${text.trim().slice(0, 80)}…`
              : t('Context: the whole document')}
          </p>
        )}
      </div>
    </div>
  )
}
