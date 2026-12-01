'use client'

import { useState, useEffect, useCallback, type ReactNode } from 'react'
import { X, Link, Copy, Check, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { useI18n } from '@/components/I18nProvider'


export interface ShareDialogLink {
  /** Full public URL of the shared resource. */
  url: string
  /** Whether the link is currently active. */
  enabled: boolean
}

interface ShareDialogProps {
  open: boolean
  onClose: () => void
  /** Modal heading, e.g. "Share calendar". */
  title: string
  /** Short description shown with the generate CTA. */
  description: string
  /** Resource label used in copy, e.g. "calendar". */
  resourceLabel: string
  /** Load an existing active link, or null when none exists. */
  getLink: () => Promise<ShareDialogLink | null>
  /** Create (or return) an active link. */
  createLink: () => Promise<ShareDialogLink>
  /** Toggle enable/disable when the underlying store supports it (workspace share links). */
  setEnabled?: (enabled: boolean) => Promise<void>
  /** Permanently revoke the link (per-resource shares). */
  revokeLink?: () => Promise<void>
  /** Extra controls shown under the link once it exists. */
  extra?: ReactNode
}

/**
 * Unified public-share dialog used across the workspace.
 *
 * Flow: load existing link on open -> generate -> copy / open preview /
 * disable. Everything the dialog produces is a public, view-only share URL;
 * it never touches workspace access or member invitations.
 */
export function ShareDialog({
  open,
  onClose,
  title,
  description,
  resourceLabel,
  getLink,
  createLink,
  setEnabled,
  revokeLink,
  extra,
}: ShareDialogProps) {
  const { t } = useI18n()
  const [link, setLink] = useState<ShareDialogLink | null>(null)
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    if (!open) return
    let cancelled = false
    getLink()
      .then((l) => {
        if (!cancelled) setLink(l)
      })
      .catch(() => {
        if (!cancelled) setLink(null)
      })
    return () => {
      cancelled = true
    }
  }, [open, getLink])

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
      const created = await createLink()
      setLink(created)
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('Failed to create share link'))
    } finally {
      setLoading(false)
    }
  }, [createLink, toast, t])

  const handleCopy = useCallback(() => {
    if (!link) return
    navigator.clipboard.writeText(link.url).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }, [link])

  const handleToggle = useCallback(async () => {
    if (!link || !setEnabled) return
    setLoading(true)
    try {
      await setEnabled(!link.enabled)
      setLink({ ...link, enabled: !link.enabled })
    } catch {
      toast('error', t('Failed to update share link'))
    } finally {
      setLoading(false)
    }
  }, [link, setEnabled, toast, t])

  const handleRevoke = useCallback(async () => {
    if (!revokeLink) return
    setLoading(true)
    try {
      await revokeLink()
      setLink(null)
      toast('success', t('Share link disabled'))
    } catch {
      toast('error', t('Failed to disable share link'))
    } finally {
      setLoading(false)
    }
  }, [revokeLink, toast, t])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="mx-4 max-h-[90vh] w-full max-w-md overflow-y-auto rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-xl)]"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-[var(--color-text-primary)]">
            <Link className="h-5 w-5" />
             {t(title)}
           </h2>
          <button
            onClick={onClose}
            className="cursor-pointer text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text-primary)]"
            aria-label={t('Close')}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!link ? (
          <div className="space-y-4">
             <p className="text-sm text-[var(--color-text-secondary)]">{t(description)}</p>
            <Button onClick={handleGenerate} loading={loading} className="w-full">
              <Link className="h-4 w-4" />
              {t('Generate public link')}
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-xs text-[var(--color-text-muted)]">
               {t('Anyone with this link can view this')} {t(resourceLabel)} {t('— it&apos;s read-only and separate from workspace access.')}
            </p>

            <div className="flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-3 py-2">
              <input
                readOnly
                value={link.url}
                className="flex-1 bg-transparent text-sm text-[var(--color-text-primary)] focus:outline-none"
              />
              <button
                onClick={handleCopy}
                className="cursor-pointer shrink-0 text-[var(--color-text-muted)] transition-colors hover:text-[var(--color-text-primary)]"
                aria-label={t('Copy link')}
              >
                {copied ? <Check className="h-4 w-4 text-[var(--color-success)]" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>

            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] px-4 py-2 text-sm font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]"
            >
              <ExternalLink className="h-4 w-4" />
              {t('Open preview')}
            </a>

            {extra}

            {setEnabled ? (
              <div className="flex items-center justify-between">
                <span className="text-sm text-[var(--color-text-secondary)]">
                   {t('Link is')} {link.enabled ? t('active') : t('disabled')}
                 </span>
                 <button
                   onClick={handleToggle}
                   disabled={loading}
                   className={`relative inline-flex h-6 w-11 cursor-pointer items-center rounded-full transition-colors ${
                     link.enabled ? 'bg-[var(--color-primary)]' : 'bg-[var(--color-border)]'
                   }`}
                   aria-label={link.enabled ? t('Disable link') : t('Enable link')}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      link.enabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            ) : (
              revokeLink && (
                <Button variant="danger" onClick={handleRevoke} loading={loading} className="w-full">
                  {t('Disable link')}
                </Button>
              )
            )}
          </div>
        )}
      </div>
    </div>
  )
}
