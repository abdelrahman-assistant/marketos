'use client'

import { X, Sparkles, Lightbulb, Hash, WandSparkles } from 'lucide-react'
import type { AiActionType } from '@/lib/ai/types'

const actionLabels: Record<AiActionType, { label: string; icon: typeof Sparkles }> = {
  caption: { label: 'Caption suggestions', icon: Sparkles },
  hook: { label: 'Hook ideas', icon: Lightbulb },
  hashtags: { label: 'Hashtag suggestions', icon: Hash },
  improve: { label: 'Improve caption', icon: WandSparkles },
  analytics: { label: 'Analytics insights', icon: Lightbulb },
}

interface AiSuggestionDrawerProps {
  actionType: AiActionType
  suggestions: string[]
  loading: boolean
  error: string | null
  onSelect: (text: string) => void
  onClose: () => void
}

export function AiSuggestionDrawer({
  actionType,
  suggestions,
  loading,
  error,
  onSelect,
  onClose,
}: AiSuggestionDrawerProps) {
  const { label, icon: Icon } = actionLabels[actionType]

  return (
    <div className="border-t border-[var(--color-border)] bg-[var(--color-surface-secondary)] rounded-b-[var(--radius-md)]">
      <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--color-border)]">
        <div className="flex items-center gap-2 text-sm font-medium text-[var(--color-text-primary)]">
          <Icon className="h-4 w-4 text-[var(--color-primary)]" />
          {label}
        </div>
        <button
          onClick={onClose}
          className="cursor-pointer text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="p-4 space-y-3 max-h-64 overflow-y-auto scrollbar-thin">
        {loading && (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="animate-pulse rounded-[var(--radius-md)] bg-[var(--color-surface)] p-4">
                <div className="h-3 bg-[var(--color-border)] rounded w-full mb-2" />
                <div className="h-3 bg-[var(--color-border)] rounded w-4/5" />
              </div>
            ))}
          </div>
        )}

        {error && (
          <div className="text-center py-4">
            <p className="text-sm text-[var(--color-danger)]">{error}</p>
          </div>
        )}

        {!loading && !error && suggestions.length === 0 && (
          <div className="text-center py-4">
            <p className="text-sm text-[var(--color-text-muted)]">
              No suggestions available. Try again.
            </p>
          </div>
        )}

        {!loading &&
          !error &&
          suggestions.map((text, i) => (
            <button
              key={i}
              onClick={() => onSelect(text)}
              className="w-full text-left rounded-[var(--radius-md)] bg-[var(--color-surface)] border border-[var(--color-border)] p-4 cursor-pointer hover:border-[var(--color-primary)]/40 hover:shadow-[var(--shadow-sm)] transition-all duration-150"
            >
              <p className="text-sm text-[var(--color-text-primary)] whitespace-pre-wrap leading-relaxed">
                {text}
              </p>
              <p className="text-xs text-[var(--color-primary)] font-medium mt-2">
                Use this suggestion
              </p>
            </button>
          ))}
      </div>
    </div>
  )
}
