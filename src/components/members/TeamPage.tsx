'use client'

import { useState, useCallback, useEffect } from 'react'
import { UserPlus, ShieldCheck, User } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { getWorkspaceMembers, type MemberWithProfile } from '@/lib/actions/members'
import { allowedRolesForInvite } from '@/lib/permissions'
import type { WorkspaceRole } from '@/types/roles'
import { MemberRow } from './MemberRow'
import { InviteMemberModal } from './InviteMemberModal'
import { WorkspaceAssignModal } from './WorkspaceAssignModal'

interface TeamPageProps {
  workspaceId: string
  currentRole: WorkspaceRole | null
}

const ROLE_LEGEND: { role: WorkspaceRole; description: string }[] = [
  { role: 'admin', description: 'Organization owner — creates workspaces, assigns managers' },
  { role: 'manager', description: 'Runs the workspace — invites employees, manages content' },
  { role: 'employee', description: 'Sees only assigned work in this workspace' },
]

export function TeamPage({ workspaceId, currentRole }: TeamPageProps) {
  const [members, setMembers] = useState<MemberWithProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [showInvite, setShowInvite] = useState(false)
  const [showAssign, setShowAssign] = useState(false)

  const canInvite = allowedRolesForInvite(currentRole).length > 0
  const isAdmin = currentRole === 'admin'

  const fetchMembers = useCallback(async () => {
    setLoading(true)
    setMembers(await getWorkspaceMembers(workspaceId))
    setLoading(false)
  }, [workspaceId])

  useEffect(() => {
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
  }, [workspaceId])

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        {ROLE_LEGEND.map(({ role, description }) => (
          <div
            key={role}
            className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4"
          >
            <p className="text-sm font-semibold text-[var(--color-text-primary)] capitalize mb-1">{role}</p>
            <p className="text-xs text-[var(--color-text-muted)]">{description}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">Team</h2>
          <p className="text-xs text-[var(--color-text-muted)]">
            {members.length} member{members.length === 1 ? '' : 's'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isAdmin && (
            <Button variant="secondary" onClick={() => setShowAssign(true)}>
              <ShieldCheck className="h-4 w-4" />
              Assign manager
            </Button>
          )}
          {canInvite && (
            <Button onClick={() => setShowInvite(true)}>
              <UserPlus className="h-4 w-4" />
              Invite member
            </Button>
          )}
        </div>
      </div>

      <Card>
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <p className="text-sm text-[var(--color-text-muted)]">Loading members…</p>
          </div>
        ) : members.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 border border-dashed border-[var(--color-border)] rounded-[var(--radius-lg)]">
            <User className="h-8 w-8 text-[var(--color-text-muted)] mb-2" />
            <p className="text-sm text-[var(--color-text-muted)]">No members yet</p>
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

      {showInvite && (
        <InviteMemberModal
          workspaceId={workspaceId}
          currentRole={currentRole}
          onClose={() => {
            setShowInvite(false)
            fetchMembers()
          }}
        />
      )}
      {showAssign && (
        <WorkspaceAssignModal
          workspaceId={workspaceId}
          onClose={() => {
            setShowAssign(false)
            fetchMembers()
          }}
        />
      )}
    </div>
  )
}