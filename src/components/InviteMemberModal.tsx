'use client'

import { useState, useCallback } from 'react'
import { X, Send, Copy, Check } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import { inviteMember } from '@/lib/actions/members'

interface InviteMemberModalProps {
  workspaceId: string
  onClose: () => void
}

export function InviteMemberModal({ workspaceId, onClose }: InviteMemberModalProps) {
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<'editor' | 'viewer'>('editor')
  const [loading, setLoading] = useState(false)
  const [inviteUrl, setInviteUrl] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const { toast } = useToast()

  const handleInvite = useCallback(async () => {
    if (!email.includes('@')) {
      toast('error', 'Please enter a valid email address')
      return
    }
    setLoading(true)
    try {
      const result = await inviteMember(workspaceId, email, role)
      setInviteUrl(result.inviteUrl)
      toast('success', 'Invitation created')
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to create invitation')
    } finally {
      setLoading(false)
    }
  }, [email, role, workspaceId, toast])

  const handleCopy = useCallback(async () => {
    if (inviteUrl) {
      await navigator.clipboard.writeText(inviteUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }, [inviteUrl])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30" onClick={onClose}>
      <div
        className="w-full max-w-md mx-4 rounded-[var(--radius-lg)] bg-[var(--color-surface)] border border-[var(--color-border)] p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">Invite member</h2>
          <button onClick={onClose} className="cursor-pointer text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]">
            <X className="h-4 w-4" />
          </button>
        </div>

        {inviteUrl ? (
          <div className="space-y-4">
            <p className="text-sm text-[var(--color-text-secondary)]">
              Share this link with <strong className="text-[var(--color-text-primary)]">{email}</strong> to let them join:
            </p>
            <div className="flex items-center gap-2">
              <input
                readOnly
                value={inviteUrl}
                className="flex-1 text-xs p-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] text-[var(--color-text-primary)] truncate"
              />
              <Button variant="secondary" onClick={handleCopy}>
                {copied ? <Check className="h-4 w-4 text-[var(--color-success)]" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
            <div className="flex justify-end">
              <Button variant="ghost" onClick={onClose}>Done</Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1.5">Email address</label>
              <Input
                type="email"
                placeholder="colleague@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1.5">Role</label>
              <div className="flex items-center gap-1 border border-[var(--color-border)] rounded-[var(--radius-md)] p-0.5">
                <button
                  onClick={() => setRole('editor')}
                  className={`cursor-pointer flex-1 text-xs px-3 py-1.5 rounded-[var(--radius-sm)] font-medium transition-colors ${
                    role === 'editor'
                      ? 'bg-[var(--color-primary)] text-white'
                      : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  Editor
                </button>
                <button
                  onClick={() => setRole('viewer')}
                  className={`cursor-pointer flex-1 text-xs px-3 py-1.5 rounded-[var(--radius-sm)] font-medium transition-colors ${
                    role === 'viewer'
                      ? 'bg-[var(--color-primary)] text-white'
                      : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  Viewer
                </button>
              </div>
              <p className="text-[10px] text-[var(--color-text-muted)] mt-1">
                {role === 'editor' ? 'Can create and edit content' : 'Can view content only'}
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={onClose}>Cancel</Button>
              <Button onClick={handleInvite} loading={loading}>
                <Send className="h-4 w-4" />
                Send invite
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
