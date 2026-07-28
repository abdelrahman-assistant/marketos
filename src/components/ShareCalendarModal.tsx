'use client'

import { useState, useEffect, useCallback } from 'react'
import { X, Link, Copy, Check } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { getShareLink, createShareLink, toggleShareLink } from '@/lib/actions/shared-links'
import type { SharedLink } from '@/types'

interface ShareCalendarModalProps {
  workspaceId: string
  open: boolean
  onClose: () => void
}

export function ShareCalendarModal({ workspaceId, open, onClose }: ShareCalendarModalProps) {
  const [link, setLink] = useState<SharedLink | null>(null)
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    if (!open) return
    getShareLink(workspaceId).then(setLink)
  }, [workspaceId, open])

  useEffect(() => {
    if (!open) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [open, onClose])

  const handleGenerate = useCallback(async () => {
    setLoading(true)
    try {
      const created = await createShareLink(workspaceId)
      setLink(created)
    } catch {
      toast('error', 'Failed to create share link')
    } finally {
      setLoading(false)
    }
  }, [workspaceId, toast])

  const handleToggle = useCallback(async () => {
    if (!link) return
    setLoading(true)
    try {
      await toggleShareLink(link.id, !link.is_active)
      setLink({ ...link, is_active: !link.is_active })
    } catch {
      toast('error', 'Failed to toggle share link')
    } finally {
      setLoading(false)
    }
  }, [link])

  const handleCopy = useCallback(() => {
    if (!link) return
    const url = `${window.location.origin}/share/${link.slug}`
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }, [link])

  if (!open) return null

  const shareUrl = link ? `${window.location.origin}/share/${link.slug}` : ''

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-[var(--radius-lg)] bg-[var(--color-surface)] shadow-[var(--shadow-xl)] border border-[var(--color-border)] p-6 mx-4"
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-[var(--color-text-primary)] flex items-center gap-2">
            <Link className="h-5 w-5" />
            Share calendar
          </h2>
          <button
            onClick={onClose}
            className="cursor-pointer text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!link ? (
          <div className="space-y-4">
            <p className="text-sm text-[var(--color-text-secondary)]">
              Generate a public link to share your calendar with clients or team members.
              Anyone with the link can view your scheduled content.
            </p>
            <Button onClick={handleGenerate} loading={loading} className="w-full">
              <Link className="h-4 w-4" />
              Generate public link
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-3 py-2">
              <input
                readOnly
                value={shareUrl}
                className="flex-1 bg-transparent text-sm text-[var(--color-text-primary)] focus:outline-none"
              />
              <button
                onClick={handleCopy}
                className="cursor-pointer shrink-0 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors"
                aria-label="Copy link"
              >
                {copied ? <Check className="h-4 w-4 text-[var(--color-success)]" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm text-[var(--color-text-secondary)]">
                Link is {link.is_active ? 'active' : 'disabled'}
              </span>
              <button
                onClick={handleToggle}
                disabled={loading}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                  link.is_active ? 'bg-[var(--color-primary)]' : 'bg-[var(--color-border)]'
                }`}
                aria-label={link.is_active ? 'Disable link' : 'Enable link'}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    link.is_active ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
