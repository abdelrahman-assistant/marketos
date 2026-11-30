'use client'

import { useState, useCallback, useEffect } from 'react'
import { UserPlus, User } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { getWorkspaceMembers, type MemberWithProfile, type OwnedWorkspace } from '@/lib/actions/members'
import { allowedRolesForInvite } from '@/lib/permissions'
import type { WorkspaceRole } from '@/types/roles'
import { MemberRow } from './MemberRow'
import { CreateMemberModal } from './CreateMemberModal'
import { useI18n } from '@/components/I18nProvider'

interface TeamPageProps {
  workspaceId: string
  currentRole: WorkspaceRole | null
  ownedWorkspaces?: OwnedWorkspace[]
  initialMembers?: MemberWithProfile[]
}

const ROLE_LEGEND: { role: WorkspaceRole; description: string }[] = [
  { role: 'admin', description: 'Organization owner — creates workspaces, creates member accounts' },
  { role: 'manager', description: 'Runs the workspace — creates employee accounts, manages content' },
  { role: 'employee', description: 'Sees only assigned work in this workspace' },
]
const ROLE_LABELS: Record<WorkspaceRole, string> = {
  admin: 'Admin',
  manager: 'Manager',
  employee: 'Employee',
}

export function TeamPage({ workspaceId, currentRole, ownedWorkspaces, initialMembers }: TeamPageProps) {
  const { t } = useI18n()
  const [members, setMembers] = useState<MemberWithProfile[]>(initialMembers ?? [])
  const [loading, setLoading] = useState(!initialMembers)
  const [showCreate, setShowCreate] = useState(false)

  const canCreate = allowedRolesForInvite(currentRole).length > 0

  const fetchMembers = useCallback(async () => {
    setLoading(true)
    setMembers(await getWorkspaceMembers(workspaceId))
    setLoading(false)
  }, [workspaceId])

  useEffect(() => {
    // Server already sent the members with the page.
    if (initialMembers) {
      getWorkspaceMembers(workspaceId).then(setMembers).catch(() => {})
      return
    }
    let cancelled = false
    getWorkspaceMembers(workspaceId)
      .then((result) => {
        if (!cancelled) {
          setMembers(result)
          setLoading(false)
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [workspaceId, initialMembers])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">{t('Members')}</h1>
          <p className="mt-0.5 text-sm text-[var(--color-text-muted)]">
            {members.length} {members.length === 1 ? t('member') : t('members')}
          </p>
        </div>
        {canCreate && (
          <Button onClick={() => setShowCreate(true)}>
            <UserPlus className="h-4 w-4" />
            {t('Create member')}
          </Button>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {ROLE_LEGEND.map(({ role, description }) => (
          <div
            key={role}
            className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/60 p-3.5"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-secondary)] mb-1">{t(ROLE_LABELS[role])}</p>
            <p className="text-xs leading-relaxed text-[var(--color-text-muted)]">{t(description)}</p>
          </div>
        ))}
      </div>

      <Card>
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <p className="text-sm text-[var(--color-text-muted)]">{t('Loading members…')}</p>
          </div>
        ) : members.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-10 border border-dashed border-[var(--color-border)] rounded-[var(--radius-lg)] text-center">
            <User className="h-8 w-8 text-[var(--color-text-muted)] mb-2" />
            <p className="text-sm font-semibold text-[var(--color-text-primary)]">{t('No members yet')}</p>
            <p className="mt-1 max-w-[340px] text-xs leading-relaxed text-[var(--color-text-muted)]">
              {t('Add your first team member to assign them tasks and content.')}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {members.map((member) => (
              <MemberRow
                key={member.id}
                member={member}
                currentRole={currentRole ?? 'employee'}
                workspaceId={workspaceId}
                onUpdate={fetchMembers}
              />
            ))}
          </div>
        )}
      </Card>

      {showCreate && (
        <CreateMemberModal
          workspaceId={workspaceId}
          currentRole={currentRole}
          ownedWorkspaces={ownedWorkspaces}
          onClose={() => setShowCreate(false)}
          onCreated={() => {
            setShowCreate(false)
            fetchMembers()
          }}
        />
      )}
    </div>
  )
}