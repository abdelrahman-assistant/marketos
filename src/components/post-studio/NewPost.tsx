'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { PenSquare } from 'lucide-react'
import { createContent } from '@/lib/actions/content'
import { useToast } from '@/components/ui/Toast'
import { wsContentPath, wsPath } from '@/lib/workspace-paths'
import { useI18n } from '@/components/I18nProvider'


export function NewPost({ workspaceId }: { workspaceId: string | null }) {
  const { t } = useI18n()
  const router = useRouter()
  const { toast } = useToast()

  useEffect(() => {
    if (!workspaceId) return
    let cancelled = false
    createContent(workspaceId)
      .then((content) => {
        if (!cancelled) router.replace(wsContentPath(workspaceId, content.id))
      })
      .catch(() => {
        if (!cancelled) {
          toast('error', 'Failed to create content')
          router.replace(wsPath(workspaceId, 'content'))
        }
      })
    return () => {
      cancelled = true
    }
  }, [workspaceId, router, toast])

  if (!workspaceId) {
    return (
      <div className="flex items-center justify-center py-16">
        <p className="text-sm text-[var(--color-text-muted)]">{t('Create a workspace to get started.')}</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center justify-center gap-4 py-24">
      <PenSquare className="h-10 w-10 text-[var(--color-text-muted)]/50" />
      <p className="text-sm text-[var(--color-text-muted)]">{t('Creating your post…')}</p>
    </div>
  )
}
