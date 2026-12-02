'use client'

import { useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Sparkles } from 'lucide-react'
import { createContent } from '@/lib/actions/content'
import { must } from '@/lib/action-result'
import { useToast } from '@/components/ui/Toast'
import { wsContentPath, wsPath } from '@/lib/workspace-paths'
import { useI18n } from '@/components/I18nProvider'

export function NewPost({ workspaceId }: { workspaceId: string | null }) {
  const { t } = useI18n()
  const router = useRouter()
  const { toast } = useToast()
  const at = useSearchParams().get('at')

  useEffect(() => {
    if (!workspaceId) return
    let cancelled = false
    const d = at ? new Date(at) : null
    createContent(workspaceId, d && d.getTime() > Date.now() ? { planned_at: d.toISOString() } : {})
      .then((r) => {
        const content = must(r)
        if (!cancelled) router.replace(wsContentPath(workspaceId, content.id))
      })
      .catch((err) => {
        if (!cancelled) {
          toast('error', err instanceof Error ? err.message : t('Failed to create content'))
          router.replace(wsPath(workspaceId, 'content'))
        }
      })
    return () => {
      cancelled = true
    }
  }, [workspaceId, router, t, toast, at])

  if (!workspaceId) {
    return (
      <div className="flex items-center justify-center py-24">
        <p className="text-sm text-[var(--color-text-muted)]">{t('Create a workspace to get started.')}</p>
      </div>
    )
  }

  return (
    <div className="flex h-[calc(100dvh-3.5rem)] flex-col bg-[var(--color-page)] animate-pulse">
      {/* Skeleton Header */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-surface)] px-6">
        <div className="flex items-center gap-3">
          <div className="h-8 w-16 rounded-lg bg-[var(--color-surface-secondary)]" />
          <div className="h-4 w-px bg-[var(--color-border)]" />
          <div className="h-4 w-32 rounded bg-[var(--color-surface-secondary)]" />
        </div>
        <div className="h-7 w-48 rounded-lg bg-[var(--color-surface-secondary)]" />
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-[var(--color-surface-secondary)]" />
          <div className="h-8 w-24 rounded-lg bg-[var(--color-surface-secondary)]" />
        </div>
      </header>

      {/* Skeleton Body */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left: Editor skeleton */}
        <div className="w-full lg:w-[60%] border-r border-[var(--color-border)] p-6 space-y-6">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[var(--color-primary)] animate-spin" />
            <span className="text-xs font-semibold text-[var(--color-text-muted)]">
              {t('Initializing your post canvas…')}
            </span>
          </div>

          <div className="h-28 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4" />
          <div className="h-32 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4" />
          <div className="h-48 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4" />
        </div>

        {/* Right: Phone mockup skeleton */}
        <div className="hidden lg:flex w-[40%] items-center justify-center p-8 bg-[var(--color-surface-secondary)]/20">
          <div className="h-[520px] w-[300px] rounded-[2.5rem] border-[6px] border-zinc-800 bg-zinc-950/40 p-4" />
        </div>
      </div>
    </div>
  )
}
