'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { Share2, Link2, FileDown, Check } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { ShareDialog, type ShareDialogLink } from './ShareDialog'
import { useToast } from '@/components/ui/Toast'
import { getShareLink, createShareLink, toggleShareLink } from '@/lib/actions/shared-links'
import { must } from '@/lib/action-result'
import type { SharedLink } from '@/types'
import { useI18n } from '@/components/I18nProvider'


interface CalendarShareButtonProps {
  workspaceId: string
}

export function CalendarShareButton({ workspaceId }: CalendarShareButtonProps) {
  const { t } = useI18n()
  const [menuOpen, setMenuOpen] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const { toast } = useToast()

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const toLink = (row: SharedLink): ShareDialogLink => ({
    url: `${window.location.origin}/share/calendar/${row.slug}`,
    enabled: row.is_active,
  })

  const loadLink = useCallback(async (): Promise<ShareDialogLink | null> => {
    const row = must(await getShareLink(workspaceId))
    return row ? toLink(row) : null
  }, [workspaceId])

  const createLink = useCallback(async (): Promise<ShareDialogLink> => {
    const row = must(await createShareLink(workspaceId))
    return toLink(row)
  }, [workspaceId])

  const setEnabled = useCallback(
    async (enabled: boolean) => {
      const row = must(await getShareLink(workspaceId))
      if (row) await toggleShareLink(row.id, enabled)
    },
    [workspaceId],
  )

  const handleCopyShareLink = useCallback(async () => {
    setMenuOpen(false)
    try {
      const row = must(await getShareLink(workspaceId))
      if (!row) {
        setModalOpen(true)
        return
      }
      await navigator.clipboard.writeText(`${window.location.origin}/share/calendar/${row.slug}`)
      setCopied(true)
      toast('success', t('Share link copied to clipboard'))
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast('error', t('Failed to copy share link'))
    }
  }, [workspaceId, toast])

  const handleExportPDF = () => {
    setMenuOpen(false)
    toast('info', t('Preparing print/PDF view...'))
    setTimeout(() => {
      window.print()
    }, 300)
  }

  return (
    <div className="relative inline-block text-left" ref={menuRef}>
      <Button
        variant="secondary"
        size="sm"
        onClick={() => setMenuOpen((prev) => !prev)}
        className="gap-1.5"
      >
        <Share2 className="h-4 w-4 text-[var(--color-primary)]" />
        {t('Share')}
      </Button>

      {menuOpen && (
        <div className="absolute end-0 max-w-[calc(100vw-1rem)] z-50 mt-2 w-56 origin-top-right rtl:origin-top-left animate-in fade-in-0 zoom-in-95 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-1.5 shadow-2xl duration-150">
          <button
            onClick={handleCopyShareLink}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface-secondary)]"
          >
            {copied ? <Check className="h-4 w-4 text-[var(--color-primary)]" /> : <Link2 className="h-4 w-4 text-[var(--color-text-muted)]" />}
            <span>{t('Copy share link')}</span>
          </button>

          <button
            onClick={() => {
              setMenuOpen(false)
              setModalOpen(true)
            }}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface-secondary)]"
          >
            <Share2 className="h-4 w-4 text-[var(--color-text-muted)]" />
            <span>{t('Manage share link')}</span>
          </button>

          <button
            onClick={handleExportPDF}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface-secondary)]"
          >
            <FileDown className="h-4 w-4 text-[var(--color-text-muted)]" />
            <span>{t('Export as PDF')}</span>
          </button>
        </div>
      )}

      <ShareDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={t('Share calendar')}
        description="Generate a public link to share your calendar with clients or stakeholders. Anyone with the link can view your scheduled content — they never get workspace access."
        resourceLabel="calendar"
        getLink={loadLink}
        createLink={createLink}
        setEnabled={setEnabled}
      />
    </div>
  )
}
