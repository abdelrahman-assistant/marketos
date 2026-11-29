'use client'

// FUTURE FEATURE — email-based invitations (deferred).
// Manual user creation (CreateMemberModal) is the current MVP flow. This modal
// is preserved for the future email-delivery integration (e.g. Resend) and is
// intentionally not wired into the Members page — do not delete it.
import { useState, useCallback } from 'react'
import { X, Send, Copy, Check } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import { inviteMember } from '@/lib/actions/members'
import { allowedRolesForInvite } from '@/lib/permissions'
import type { WorkspaceRole } from '@/types/roles'
import { useI18n } from '@/components/I18nProvider'


const ROLE_HINTS: Record<WorkspaceRole, string> = {
  admin: 'Manages workspaces, assigns managers, and controls organization settings',
  manager: 'Runs daily marketing operations, invites employees, and manages content',
  employee: 'Can only see and work on assigned tasks and content',
}

const ROLE_DISPLAY: Record<WorkspaceRole, string> = {
  admin: 'Admin',
  manager: 'Manager',
  employee: 'Employee',
}

interface InviteMemberModalProps {
  workspaceId: string
  currentRole: WorkspaceRole | null
  onClose: () => void
}

export function InviteMemberModal({ workspaceId, currentRole, onClose }: InviteMemberModalProps) {
  const { t } = useI18n()
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<WorkspaceRole>('employee')
  const [loading, setLoading] = useState(false)
  const [inviteUrl, setInviteUrl] = useState<string | null>(null)
  const [sentByEmail, setSentByEmail] = useState(false)
  const [copied, setCopied] = useState(false)
  const { toast } = useToast()

  const allowedRoles = allowedRolesForInvite(currentRole)

  const handleInvite = useCallback(async () => {
    if (!email.includes('@')) {
      toast('error', t('Please enter a valid email address'))
      return
    }
    setLoading(true)
    try {
      const result = await inviteMember(workspaceId, email, role)
      if (result.sentByEmail) {
        setSentByEmail(true)
        toast('success', t('Invitation sent'))
      } else {
        setInviteUrl(result.inviteUrl)
        toast('success', t('Invitation created'))
      }
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('Failed to create invitation'))
    } finally {
      setLoading(false)
    }
  }, [email, role, workspaceId, toast, t])

  const handleCopy = useCallback(async () => {
    if (inviteUrl) {
      await navigator.clipboard.writeText(inviteUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }, [inviteUrl])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black" onClick={onClose}>
      <div
        className="w-full max-w-md mx-4 rounded-[var(--radius-lg)] bg-[var(--color-surface)] border border-[var(--color-border)] p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">{t('Invite member')}</h2>
          <button
            onClick={onClose}
            className="cursor-pointer text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {inviteUrl || sentByEmail ? (
          <div className="space-y-4">
            {sentByEmail ? (
              <div className="flex flex-col items-center py-2 text-center">
                <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-success)]/10">
                  <Check className="h-6 w-6 text-[var(--color-success)]" />
                </div>
                <p className="text-sm text-[var(--color-text-secondary)]">
                  {t('Invitation email sent to')}{' '}
                  <strong className="text-[var(--color-text-primary)]">{email}</strong>{t('. They&apos;ll use the link in the email to join.')}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-[var(--color-text-secondary)]">
                  {t('This person already has an account. Share this link with')}{' '}
                  <strong className="text-[var(--color-text-primary)]">{email}</strong> {t('to let them join:')}
                </p>
                <div className="flex items-center gap-2">
                  <input
                    readOnly
                    value={inviteUrl!}
                    className="flex-1 text-xs p-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)] text-[var(--color-text-primary)] truncate"
                  />
                  <Button variant="secondary" onClick={handleCopy}>
                    {copied ? <Check className="h-4 w-4 text-[var(--color-success)]" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
            )}
            <div className="flex justify-end">
              <Button variant="ghost" onClick={onClose}>
                {t('Done')}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1.5">
                {t('Email address')}
              </label>
              <Input
                type="email"
                placeholder={t('colleague@example.com')}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1.5">{t('Role')}</label>
              <div className="flex items-center gap-1 border border-[var(--color-border)] rounded-[var(--radius-md)] p-0.5">
                {allowedRoles.map((r) => (
                  <button
                    key={r}
                    onClick={() => setRole(r)}
                    className={`cursor-pointer flex-1 text-xs px-3 py-1.5 rounded-[var(--radius-sm)] font-medium transition-colors capitalize ${
                      role === r
                        ? 'bg-[var(--color-primary)] text-white'
                        : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                    }`}
                  >
                  {t(ROLE_DISPLAY[r])}
                </button>
              ))}
            </div>
              <p className="text-[10px] text-[var(--color-text-muted)] mt-1">{t(ROLE_HINTS[role])}</p>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={onClose}>
                {t('Cancel')}
              </Button>
              <Button onClick={handleInvite} loading={loading}>
                <Send className="h-4 w-4" />
                {t('Send invite')}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}