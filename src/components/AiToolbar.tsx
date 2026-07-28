'use client'

import { Sparkles, Lightbulb, Hash, WandSparkles } from 'lucide-react'
import type { AiActionType } from '@/lib/ai/types'

interface AiToolbarProps {
  onAction: (type: AiActionType) => void
  loadingType: AiActionType | null
}

const actions: { type: AiActionType; label: string; icon: typeof Sparkles }[] = [
  { type: 'caption', label: 'Generate caption', icon: Sparkles },
  { type: 'hook', label: 'Generate hook', icon: Lightbulb },
  { type: 'hashtags', label: 'Generate hashtags', icon: Hash },
  { type: 'improve', label: 'Improve writing', icon: WandSparkles },
]

export function AiToolbar({ onAction, loadingType }: AiToolbarProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {actions.map(({ type, label, icon: Icon }) => {
        const isLoading = loadingType === type
        return (
          <button
            key={type}
            onClick={() => onAction(type)}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs font-medium text-[var(--color-text-secondary)] cursor-pointer hover:bg-[var(--color-surface-hover)] hover:border-[var(--color-primary)]/30 disabled:opacity-50 transition-all duration-150"
          >
            {isLoading ? (
              <svg className="h-3.5 w-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : (
              <Icon className="h-3.5 w-3.5" />
            )}
            {label}
          </button>
        )
      })}
    </div>
  )
}
