'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { CalendarPlus, Check, PenLine, X } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import { PlatformTile, PLATFORM_BRANDS } from './platform-icons'
import { createContent } from '@/lib/actions/content'
import { must } from '@/lib/action-result'
import { wsContentPath } from '@/lib/workspace-paths'
import type { Content } from '@/types'
import { useI18n } from '@/components/I18nProvider'


interface QuickCreateModalProps {
  open: boolean
  onClose: () => void
  workspaceId: string
  onCreated: () => void
  /** Prefills planned_at on the created content (calendar quick-create). */
  initialDate?: Date | null
  onSwitchToTask?: (date: Date) => void
}

// Networks that can publish today, and the ones on the roadmap (shown, not hidden).
const PLATFORMS: Content['platform'][] = ['bluesky', 'mastodon', 'linkedin', 'telegram', 'discord']
const COMING_SOON: Content['platform'][] = ['instagram', 'facebook', 'tiktok', 'threads']

function toDateInput(d: Date) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function dateInputToIso(value: string, time: string): string | null {
  if (!value) return null
  return new Date(`${value}T${time || '12:00'}:00`).toISOString()
}

export function QuickCreateModal({ open, onClose, workspaceId, onCreated, initialDate, onSwitchToTask }: QuickCreateModalProps) {
  const { t } = useI18n()
  const router = useRouter()
  const { toast } = useToast()
  const [platforms, setPlatforms] = useState<Content['platforms']>(['bluesky'])
  const [title, setTitle] = useState('')
  const [caption, setCaption] = useState('')
  const [plannedDate, setPlannedDate] = useState(initialDate ? toDateInput(initialDate) : '')
  const [plannedTime, setPlannedTime] = useState('10:00')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
     
    if (initialDate) {
      // Sync form state from the initialDate prop when it changes.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPlannedDate(toDateInput(initialDate))
    }
  }, [initialDate])

  useEffect(() => {
    if (!open) return
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  const togglePlatform = (p: Content['platform']) => {
    setPlatforms((prev) => {
      const next = prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]
      return next.length > 0 ? next : prev
    })
  }

  const buildPayload = (): Parameters<typeof createContent>[1] => ({
    platforms,
    title,
    caption,
    status: 'draft',
    planned_at: dateInputToIso(plannedDate, plannedTime),
  })

  const handleSaveDraft = async () => {
    setSaving(true)
    try {
      await createContent(workspaceId, buildPayload())
      toast('success', t('Post created as draft'))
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
      const content = must(await createContent(workspaceId, buildPayload()))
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
      <div className="fixed inset-0 z-50 bg-black" onClick={onClose} aria-hidden />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-in fade-in-0 duration-150">
        <div
          className="w-full max-w-lg bg-[var(--color-surface)] rounded-[var(--radius-lg)] shadow-[var(--shadow-xl)] animate-in zoom-in-95 duration-150"
          role="dialog"
          aria-modal="true"
          aria-label={t('Quick create post')}
        >
          <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b border-[var(--color-border)]">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-[var(--radius-md)] bg-[var(--color-primary)]/10">
                <CalendarPlus className="h-5 w-5 text-[var(--color-primary)]" />
              </div>
              <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">{t('Quick create')}</h2>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-[var(--radius-sm)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-colors cursor-pointer"
              aria-label={t('Close')}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="px-6 py-5 space-y-4">
            <div>
              <div className="flex items-baseline justify-between">
                <label className="text-sm font-medium text-[var(--color-text-primary)] mb-2 block">
                  {t('Platforms')}
                </label>
                <span className="text-[11px] text-[var(--color-text-muted)]">
                  {platforms.length} {t('selected')}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {PLATFORMS.map((p) => {
                  const selected = platforms.includes(p)
                  const accent = PLATFORM_BRANDS[p].accent
                  const selectedStyle = {
                    borderColor: accent,
                    backgroundColor: accent.startsWith('#') ? `${accent}14` : 'var(--color-surface-hover)',
                  }
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => togglePlatform(p)}
                      aria-pressed={selected}
                      title={PLATFORM_BRANDS[p].label}
                      style={selected ? selectedStyle : undefined}
                      className={`relative flex h-11 items-center justify-center gap-1.5 rounded-[10px] border px-2 transition-all duration-150 cursor-pointer ${
                        selected
                          ? ''
                          : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-border)]/80 hover:bg-[var(--color-surface-secondary)]'
                      }`}
                    >
                      <PlatformTile
                        platform={p}
                        className={`h-5 w-5 shrink-0 rounded-[6px] ${selected ? '' : 'opacity-85 grayscale-[35%]'}`}
                      />
                      <span
                        className={`min-w-0 truncate text-[11px] font-medium ${
                          selected ? 'text-[var(--color-text-primary)]' : 'text-[var(--color-text-secondary)]'
                        }`}
                      >
                        {PLATFORM_BRANDS[p].label}
                      </span>
                      {selected && (
                        <span
                          className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full text-white shadow-sm ring-2 ring-[var(--color-surface)]"
                          style={{ backgroundColor: accent }}
                        >
                          <Check className="h-2.5 w-2.5" strokeWidth={3} />
                        </span>
                      )}
                    </button>
                  )
                })}
                {COMING_SOON.map((p) => (
                  <div
                    key={p}
                    aria-disabled="true"
                    title={t('Coming soon')}
                    className="flex h-11 items-center justify-center gap-1.5 rounded-[10px] border border-dashed border-[var(--color-border)] px-2 opacity-60"
                  >
                    <PlatformTile platform={p} className="h-5 w-5 shrink-0 rounded-[6px] grayscale" />
                    <span className="flex min-w-0 flex-col items-start leading-tight sm:flex-row sm:items-center sm:gap-1.5">
                      <span className="min-w-0 truncate text-[11px] font-medium text-[var(--color-text-muted)]">{PLATFORM_BRANDS[p].label}</span>
                      <span className="shrink-0 whitespace-nowrap rounded-full bg-[var(--color-surface-secondary)] px-1.5 py-0.5 text-[9px] font-semibold text-[var(--color-text-muted)]">{t('Coming soon')}</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <Input
              label={t('Title')}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('What\'s this post about?')}
            />

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-secondary)]">
                {t('Caption')}
              </label>
              <textarea
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder={t('Write the post caption or copy…')}
                rows={3}
                className="w-full resize-none rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2.5 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] transition-all duration-150 ease-out focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-secondary)]">
                  {t('Planned date')}
                </label>
                <input
                  type="date"
                  value={plannedDate}
                  onChange={(e) => setPlannedDate(e.target.value)}
                  className="h-11 w-full rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm text-[var(--color-text-primary)] transition-all duration-150 ease-out focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-secondary)]">
                  {t('Time')}
                </label>
                <input
                  type="time"
                  value={plannedTime}
                  onChange={(e) => setPlannedTime(e.target.value)}
                  className="h-11 w-full rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm text-[var(--color-text-primary)] transition-all duration-150 ease-out focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent"
                />
              </div>
            </div>
            {onSwitchToTask && initialDate && (
              <button
                type="button"
                onClick={() => onSwitchToTask(initialDate)}
                className="cursor-pointer text-xs font-medium text-[var(--color-primary)] hover:underline"
              >
                {t('Add a task instead')}
              </button>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-[var(--color-border)] bg-[var(--color-surface-secondary)]/50">
            <Button variant="ghost" size="sm" onClick={onClose} disabled={saving}>
              {t('Cancel')}
            </Button>
            <div className="flex items-center gap-2.5">
              <Button variant="secondary" size="sm" onClick={handleContinueEditing} loading={saving}>
                <PenLine className="h-4 w-4" />
                {t('Continue editing')}
              </Button>
              <Button variant="primary" size="sm" onClick={handleSaveDraft} loading={saving}>
                <CalendarPlus className="h-4 w-4" />
                {t('Save draft')}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
