'use client'

import { useState, useCallback, useEffect } from 'react'
import { X, UserPlus, Building2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import { createMember, getOwnedWorkspaces, type OwnedWorkspace } from '@/lib/actions/members'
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
  ownedWorkspaces?: OwnedWorkspace[]
  onClose: () => void
  onCreated: (status: 'created' | 'existing') => void
}

export function CreateMemberModal({
  workspaceId,
  currentRole,
  ownedWorkspaces,
  onClose,
  onCreated,
}: CreateMemberModalProps) {
  const { t } = useI18n()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<WorkspaceRole>('employee')
  const [loading, setLoading] = useState(false)
  const [workspaces, setWorkspaces] = useState<OwnedWorkspace[]>(ownedWorkspaces || [])
  const [selectedWorkspaceIds, setSelectedWorkspaceIds] = useState<string[]>(() =>
    ownedWorkspaces && ownedWorkspaces.length > 0
      ? ownedWorkspaces.map((w) => w.id)
      : [workspaceId],
  )
  const { toast } = useToast()

  const allowedRoles = allowedRolesForInvite(currentRole)

  // Fetch all workspaces the current user owns (role = ADMIN) if not preloaded
  useEffect(() => {
    let active = true
    if (!ownedWorkspaces || ownedWorkspaces.length === 0) {
      getOwnedWorkspaces()
        .then((data) => {
          if (active && data.length > 0) {
            setWorkspaces(data)
            setSelectedWorkspaceIds(data.map((w) => w.id))
          }
        })
        .catch(() => {})
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Initialize selection from loaded workspaces; async branch fetches shared workspaces first.
    } else {
      setWorkspaces(ownedWorkspaces)
      setSelectedWorkspaceIds(ownedWorkspaces.map((w) => w.id))
    }
    return () => {
      active = false
    }
  }, [ownedWorkspaces, workspaceId])

  const toggleWorkspace = (id: string) => {
    setSelectedWorkspaceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }

  const isAllSelected = workspaces.length > 0 && selectedWorkspaceIds.length === workspaces.length

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedWorkspaceIds([])
    } else {
      setSelectedWorkspaceIds(workspaces.map((w) => w.id))
    }
  }

  const showWorkspaceSelector = true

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
    if (showWorkspaceSelector && selectedWorkspaceIds.length === 0) {
      toast('error', t('Please select at least one workspace'))
      return
    }

    setLoading(true)
    try {
      const result = await createMember(workspaceId, {
        name,
        email,
        password,
        role,
        workspaceIds: showWorkspaceSelector ? selectedWorkspaceIds : [workspaceId],
      })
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
  }, [name, email, password, role, showWorkspaceSelector, selectedWorkspaceIds, workspaceId, toast, onCreated, t])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-[var(--radius-lg)] bg-[var(--color-surface)] border border-[var(--color-border)] p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">{t('Create member')}</h2>
          <button
            onClick={onClose}
            className="cursor-pointer text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors"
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

          {/* Role Selector */}
          <div>
            <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1.5">{t('Role')}</label>
            <div className="flex items-center gap-1 border border-[var(--color-border)] rounded-[var(--radius-md)] p-0.5">
              {allowedRoles.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  className={`cursor-pointer flex-1 text-xs px-3 py-1.5 rounded-[var(--radius-sm)] font-medium transition-colors capitalize ${
                    role === r
                      ? 'bg-[var(--color-primary)] text-white shadow-xs'
                      : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  {t(ROLE_DISPLAY[r])}
                </button>
              ))}
            </div>
            <p className="text-[10px] text-[var(--color-text-muted)] mt-1">{t(ROLE_HINTS[role])}</p>
          </div>

          {/* Workspace Access Multi-Select List (Shown for Manager / Admin, hidden for Employee) */}
          {showWorkspaceSelector && (
            <div className="pt-1">
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-[var(--color-text-primary)]">
                  {t('Workspace Access')}
                </label>
                {workspaces.length > 1 && (
                  <button
                    type="button"
                    onClick={toggleSelectAll}
                    className="text-[11px] font-medium text-[var(--color-primary)] hover:underline cursor-pointer"
                  >
                    {isAllSelected ? t('Deselect all') : t('Select all')}
                  </button>
                )}
              </div>

              <div className="space-y-1.5 max-h-48 overflow-y-auto rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/30 p-2">
                {workspaces.map((w) => {
                  const isChecked = selectedWorkspaceIds.includes(w.id)
                  return (
                    <label
                      key={w.id}
                      className={`flex items-center gap-2.5 p-2 rounded-[var(--radius-sm)] border transition-all cursor-pointer select-none ${
                        isChecked
                          ? 'border-[var(--color-border)] bg-[var(--color-surface)] shadow-xs'
                          : 'border-transparent bg-transparent hover:bg-[var(--color-surface)]/50 opacity-60'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleWorkspace(w.id)}
                        className="h-4 w-4 rounded-[var(--radius-sm)] border-[var(--color-border)] text-[var(--color-primary)] focus:ring-[var(--color-primary)]"
                      />

                      {/* Workspace Icon / Logo */}
                      {w.logoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={w.logoUrl}
                          alt=""
                          className="h-6 w-6 rounded-[var(--radius-sm)] object-cover shrink-0"
                        />
                      ) : (
                        <div
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[var(--radius-sm)] text-xs font-bold text-white shadow-xs"
                          style={{ backgroundColor: w.themeColor || 'var(--color-primary)' }}
                        >
                          {w.name ? w.name.charAt(0).toUpperCase() : <Building2 className="h-3.5 w-3.5" />}
                        </div>
                      )}

                      {/* Workspace Name */}
                      <span className="min-w-0 flex-1 truncate text-xs font-medium text-[var(--color-text-primary)]">
                        {w.name}
                      </span>

                      {w.id === workspaceId && (
                        <span className="text-[10px] font-medium text-[var(--color-text-muted)] bg-[var(--color-surface-secondary)] px-1.5 py-0.5 rounded-full">
                          {t('Current')}
                        </span>
                      )}
                    </label>
                  )
                })}

                {workspaces.length === 0 && (
                  <p className="text-xs text-[var(--color-text-muted)] text-center py-3">
                    {t('No workspaces found')}
                  </p>
                )}
              </div>
              <p className="text-[10px] text-[var(--color-text-muted)] mt-1">
                {t(
                  role === 'manager'
                    ? 'Select which workspaces this manager will have access to.'
                    : role === 'admin'
                    ? 'Select which workspaces this admin will have access to.'
                    : 'Select which workspaces this employee will have access to.',
                )}
              </p>
            </div>
          )}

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
