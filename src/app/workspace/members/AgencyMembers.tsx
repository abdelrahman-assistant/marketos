'use client'

import { useCallback, useState } from 'react'
import { KeyRound, Trash2, User, UserPlus, X } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useToast } from '@/components/ui/Toast'
import { useConfirm } from '@/components/ui/ConfirmProvider'
import { useI18n } from '@/components/I18nProvider'
import { CreateMemberModal } from '@/components/members/CreateMemberModal'
import { RoleBadge } from '@/components/members/RoleBadge'
import {
  getAgencyMembers,
  setAgencyMemberAccess,
  resetAgencyMemberPassword,
  removeMember,
  type AgencyMember,
  type OwnedWorkspace,
} from '@/lib/actions/members'
import type { WorkspaceRole } from '@/types/roles'

type Data = { workspaces: OwnedWorkspace[]; members: AgencyMember[] }
type Draft = Record<string, WorkspaceRole | null>

export function AgencyMembers({ initial, workspaceId }: { initial: Data; workspaceId?: string }) {
  const { t } = useI18n()
  const { toast } = useToast()
  const { confirm, askText } = useConfirm()
  const [data, setData] = useState<Data>(initial)
  const [showCreate, setShowCreate] = useState(false)
  const [editing, setEditing] = useState<AgencyMember | null>(null)
  const [removingKey, setRemovingKey] = useState<string | null>(null)

  const refresh = useCallback(async () => setData(await getAgencyMembers()), [])
  const visibleMembers = workspaceId ? data.members.filter((m) => m.assignments.some((a) => a.workspace_id === workspaceId)) : data.members
  const wsName = (id: string) => data.workspaces.find((w) => w.id === id)?.name ?? ''

  const resetPassword = async (m: AgencyMember) => {
    if (!m.user_id) return
    const pw = await askText({ title: t('Reset password'), message: t('Set a new password for this member.'), label: t('New password'), placeholder: t('At least 6 characters'), type: 'password', minLength: 6, confirmLabel: t('Reset password'), tone: 'primary' })
    if (pw === null) return
    const r = await resetAgencyMemberPassword(m.user_id, pw)
    toast(r.ok ? 'success' : 'error', r.ok ? t('Password reset — share the new password with the member') : r.error)
  }

  const removeMemberFromWorkspace = async (m: AgencyMember) => {
    const wsId = workspaceId ?? m.assignments[0]?.workspace_id
    const assignment = m.assignments.find((a) => a.workspace_id === wsId)
    if (!wsId || !assignment) return
    if (!(await confirm({ title: t('Remove this member from the workspace?'), confirmLabel: t('Remove'), tone: 'danger' }))) return
    const key = m.user_id ?? m.email ?? assignment.member_id
    setRemovingKey(key)
    const r = await removeMember(wsId, assignment.member_id)
    setRemovingKey(null)
    toast(r.ok ? 'success' : 'error', r.ok ? t('Member removed') : r.error)
    if (r.ok) await refresh()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">{t('Members')}</h1>
          <p className="mt-0.5 text-sm text-[var(--color-text-muted)]">
            {t('Create a member once, then choose which workspaces they can access.')}
          </p>
        </div>
        <Button onClick={() => setShowCreate(true)}>
          <UserPlus className="h-4 w-4" />
          {t('Create member')}
        </Button>
      </div>

      <Card>
        {visibleMembers.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border)] px-6 py-10 text-center">
            <User className="mb-2 h-8 w-8 text-[var(--color-text-muted)]" />
            <p className="text-sm font-semibold text-[var(--color-text-primary)]">{t('No members yet')}</p>
            <p className="mt-1 max-w-[340px] text-xs leading-relaxed text-[var(--color-text-muted)]">
              {t('Add your first team member to assign them tasks and content.')}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {visibleMembers.map((m) => (
              <div
                key={m.user_id ?? m.email}
                className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-[var(--color-text-primary)]">
                    {m.display_name || t('Invited user')}
                    {m.pending && (
                      <span className="ms-2 rounded-full bg-[var(--color-warning)]/10 px-2 py-0.5 text-[10px] font-medium text-[var(--color-warning)]">
                        {t('Pending')}
                      </span>
                    )}
                  </p>
                  {m.job_title && (
                    <p className="truncate text-xs font-medium text-[var(--color-text-secondary)]">{m.job_title}</p>
                  )}
                  <p className="truncate text-xs text-[var(--color-text-muted)]" dir="ltr" style={{ textAlign: 'start' }}>{m.email || t('No email')}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {m.assignments.map((a) => (
                      <span
                        key={a.workspace_id}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-secondary)] py-0.5 ps-2.5 pe-1 text-xs text-[var(--color-text-secondary)]"
                      >
                        {wsName(a.workspace_id)}
                        <RoleBadge role={a.role} />
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Button variant="secondary" onClick={() => setEditing(m)}>{t('Manage access')}</Button>
                  {m.user_id && (
                    <Button variant="ghost" onClick={() => resetPassword(m)} aria-label={t('Reset password')} title={t('Reset password')}>
                      <KeyRound className="h-4 w-4 text-[var(--color-text-muted)]" />
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    loading={removingKey === (m.user_id ?? m.email)}
                    onClick={() => removeMemberFromWorkspace(m)}
                    aria-label={t('Remove')}
                    title={t('Remove')}
                  >
                    <Trash2 className="h-4 w-4 text-[var(--color-danger)]" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {showCreate && data.workspaces.length > 0 && (
        <CreateMemberModal
          workspaceId={workspaceId ?? data.workspaces[0].id}
          currentRole="admin"
          ownedWorkspaces={data.workspaces}
          onClose={() => setShowCreate(false)}
          onCreated={() => { setShowCreate(false); refresh() }}
        />
      )}
      {editing && (
        <AccessModal
          member={editing}
          workspaces={data.workspaces}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); refresh() }}
        />
      )}
    </div>
  )
}

function AccessModal({ member, workspaces, onClose, onSaved }: {
  member: AgencyMember
  workspaces: OwnedWorkspace[]
  onClose: () => void
  onSaved: () => void
}) {
  const { t } = useI18n()
  const { toast } = useToast()
  const [busy, setBusy] = useState(false)
  const [draft, setDraft] = useState<Draft>(() => {
    const d: Draft = {}
    for (const w of workspaces) d[w.id] = member.assignments.find((a) => a.workspace_id === w.id)?.role ?? null
    return d
  })
  const chosen = Object.entries(draft).filter(([, r]) => r) as [string, WorkspaceRole][]

  const save = async () => {
    if (!member.user_id) return
    setBusy(true)
    const r = await setAgencyMemberAccess(member.user_id, chosen.map(([workspaceId, role]) => ({ workspaceId, role })))
    setBusy(false)
    if (!r.ok) return toast('error', r.error)
    toast('success', r.data.removedAll ? t('Member removed') : t('Access updated'))
    onSaved()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs" onClick={onClose}>
      <div
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-1 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">{t('Manage access')}</h2>
          <button onClick={onClose} className="cursor-pointer text-[var(--color-text-muted)]" aria-label={t('Close')}>
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mb-4 text-xs text-[var(--color-text-muted)]">{member.display_name || member.email}</p>
        <div className="space-y-2">
          {workspaces.map((w) => {
            const role = draft[w.id]
            return (
              <div key={w.id} className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--color-border)] p-2.5">
                <label className="flex min-w-0 cursor-pointer items-center gap-2.5 text-sm text-[var(--color-text-primary)]">
                  <input
                    type="checkbox"
                    checked={!!role}
                    onChange={(e) => setDraft((d) => ({ ...d, [w.id]: e.target.checked ? 'employee' : null }))}
                    className="h-4 w-4 accent-[var(--color-primary)]"
                  />
                  <span className="truncate">{w.name}</span>
                </label>
                <select
                  disabled={!role}
                  value={role ?? 'employee'}
                  onChange={(e) => setDraft((d) => ({ ...d, [w.id]: e.target.value as WorkspaceRole }))}
                  className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1 text-xs text-[var(--color-text-primary)] disabled:opacity-40"
                >
                  <option value="manager">{t('Manager')}</option>
                  <option value="employee">{t('Employee')}</option>
                </select>
              </div>
            )
          })}
        </div>
        {chosen.length === 0 && (
          <p className="mt-3 flex items-start gap-1.5 text-xs text-[var(--color-danger)]">
            <Trash2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {t('With no workspace selected, this member and their account are removed.')}
          </p>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>{t('Cancel')}</Button>
          <Button loading={busy} onClick={save}>{t('Save')}</Button>
        </div>
      </div>
    </div>
  )
}
