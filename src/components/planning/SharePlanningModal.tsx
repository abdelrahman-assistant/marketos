'use client'

import { useState, useEffect, useCallback } from 'react'
import { X, Link, Copy, Check, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import {
  createPlanningShare, getPlanningShare, revokePlanningShare,
} from '@/lib/actions/planning-documents'
import { must } from '@/lib/action-result'
import { useI18n } from '@/components/I18nProvider'


interface SharePlanningModalProps {
  documentId: string | null
  documentName: string
  open: boolean
  onClose: () => void
}

export function SharePlanningModal({ documentId, documentName, open, onClose }: SharePlanningModalProps) {
  const { t } = useI18n()
  const [link, setLink] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    if (!open || !documentId) return
    getPlanningShare(documentId)
      .then((r) => {
        const share = r.data ?? null
        if (share) setLink(`${window.location.origin}/share/planning/${share.public_id}`)
        else setLink(null)
      })
      .catch(() => setLink(null))
  }, [documentId, open])

  useEffect(() => {
    if (!open) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [open, onClose])

  const handleGenerate = useCallback(async () => {
    if (!documentId) return
    setLoading(true)
    try {
      const created = must(await createPlanningShare(documentId))
      setLink(`${window.location.origin}/share/planning/${created.public_id}`)
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('Failed to create share link'))
    } finally {
      setLoading(false)
    }
  }, [documentId, toast, t])

  const handleRevoke = useCallback(async () => {
    if (!documentId) return
    setLoading(true)
    try {
      const share = must(await getPlanningShare(documentId))
      if (share) await revokePlanningShare(share.id)
      setLink(null)
      toast('success', t('Share link disabled'))
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('Failed to disable share link'))
    } finally {
      setLoading(false)
    }
  }, [documentId, toast, t])

  const handleCopy = useCallback(() => {
    if (!link) return
    navigator.clipboard.writeText(link).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }, [link])

  if (!open || !documentId) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-[var(--radius-lg)] bg-[var(--color-surface)] shadow-[var(--shadow-xl)] border border-[var(--color-border)] p-6 mx-4"
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-[var(--color-text-primary)] flex items-center gap-2">
            <Link className="h-5 w-5" />
            {t('Share planning')}
          </h2>
          <button
            onClick={onClose}
            className="cursor-pointer text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors"
            aria-label={t('Close')}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mb-4 truncate text-xs text-[var(--color-text-muted)]">{documentName}</p>

        {!link ? (
          <div className="space-y-4">
            <p className="text-sm text-[var(--color-text-secondary)]">
              {t('Generate a secure view-only link for this planning document. Anyone with the link can browse the plan, but no one can edit it.')}
            </p>
            <Button onClick={handleGenerate} loading={loading} className="w-full">
              <Link className="h-4 w-4" />
              {t('Generate public link')}
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-3 py-2">
              <input
                readOnly
                value={link}
                className="flex-1 bg-transparent text-sm text-[var(--color-text-primary)] focus:outline-none"
              />
              <button
                onClick={handleCopy}
                className="cursor-pointer shrink-0 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors"
                aria-label={t('Copy link')}
              >
                {copied ? <Check className="h-4 w-4 text-[var(--color-success)]" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>

            <a
              href={link}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] px-4 py-2 text-sm font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]"
            >
              <ExternalLink className="h-4 w-4" />
              {t('Open preview')}
            </a>

            <Button variant="danger" onClick={handleRevoke} loading={loading} className="w-full">
              {t('Disable link')}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
