'use client'

import { useState, useCallback } from 'react'
import { Trash2, Shield, User, Mail, Clock } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { removeMember, changeMemberRole, type MemberWithProfile } from '@/lib/actions/members'

interface MemberListProps {
  members: MemberWithProfile[]
  currentRole: 'owner' | 'editor' | 'viewer' | null
  workspaceId: string
  onUpdate: () => void
}

export function MemberList({ members, currentRole, workspaceId, onUpdate }: MemberListProps) {
  const [removing, setRemoving] = useState<string | null>(null)
  const [changing, setChanging] = useState<string | null>(null)
  const { toast } = useToast()
  const isOwner = currentRole === 'owner'

  const handleRemove = useCallback(async (memberId: string) => {
    setRemoving(memberId)
    try {
      await removeMember(workspaceId, memberId)
      toast('success', 'Member removed')
      onUpdate()
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to remove member')
    } finally {
      setRemoving(null)
    }
  }, [workspaceId, toast, onUpdate])

  const handleRoleChange = useCallback(async (memberId: string, newRole: 'editor' | 'viewer') => {
    setChanging(memberId)
    try {
      await changeMemberRole(workspaceId, memberId, newRole)
      toast('success', `Role changed to ${newRole}`)
      onUpdate()
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to change role')
    } finally {
      setChanging(null)
    }
  }, [workspaceId, toast, onUpdate])

  if (members.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 border border-dashed border-[var(--color-border)] rounded-[var(--radius-lg)]">
        <User className="h-8 w-8 text-[var(--color-text-muted)] mb-2" />
        <p className="text-sm text-[var(--color-text-muted)]">No members yet</p>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {members.map((member) => {
        const isPending = !member.accepted_at
        return (
          <div
            key={member.id}
            className="flex items-center justify-between rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-9 w-9 rounded-full bg-[var(--color-primary)]/10 flex items-center justify-center shrink-0">
                {member.display_name ? (
                  <span className="text-sm font-medium text-[var(--color-primary)]">{member.display_name.charAt(0).toUpperCase()}</span>
                ) : (
                  <User className="h-4 w-4 text-[var(--color-text-muted)]" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-[var(--color-text-primary)] truncate">
                    {member.display_name || 'Invited user'}
                  </p>
                  {member.role === 'owner' && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[var(--color-primary)]/10 text-[var(--color-primary)] font-medium">Owner</span>
                  )}
                  {isPending && member.role !== 'owner' && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[var(--color-warning)]/10 text-[var(--color-warning)] font-medium">Pending</span>
                  )}
                </div>
                <p className="text-xs text-[var(--color-text-muted)] truncate">
                  {member.email || 'No email'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {member.role !== 'owner' && isOwner && (
                <>
                  <div className="flex items-center gap-1 border border-[var(--color-border)] rounded-[var(--radius-md)] p-0.5">
                    <button
                      onClick={() => handleRoleChange(member.id, 'editor')}
                      disabled={changing === member.id}
                      className={`cursor-pointer text-[10px] px-2 py-1 rounded-[var(--radius-sm)] font-medium transition-colors ${
                        member.role === 'editor'
                          ? 'bg-[var(--color-primary)] text-white'
                          : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                      }`}
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleRoleChange(member.id, 'viewer')}
                      disabled={changing === member.id}
                      className={`cursor-pointer text-[10px] px-2 py-1 rounded-[var(--radius-sm)] font-medium transition-colors ${
                        member.role === 'viewer'
                          ? 'bg-[var(--color-primary)] text-white'
                          : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                      }`}
                    >
                      View
                    </button>
                  </div>
                  <Button
                    variant="ghost"
                    loading={removing === member.id}
                    onClick={() => handleRemove(member.id)}
                  >
                    <Trash2 className="h-4 w-4 text-[var(--color-danger)]" />
                  </Button>
                </>
              )}
              {member.role !== 'owner' && !isOwner && (
                <span className={`text-xs capitalize ${
                  member.role === 'editor' ? 'text-[var(--color-info)]' : 'text-[var(--color-text-muted)]'
                }`}>
                  {member.role}
                </span>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
