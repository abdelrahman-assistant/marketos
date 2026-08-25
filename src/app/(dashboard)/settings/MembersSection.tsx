'use client'

import { TeamPage } from '@/components/members/TeamPage'
import type { WorkspaceRole } from '@/types/roles'
import { useI18n } from '@/components/I18nProvider'


interface MembersSectionProps {
  workspaceId: string
  currentRole: WorkspaceRole | null
}

export function MembersSection({ workspaceId, currentRole }: MembersSectionProps) {
  const { t } = useI18n()
  const canManage = currentRole === 'admin' || currentRole === 'manager'

  if (!canManage) return null

  return (
    <div>
      <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-4">{t('Members')}</h2>
      <TeamPage workspaceId={workspaceId} currentRole={currentRole} />
    </div>
  )
}