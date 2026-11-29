'use client'

// FUTURE FEATURE — email-based invitations (deferred).
// Manager assignment now happens through manual user creation
// (CreateMemberModal with the manager role). This modal is preserved for the
// future email-delivery integration — do not delete it.
import { useState, useCallback } from 'react'
import { X, Send, Copy, Check, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import { assignManagerToWorkspace } from '@/lib/actions/members'
import { useI18n } from '@/components/I18nProvider'


interface WorkspaceAssignModalProps {
  workspaceId: string
  onClose: () => void
}

export function WorkspaceAssignModal({ workspaceId, onClose }: WorkspaceAssignModalProps) {
  const { t } = useI18n()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [inviteUrl, setInviteUrl] = useState<string | null>(null)
  const [sentByEmail, setSentByEmail] = useState(false)
  const [copied, setCopied] = useState(false)
  const { toast } = useToast()

  const handleAssign = useCallback(async () => {
    if (!email.includes('@')) {
      toast('error', t('Please enter a valid email address'))
      return
    }
    setLoading(true)
    try {
      const result = await assignManagerToWorkspace(workspaceId, email)
      if (result.sentByEmail) {
        setSentByEmail(true)
        toast('success', t('Manager invited'))
      } else {
        setInviteUrl(result.inviteUrl)
        toast('success', t('Manager assigned'))
      }
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('Failed to assign manager'))
    } finally {
      setLoading(false)
    }
  }, [email, workspaceId, toast, t])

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
          <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">{t('Assign a manager')}</h2>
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
                  {t('Manager invitation sent to')}{' '}
                  <strong className="text-[var(--color-text-primary)]">{email}</strong>{t('. They&apos;ll use the link in the email to start managing this workspace.')}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-[var(--color-text-secondary)]">
                  {t('This person already has an account. Share this link to add them as a manager:')}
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
            <div className="flex items-start gap-3 rounded-[var(--radius-md)] border border-[var(--color-info)]/20 bg-[var(--color-info)]/5 p-3">
              <ShieldCheck className="h-4 w-4 text-[var(--color-info)] shrink-0 mt-0.5" />
              <p className="text-xs text-[var(--color-text-secondary)]">
                {t('Managers run this workspace: invite employees, manage content, and keep operations moving. Only the workspace owner can assign managers.')}
              </p>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1.5">
                {t('Manager email')}
              </label>
              <Input
                type="email"
                placeholder={t('manager@example.com')}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={onClose}>
                {t('Cancel')}
              </Button>
              <Button onClick={handleAssign} loading={loading}>
                <Send className="h-4 w-4" />
                {t('Assign manager')}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}