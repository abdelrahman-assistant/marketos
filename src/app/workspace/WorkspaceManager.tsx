'use client'

import { useMemo, useState } from 'react'
import {
  Plus, Search, Pencil, Trash2, ArrowRight, Globe, Camera, ThumbsUp, Briefcase, Clapperboard, AtSign, Music,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import { UpgradeModal } from '@/components/UpgradeModal'
import {
  activateWorkspace, archiveWorkspace, createWorkspace, getWorkspaceManagementData, updateWorkspaceName,
  type WorkspaceManagementData,
} from '@/lib/actions/workspace'

const platformIcons: Record<string, typeof Globe> = {
  instagram: Camera,
  facebook: ThumbsUp,
  linkedin: Briefcase,
  youtube: Clapperboard,
  x: AtSign,
  threads: AtSign,
  tiktok: Music,
  pinterest: Globe,
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days}d ago`
  const months = Math.floor(days / 30)
  if (months < 12) return `${months}mo ago`
  return `${Math.floor(months / 12)}y ago`
}

export function WorkspaceManager({ initialWorkspaces }: { initialWorkspaces: WorkspaceManagementData[] }) {
  const { toast } = useToast()
  const [workspaces, setWorkspaces] = useState(initialWorkspaces)
  const [query, setQuery] = useState('')
  const [createOpen, setCreateOpen] = useState(false)
  const [createName, setCreateName] = useState('')
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState<WorkspaceManagementData | null>(null)
  const [editName, setEditName] = useState('')
  const [savingName, setSavingName] = useState(false)
  const [archiving, setArchiving] = useState<string | null>(null)
  const [confirmArchive, setConfirmArchive] = useState<string | null>(null)
  const [upgradeOpen, setUpgradeOpen] = useState(false)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return workspaces
    return workspaces.filter((w) => w.name.toLowerCase().includes(q))
  }, [workspaces, query])

  const handleCreate = async () => {
    if (!createName.trim()) {
      toast('error', 'Workspace name is required')
      return
    }
    setCreating(true)
    try {
      const formData = new FormData()
      formData.set('name', createName)
      const res = await createWorkspace(undefined, formData)
      if (res?.code === 'workspace_limit') {
        setCreateOpen(false)
        setUpgradeOpen(true)
      } else if (res?.error) {
        toast('error', res.error)
      } else if (res?.success) {
        setCreateName('')
        setCreateOpen(false)
        const fresh = await getWorkspaceManagementData()
        setWorkspaces(fresh)
        toast('success', 'Workspace created')
      }
    } catch {
      toast('error', 'Failed to create workspace')
    } finally {
      setCreating(false)
    }
  }

  const handleRename = async () => {
    if (!editing) return
    if (!editName.trim()) {
      toast('error', 'Workspace name is required')
      return
    }
    setSavingName(true)
    try {
      const res = await updateWorkspaceName(editing.id, editName)
      if (res.error) {
        toast('error', res.error)
      } else {
        setWorkspaces((prev) =>
          prev.map((w) => (w.id === editing.id ? { ...w, name: editName.trim() } : w)),
        )
        setEditing(null)
        toast('success', 'Workspace updated')
      }
    } catch {
      toast('error', 'Failed to update workspace')
    } finally {
      setSavingName(false)
    }
  }

  const handleArchive = async (id: string) => {
    setArchiving(id)
    try {
      const res = await archiveWorkspace(id)
      if (res.error) {
        toast('error', res.error)
      } else {
        setWorkspaces((prev) => prev.filter((w) => w.id !== id))
        setConfirmArchive(null)
        toast('success', 'Workspace archived')
      }
    } catch {
      toast('error', 'Failed to archive workspace')
    } finally {
      setArchiving(null)
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-xl font-bold text-[var(--color-text-primary)]">Workspaces</h1>
          <p className="text-sm text-[var(--color-text-muted)]">
            Manage your workspaces and choose one to open.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" />
          New workspace
        </Button>
      </div>

      <div className="relative mb-6 max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-text-muted)]" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search workspaces..."
          className="w-full pl-9 pr-3 py-2 text-sm bg-[var(--color-surface)] border border-[var(--color-border)] rounded-[var(--radius-sm)] text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)] transition-colors"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16 text-sm text-[var(--color-text-muted)]">
          {workspaces.length === 0 ? 'No workspaces yet.' : 'No workspaces match your search.'}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((workspace) => {
            return (
              <Card key={workspace.id} className="flex flex-col p-5">
                <div className="flex items-start gap-3 mb-4">
                  {workspace.logo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={workspace.logo_url}
                      alt={workspace.name}
                      className="w-10 h-10 rounded-[var(--radius-sm)] object-cover"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-[var(--radius-sm)] bg-[var(--color-primary)]/10 flex items-center justify-center text-sm font-bold text-[var(--color-primary)]">
                      {workspace.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold text-[var(--color-text-primary)] truncate">
                      {workspace.name}
                    </h3>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-xs text-[var(--color-text-muted)]">
                        {workspace.members_count} member{workspace.members_count === 1 ? '' : 's'}
                      </span>
                      <span className="text-xs text-[var(--color-text-muted)]">
                        {workspace.tasks_count} open task{workspace.tasks_count === 1 ? '' : 's'}
                      </span>
                      <span className="text-xs text-[var(--color-text-muted)]">
                        {workspace.posts_count} post{workspace.posts_count === 1 ? '' : 's'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        setEditing(workspace)
                        setEditName(workspace.name)
                      }}
                      className="p-1.5 rounded-[var(--radius-sm)] text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-border)]/40 transition-colors cursor-pointer"
                      aria-label="Edit workspace"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    {confirmArchive === workspace.id ? (
                      <button
                        onClick={() => handleArchive(workspace.id)}
                        disabled={archiving === workspace.id}
                        className="px-2 py-1 rounded-[var(--radius-sm)] text-xs font-medium text-white bg-[var(--color-danger)] hover:opacity-90 transition-opacity cursor-pointer"
                      >
                        Confirm
                      </button>
                    ) : (
                      <button
                        onClick={() => setConfirmArchive(workspace.id)}
                        className="p-1.5 rounded-[var(--radius-sm)] text-[var(--color-text-muted)] hover:text-[var(--color-danger)] hover:bg-[var(--color-danger)]/10 transition-colors cursor-pointer"
                        aria-label="Archive workspace"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 mb-4">
                  {workspace.platforms.length > 0 ? (
                    workspace.platforms.slice(0, 4).map((platform) => {
                      const PlatformIcon = platformIcons[platform] ?? Globe
                      return (
                        <span
                          key={platform}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--color-primary)]/10 text-xs text-[var(--color-text-secondary)]"
                        >
                          <PlatformIcon className="h-3 w-3" />
                          {platform.charAt(0).toUpperCase() + platform.slice(1)}
                        </span>
                      )
                    })
                  ) : (
                    <span className="text-xs text-[var(--color-text-muted)]">
                      No platforms connected
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between mt-auto pt-4 border-t border-[var(--color-border)]">
                  <p className="text-xs text-[var(--color-text-muted)]">
                    Last activity {timeAgo(workspace.last_activity)}
                  </p>
                  <Button
                    className="px-4 py-2"
                    onClick={() => activateWorkspace(workspace.id)}
                  >
                    Open
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          onClick={() => setCreateOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Create workspace"
        >
          <div onClick={(e) => e.stopPropagation()}>
            <Card className="w-full max-w-md p-6">
              <h2 className="text-lg font-bold text-[var(--color-text-primary)] mb-1">
                Create a new workspace
              </h2>
              <p className="text-sm text-[var(--color-text-muted)] mb-5">
                This is where your marketing work lives.
              </p>
              <div className="space-y-4">
                <Input
                  label="Workspace name"
                  name="name"
                  value={createName}
                  onChange={(e) => setCreateName(e.target.value)}
                  placeholder="e.g. Acme Marketing"
                  autoComplete="off"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      handleCreate()
                    }
                  }}
                />
                <div className="flex items-center gap-3">
                  <Button variant="secondary" className="flex-1" onClick={() => setCreateOpen(false)}>
                    Cancel
                  </Button>
                  <Button className="flex-1" onClick={handleCreate} loading={creating}>
                    Create workspace
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}

      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          onClick={() => setEditing(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Edit workspace"
        >
          <div onClick={(e) => e.stopPropagation()}>
            <Card className="w-full max-w-md p-6">
              <h2 className="text-lg font-bold text-[var(--color-text-primary)] mb-5">
                Edit workspace
              </h2>
              <div className="space-y-4">
                <Input
                  label="Workspace name"
                  name="name"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  autoComplete="off"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      handleRename()
                    }
                  }}
                />
                <div className="flex items-center gap-3">
                  <Button variant="secondary" className="flex-1" onClick={() => setEditing(null)}>
                    Cancel
                  </Button>
                  <Button className="flex-1" onClick={handleRename} loading={savingName}>
                    Save
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}

      {upgradeOpen && <UpgradeModal onClose={() => setUpgradeOpen(false)} />}
    </div>
  )
}
