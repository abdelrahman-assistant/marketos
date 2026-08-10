'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { CalendarPlus, PenLine, X } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import { getPlatformLabel, getPlatformColor } from './PlatformSelector'
import { createContent } from '@/lib/actions/content'
import { wsContentPath } from '@/lib/workspace-paths'
import type { Content } from '@/types'

interface QuickCreateModalProps {
  open: boolean
  onClose: () => void
  workspaceId: string
  onCreated: () => void
  /** Prefills planned_at on the created content (calendar quick-create). */
  initialDate?: Date | null
}

const PLATFORMS: Content['platform'][] = ['instagram', 'facebook', 'x', 'tiktok']

export function QuickCreateModal({ open, onClose, workspaceId, onCreated, initialDate }: QuickCreateModalProps) {
  const router = useRouter()
  const { toast } = useToast()
  const [platform, setPlatform] = useState<Content['platform']>('instagram')
  const [title, setTitle] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  const plannedIso = initialDate ? new Date(initialDate).toISOString() : null

  const handleSchedule = async () => {
    setSaving(true)
    try {
      await createContent(workspaceId, {
        platforms: [platform],
        title,
        status: 'draft',
        planned_at: plannedIso,
      })
      toast('success', 'Post created as draft')
      onCreated()
      onClose()
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to create post')
    } finally {
      setSaving(false)
    }
  }

  const handleContinueEditing = async () => {
    setSaving(true)
    try {
      const content = await createContent(workspaceId, {
        platforms: [platform],
        title,
        planned_at: plannedIso,
      })
      onClose()
      router.push(wsContentPath(workspaceId, content.id))
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to create post')
      setSaving(false)
    }
  }

  if (!open) return null

  return (
    <>
      <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" onClick={onClose} aria-hidden />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-in fade-in-0 duration-150">
        <div
          className="w-full max-w-md bg-[var(--color-surface)] rounded-[var(--radius-lg)] shadow-[var(--shadow-xl)] animate-in zoom-in-95 duration-150"
          role="dialog"
          aria-modal="true"
          aria-label="Quick create post"
        >
          <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b border-[var(--color-border)]">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-[var(--radius-md)] bg-[var(--color-primary)]/10">
                <CalendarPlus className="h-5 w-5 text-[var(--color-primary)]" />
              </div>
              <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">Quick create</h2>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-[var(--radius-sm)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-colors cursor-pointer"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="px-6 py-5 space-y-4">
            <div>
              <label className="text-sm font-medium text-[var(--color-text-primary)] mb-2 block">
                Platform
              </label>
              <div className="flex items-center gap-2">
                {PLATFORMS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPlatform(p)}
                    className={`flex-1 h-11 rounded-[var(--radius-md)] border-2 text-sm font-medium transition-all cursor-pointer ${
                      platform === p
                        ? `border-[var(--color-primary)] text-[var(--color-primary)] bg-[var(--color-primary)]/10 shadow-sm`
                        : 'border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-[var(--color-border)]/50 hover:bg-[var(--color-surface-secondary)]'
                    }`}
                  >
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-full mr-2"
                      style={{ backgroundColor: getPlatformColor(p) }}
                    />
                    <span className="font-medium">{getPlatformLabel(p)}</span>
                  </button>
                ))}
              </div>
            </div>

            <Input
              label="Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What's this post about?"
            />
          </div>

          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[var(--color-border)] bg-[var(--color-surface-secondary)]/50">
            <Button variant="ghost" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button variant="secondary" onClick={handleContinueEditing} loading={saving}>
              <PenLine className="h-4 w-4" />
              Continue editing
            </Button>
            <Button variant="primary" onClick={handleSchedule} loading={saving}>
              <CalendarPlus className="h-4 w-4" />
              Save draft
            </Button>
          </div>
        </div>
      </div>
    </>
  )
}
