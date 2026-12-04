'use client'

import { useState, useCallback } from 'react'
import { Trash2, User, Crown, KeyRound } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { useConfirm } from '@/components/ui/ConfirmProvider'
import { removeMember, changeMemberRole, resetMemberPassword, type MemberWithProfile } from '@/lib/actions/members'
import { hasPermission } from '@/lib/permissions'
import type { WorkspaceRole } from '@/types/roles'
import { RoleBadge } from './RoleBadge'
import { useI18n } from '@/components/I18nProvider'
import { fmtDate } from '@/lib/format-localized'


interface MemberRowProps {
  member: MemberWithProfile
  currentRole: WorkspaceRole
  workspaceId: string
  onUpdate: () => void
}

export function MemberRow({ member, currentRole, workspaceId, onUpdate }: MemberRowProps) {
  const { t } = useI18n()
  const [removing, setRemoving] = useState(false)
  const [changing, setChanging] = useState(false)
  const [resetting, setResetting] = useState(false)
  const { toast } = useToast()
  const { askText } = useConfirm()

  const isOrgAdmin = member.role === 'admin'
  const isPending = !member.accepted_at
  const isManager = member.role === 'manager'

  const canRemove =
    !isOrgAdmin &&
    (isManager
      ? hasPermission(currentRole, 'members:remove:manager')
      : hasPermission(currentRole, 'members:remove:employee'))

  const canResetPassword = Boolean(member.user_id) && canRemove

  const handleRemove = useCallback(async () => {
    setRemoving(true)
    const r = await removeMember(workspaceId, member.id)
    if (r.ok) {
      toast('success', t('Member removed'))
      onUpdate()
    } else {
      toast('error', r.error)
      setRemoving(false)
    }
  }, [workspaceId, member.id, toast, onUpdate, t, askText])

  const handleRoleChange = useCallback(async (newRole: WorkspaceRole) => {
    setChanging(true)
    const r = await changeMemberRole(workspaceId, member.id, newRole)
    if (r.ok) {
      toast('success', t('Role changed to {role}', { role: newRole }))
      onUpdate()
    } else {
      toast('error', r.error)
      setChanging(false)
    }
  }, [workspaceId, member.id, toast, onUpdate, t, askText])

  const handleResetPassword = useCallback(async () => {
    const newPassword = await askText({ title: t('Reset password'), message: t('Set a new password for this member.'), label: t('New password'), placeholder: t('At least 6 characters'), type: 'password', minLength: 6, confirmLabel: t('Reset password'), tone: 'primary' })
    if (newPassword === null) return
    setResetting(true)
    const r = await resetMemberPassword(workspaceId, member.id, newPassword)
    if (r.ok) {
      toast('success', t('Password reset — share the new password with the member'))
      onUpdate()
    } else {
      toast('error', r.error)
      setResetting(false)
    }
  }, [workspaceId, member.id, toast, onUpdate, t, askText])

  return (
    <div className="flex items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
      <div className="flex items-center gap-3 min-w-0">
        <div className="h-9 w-9 rounded-full bg-[var(--color-primary)]/10 flex items-center justify-center shrink-0">
          {member.display_name ? (
            <span className="text-sm font-medium text-[var(--color-primary)]">
              {member.display_name.charAt(0).toUpperCase()}
            </span>
          ) : (
            <User className="h-4 w-4 text-[var(--color-text-muted)]" />
          )}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-medium text-[var(--color-text-primary)] truncate">
              {member.display_name || t('Invited user')}
            </p>
            <RoleBadge role={member.role} />
            {isOrgAdmin && (
              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[var(--color-text-muted)]">
                <Crown className="h-3 w-3" />
                {t('Workspace owner')}
              </span>
            )}
            {isPending && (
              <span className="inline-flex rounded-full bg-[var(--color-warning)]/10 px-2 py-0.5 text-[10px] font-medium text-[var(--color-warning)]">
                {t('Pending')}
              </span>
            )}
            {!isPending && (
              <span className="inline-flex rounded-full bg-[var(--color-success)]/10 px-2 py-0.5 text-[10px] font-medium text-[var(--color-success)]">
                {t('Active')}
              </span>
            )}
          </div>
          <p className="text-xs text-[var(--color-text-muted)] truncate">
            {member.email || t('No email')} {t('· Added')}{' '}
            {fmtDate(member.invited_at, { year: 'numeric', month: 'short', day: 'numeric' })}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {canChangeMemberRole(currentRole, member.role) && (
          <div className="flex items-center gap-1 border border-[var(--color-border)] rounded-[var(--radius-md)] p-0.5">
            <button
              onClick={() => handleRoleChange('manager')}
              disabled={changing || !isAdmin(currentRole)}
              className={`cursor-pointer text-[10px] px-2 py-1 rounded-[var(--radius-sm)] font-medium transition-colors ${
                isManager
                  ? 'bg-[var(--color-primary)] text-white'
                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] disabled:opacity-40 disabled:cursor-not-allowed'
              }`}
            >
              {t('Manager')}
            </button>
            <button
              onClick={() => handleRoleChange('employee')}
              disabled={changing}
              className={`cursor-pointer text-[10px] px-2 py-1 rounded-[var(--radius-sm)] font-medium transition-colors ${
                !isManager
                  ? 'bg-[var(--color-primary)] text-white'
                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              {t('Employee')}
            </button>
          </div>
        )}
        {canResetPassword && (
          <Button
            variant="ghost"
            loading={resetting}
            onClick={handleResetPassword}
            aria-label={`Reset password for ${member.display_name || member.email || 'member'}`}
            title={t('Reset password')}
          >
            <KeyRound className="h-4 w-4 text-[var(--color-text-muted)]" />
          </Button>
        )}
        {canRemove && (
          <Button
            variant="ghost"
            loading={removing}
            onClick={handleRemove}
            aria-label={`Remove ${member.display_name || member.email || 'member'}`}
          >
            <Trash2 className="h-4 w-4 text-[var(--color-danger)]" />
          </Button>
        )}
        {!isOrgAdmin && !canChangeMemberRole(currentRole, member.role) && !canRemove && (
          <span className="text-xs capitalize text-[var(--color-text-muted)]">{member.role}</span>
        )}
      </div>
    </div>
  )
}

function isAdmin(role: WorkspaceRole): boolean {
  return role === 'admin'
}

function canChangeMemberRole(currentRole: WorkspaceRole, targetRole: WorkspaceRole): boolean {
  return hasPermission(currentRole, 'members:change-role') && targetRole !== 'admin'
}