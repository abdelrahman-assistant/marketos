'use client'

import { useState, useCallback, useEffect } from 'react'
import { UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { InviteMemberModal } from '@/components/InviteMemberModal'
import { MemberList } from '@/components/MemberList'
import { getWorkspaceMembers, type MemberWithProfile } from '@/lib/actions/members'

interface MembersSectionProps {
  workspaceId: string
  currentRole: 'owner' | 'editor' | 'viewer' | null
}

export function MembersSection({ workspaceId, currentRole }: MembersSectionProps) {
  const [showInvite, setShowInvite] = useState(false)
  const [members, setMembers] = useState<MemberWithProfile[]>([])
  const [loading, setLoading] = useState(true)
  const isOwner = currentRole === 'owner'

  const fetchMembers = useCallback(async () => {
    setLoading(true)
    try {
      const result = await getWorkspaceMembers(workspaceId)
      setMembers(result)
    } catch {
      // silently fail
    } finally {
      setLoading(false)
    }
  }, [workspaceId])

  useEffect(() => {
    fetchMembers()
  }, [fetchMembers])

  if (!isOwner) return null

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">Members</h2>
        {isOwner && (
          <Button variant="secondary" onClick={() => setShowInvite(true)}>
            <UserPlus className="h-4 w-4" />
            Invite member
          </Button>
        )}
      </div>

      <Card>
        <MemberList
          members={members}
          currentRole={currentRole}
          workspaceId={workspaceId}
          onUpdate={fetchMembers}
        />
      </Card>

      {showInvite && (
        <InviteMemberModal
          workspaceId={workspaceId}
          onClose={() => {
            setShowInvite(false)
            fetchMembers()
          }}
        />
      )}
    </div>
  )
}
