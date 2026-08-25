'use client'

import { useState, useCallback } from 'react'
import { X, UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import { createMember } from '@/lib/actions/members'
import { allowedRolesForInvite } from '@/lib/permissions'
import type { WorkspaceRole } from '@/types/roles'
import { useI18n } from '@/components/I18nProvider'


const ROLE_HINTS: Record<WorkspaceRole, string> = {
  admin: 'Manages workspaces, assigns managers, and controls organization settings',
  manager: 'Runs daily marketing operations, creates employee accounts, and manages content',
  employee: 'Can only see and work on assigned tasks and content',
}

const ROLE_DISPLAY: Record<WorkspaceRole, string> = {
  admin: 'Admin',
  manager: 'Manager',
  employee: 'Employee',
}

interface CreateMemberModalProps {
  workspaceId: string
  currentRole: WorkspaceRole | null
  onClose: () => void
  onCreated: (status: 'created' | 'existing') => void
}

export function CreateMemberModal({ workspaceId, currentRole, onClose, onCreated }: CreateMemberModalProps) {
  const { t } = useI18n()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<WorkspaceRole>('employee')
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()

  const allowedRoles = allowedRolesForInvite(currentRole)

  const handleCreate = useCallback(async () => {
    if (!name.trim()) {
      toast('error', t('Name is required'))
      return
    }
    if (!email.includes('@')) {
      toast('error', t('Please enter a valid email address'))
      return
    }
    if (password.length < 6) {
      toast('error', t('Password must be at least 6 characters'))
      return
    }
    setLoading(true)
    try {
      const result = await createMember(workspaceId, { name, email, password, role })
      toast(
        'success',
        result.status === 'created'
          ? t('Account created — {name} can now sign in', { name: name.trim() })
          : t('{email} already had an account and is now a member', { email }),
      )
      onCreated(result.status)
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('Failed to create member'))
      setLoading(false)
    }
  }, [name, email, password, role, workspaceId, toast, onCreated])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30" onClick={onClose}>
      <div
        className="w-full max-w-md mx-4 rounded-[var(--radius-lg)] bg-[var(--color-surface)] border border-[var(--color-border)] p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">{t('Create member')}</h2>
          <button
            onClick={onClose}
            className="cursor-pointer text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1.5">
              {t('Full name')}
            </label>
            <Input
              placeholder={t('Jane Cooper')}
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
            />
          </div>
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
            <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1.5">
              {t('Temporary password')}
            </label>
            <Input
              type="password"
              placeholder={t('At least 6 characters')}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <p className="text-[10px] text-[var(--color-text-muted)] mt-1">
              {t('Share this with the member — they can change it after signing in.')}
            </p>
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
            <Button onClick={handleCreate} loading={loading}>
              <UserPlus className="h-4 w-4" />
              {t('Create member')}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}