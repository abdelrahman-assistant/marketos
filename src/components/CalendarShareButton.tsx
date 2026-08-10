'use client'

import { useState, useRef, useEffect } from 'react'
import { Share2, Link2, FileDown, UserPlus, Check } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { ShareModal } from './ShareModal'
import { useToast } from '@/components/ui/Toast'

interface CalendarShareButtonProps {
  workspaceId: string
}

export function CalendarShareButton({ workspaceId }: CalendarShareButtonProps) {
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

  const handleCopyLink = () => {
    const url = window.location.href
    navigator.clipboard.writeText(url)
    setCopied(true)
    toast('success', 'Calendar link copied to clipboard')
    setTimeout(() => setCopied(false), 2000)
    setMenuOpen(false)
  }

  const handleExportPDF = () => {
    setMenuOpen(false)
    toast('info', 'Preparing print/PDF view...')
    setTimeout(() => {
      window.print()
    }, 300)
  }

  const handleInvite = () => {
    setMenuOpen(false)
    setModalOpen(true)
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
        Share
      </Button>

      {menuOpen && (
        <div className="absolute right-0 mt-2 w-56 origin-top-right rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-2xl p-1.5 z-50 animate-in fade-in-0 zoom-in-95 duration-150">
          <button
            onClick={handleCopyLink}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-surface-secondary)] transition-colors cursor-pointer"
          >
            {copied ? <Check className="h-4 w-4 text-[var(--color-primary)]" /> : <Link2 className="h-4 w-4 text-[var(--color-text-muted)]" />}
            <span>Copy shareable link</span>
          </button>

          <button
            onClick={handleExportPDF}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-surface-secondary)] transition-colors cursor-pointer"
          >
            <FileDown className="h-4 w-4 text-[var(--color-text-muted)]" />
            <span>Export as PDF</span>
          </button>

          <button
            onClick={handleInvite}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-surface-secondary)] transition-colors cursor-pointer"
          >
            <UserPlus className="h-4 w-4 text-[var(--color-text-muted)]" />
            <span>Invite team member</span>
          </button>
        </div>
      )}

      <ShareModal
        workspaceId={workspaceId}
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Share calendar"
        description="Generate a public link to share your calendar with clients or team members. Anyone with the link can view your scheduled content."
        path="/share/calendar"
      />
    </div>
  )
}