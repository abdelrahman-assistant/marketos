'use client'

import { ArrowLeft, Check, Copy, Eye, Loader2, Moon, PenLine, RefreshCw, SplitSquareVertical, Sun, Trash2 } from 'lucide-react'
import type { ContentStatus } from '@/lib/content/workflow'
import { useI18n } from '@/components/I18nProvider'

interface StudioHeaderProps {
  title: string
  status: ContentStatus
  saveStatus: 'idle' | 'saving' | 'saved' | 'error'
  viewMode: 'editor' | 'preview' | 'split'
  onViewModeChange: (mode: 'editor' | 'preview' | 'split') => void
  previewTheme: 'light' | 'dark'
  onTogglePreviewTheme: () => void
  onBack: () => void
  onDuplicate?: () => void
  onDelete?: () => void
  canManage: boolean
  duplicating?: boolean
}

const STATUS_CONFIG: Record<ContentStatus, { label: string; bg: string; text: string; dot: string }> = {
  draft: {
    label: 'Draft',
    bg: 'bg-zinc-500/10 dark:bg-zinc-400/10',
    text: 'text-zinc-600 dark:text-zinc-400',
    dot: 'bg-zinc-400',
  },
  in_review: {
    label: 'In Review',
    bg: 'bg-blue-500/10',
    text: 'text-blue-600 dark:text-blue-400',
    dot: 'bg-blue-500',
  },
  changes_requested: {
    label: 'Changes Requested',
    bg: 'bg-amber-500/10',
    text: 'text-amber-600 dark:text-amber-400',
    dot: 'bg-amber-500',
  },
  approved: {
    label: 'Approved',
    bg: 'bg-emerald-500/10',
    text: 'text-emerald-600 dark:text-emerald-400',
    dot: 'bg-emerald-500',
  },
  ready: {
    label: 'Ready',
    bg: 'bg-purple-500/10',
    text: 'text-purple-600 dark:text-purple-400',
    dot: 'bg-purple-500',
  },
}

export function StudioHeader({
  title,
  status,
  saveStatus,
  viewMode,
  onViewModeChange,
  previewTheme,
  onTogglePreviewTheme,
  onBack,
  onDuplicate,
  onDelete,
  canManage,
  duplicating = false,
}: StudioHeaderProps) {
  const { t } = useI18n()
  const statusCfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.draft

  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-surface)]/90 px-4 backdrop-blur-md transition-colors lg:px-6">
      {/* Left: Back button & Title with Status */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="group flex h-8 items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 text-xs font-medium text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] hover:bg-[var(--color-surface-secondary)] cursor-pointer"
          title={t('Return to Content Library')}
        >
          <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
          <span className="hidden sm:inline">{t('Back')}</span>
        </button>

        <div className="h-4 w-px bg-[var(--color-border)]" />

        <div className="flex min-w-0 items-center gap-2">
          <span className="max-w-[140px] truncate text-xs font-semibold text-[var(--color-text-primary)] sm:max-w-[220px] md:max-w-[320px]">
            {title.trim() ? title : t('Untitled Post')}
          </span>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10.5px] font-medium ${statusCfg.bg} ${statusCfg.text}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${statusCfg.dot}`} />
            {t(statusCfg.label)}
          </span>
        </div>
      </div>

      {/* Center: Responsive View Mode Switcher */}
      <div className="flex items-center rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/60 p-0.5 text-xs">
        <button
          type="button"
          onClick={() => onViewModeChange('editor')}
          className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
            viewMode === 'editor'
              ? 'bg-[var(--color-surface)] text-[var(--color-text-primary)] shadow-xs'
              : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-secondary)]'
          }`}
        >
          <PenLine className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{t('Editor')}</span>
        </button>

        <button
          type="button"
          onClick={() => onViewModeChange('preview')}
          className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
            viewMode === 'preview'
              ? 'bg-[var(--color-surface)] text-[var(--color-text-primary)] shadow-xs'
              : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-secondary)]'
          }`}
        >
          <Eye className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{t('Preview')}</span>
        </button>

        <button
          type="button"
          onClick={() => onViewModeChange('split')}
          className={`hidden items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer lg:flex ${
            viewMode === 'split'
              ? 'bg-[var(--color-surface)] text-[var(--color-text-primary)] shadow-xs'
              : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-secondary)]'
          }`}
          title={t('Side-by-side Editor & Live Preview')}
        >
          <SplitSquareVertical className="h-3.5 w-3.5" />
          <span>{t('Split')}</span>
        </button>
      </div>

      {/* Right: Cloud Sync Status & Quick Tools */}
      <div className="flex items-center gap-2">
        {/* Autosave Status */}
        <div className="hidden items-center gap-1.5 text-xs text-[var(--color-text-muted)] md:flex">
          {saveStatus === 'saving' && (
            <>
              <RefreshCw className="h-3.5 w-3.5 animate-spin text-[var(--color-primary)]" />
              <span>{t('Saving…')}</span>
            </>
          )}
          {saveStatus === 'saved' && (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-500" strokeWidth={2.5} />
              <span>{t('All changes saved')}</span>
            </>
          )}
          {saveStatus === 'error' && (
            <>
              <span className="h-2 w-2 rounded-full bg-red-500" />
              <span className="text-red-500">{t('Sync error')}</span>
            </>
          )}
          {saveStatus === 'idle' && (
            <span className="text-[11px] text-[var(--color-text-muted)]/70">{t('Cloud autosave')}</span>
          )}
        </div>

        {/* Social Mockup Light/Dark Theme Switcher */}
        <button
          type="button"
          onClick={onTogglePreviewTheme}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] cursor-pointer"
          title={previewTheme === 'dark' ? t('Preview in Light Mode') : t('Preview in Dark Mode')}
          aria-label={t('Toggle preview dark/light theme')}
        >
          {previewTheme === 'dark' ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5" />}
        </button>

        {/* Duplicate Post Button */}
        {onDuplicate && canManage && (
          <button
            type="button"
            onClick={onDuplicate}
            disabled={duplicating}
            className="hidden h-8 items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 text-xs font-medium text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] hover:bg-[var(--color-surface-secondary)] sm:flex cursor-pointer disabled:opacity-50"
            title={t('Duplicate this post')}
          >
            {duplicating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{t('Duplicate')}</span>
          </button>
        )}

        {/* Discard / Delete Button */}
        {onDelete && canManage && (
          <button
            type="button"
            onClick={onDelete}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] transition-colors hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-500 cursor-pointer"
            title={t('Delete Draft')}
            aria-label={t('Delete Draft')}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </header>
  )
}
