'use client'

import { useState, useCallback, useMemo } from 'react'
import { Plus, Edit3, Trash2, ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useToast } from '@/components/ui/Toast'
import { createCampaign, updateCampaign, deleteCampaign } from '@/lib/actions/campaign'
import type { Campaign, Content } from '@/types'

const GOALS = ['awareness', 'conversion', 'engagement', 'retention'] as const
const PRIORITIES = ['low', 'medium', 'high'] as const
const STATUSES = ['draft', 'active', 'completed', 'archived'] as const

const goalColors: Record<string, string> = {
  awareness: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  conversion: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  engagement: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  retention: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
}

interface CampaignFormData {
  name: string
  goal: string
  priority: string
  status: string
  start_date: string | null
  end_date: string | null
}

interface PlanningClientProps {
  workspaceId: string
  campaigns: Campaign[]
  postCounts: Record<string, number>
  contents: Content[]
}

export default function PlanningClient({ workspaceId, campaigns: initial, postCounts, contents }: PlanningClientProps) {
  const [campaigns, setCampaigns] = useState(initial)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Campaign | null>(null)
  const [saving, setSaving] = useState(false)
  const [monthOffset, setMonthOffset] = useState(0)
  const { toast } = useToast()

  const now = new Date()
  const viewMonth = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1)

  const inRange = (c: Campaign) => {
    if (!c.start_date && !c.end_date) return true
    if (c.start_date && new Date(c.start_date) > now) return false
    if (c.end_date && new Date(c.end_date) < now) return false
    return true
  }

  const activeCampaigns = campaigns.filter((c) => c.status === 'active' && inRange(c))
  const upcomingCampaigns = campaigns.filter((c) => c.status === 'draft' || (c.status === 'active' && c.start_date && new Date(c.start_date) > now))
  const completedCampaigns = campaigns.filter((c) => c.status === 'completed' || c.status === 'archived' || (c.status === 'active' && !inRange(c)))

  const handleCreate = useCallback(async (data: CampaignFormData) => {
    setSaving(true)
    try {
      const c = await createCampaign(workspaceId, data)
      setCampaigns((prev) => [c, ...prev])
      setShowForm(false)
      toast('success', 'Campaign created')
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to create campaign')
    } finally {
      setSaving(false)
    }
  }, [workspaceId, toast])

  const handleUpdate = useCallback(async (id: string, data: CampaignFormData) => {
    setSaving(true)
    try {
      await updateCampaign(id, data)
      setCampaigns((prev) => prev.map((c) => c.id === id ? { ...c, ...data, updated_at: new Date().toISOString() } : c))
      setEditing(null)
      setShowForm(false)
      toast('success', 'Campaign updated')
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to update campaign')
    } finally {
      setSaving(false)
    }
  }, [toast])

  const handleDelete = useCallback(async (id: string) => {
    if (!confirm('Delete this campaign?')) return
    try {
      await deleteCampaign(id)
      setCampaigns((prev) => prev.filter((c) => c.id !== id))
      toast('success', 'Campaign deleted')
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to delete')
    }
  }, [toast])

  const monthCampaigns = campaigns.filter((c) => {
    if (!c.start_date && !c.end_date) return false
    const cs = c.start_date ? new Date(c.start_date) : null
    const ce = c.end_date ? new Date(c.end_date) : null
    const monthEnd = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 0)
    if (cs && cs <= monthEnd && (!ce || ce >= viewMonth)) return true
    if (ce && ce >= viewMonth && (!cs || cs <= monthEnd)) return true
    return false
  })

  function formatDate(d: string | null) {
    return d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-[var(--color-text-primary)]">Planning</h1>
        <Button variant="primary" onClick={() => { setEditing(null); setShowForm(true) }}>
          <Plus className="h-4 w-4" />
          New campaign
        </Button>
      </div>

      {/* Campaign sections */}
      <div className="space-y-6 mb-8">
        {campaigns.length === 0 ? (
          <Card>
            <div className="flex flex-col items-center py-8">
              <p className="text-sm font-medium text-[var(--color-text-primary)] mb-1">No campaigns yet</p>
              <p className="text-xs text-[var(--color-text-muted)] mb-4">Create your first campaign to start planning.</p>
              <Button variant="primary" onClick={() => { setEditing(null); setShowForm(true) }}>
                <Plus className="h-4 w-4" />
                Create your first campaign
              </Button>
            </div>
          </Card>
        ) : (
        <>
        {/* Active */}
        <section>
          <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-3">Active campaigns</h2>
          {activeCampaigns.length === 0 ? (
            <Card><p className="text-sm text-[var(--color-text-muted)] text-center py-4">No active campaigns.</p></Card>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {activeCampaigns.map((c) => (
                <CampaignCard
                  key={c.id} campaign={c} postCount={postCounts[c.id] || 0}
                  onEdit={() => { setEditing(c); setShowForm(true) }}
                  onDelete={() => handleDelete(c.id)}
                />
              ))}
            </div>
          )}
        </section>

        {/* Upcoming */}
        <section>
          <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-3">Upcoming</h2>
          {upcomingCampaigns.length === 0 ? (
            <Card><p className="text-sm text-[var(--color-text-muted)] text-center py-4">No upcoming campaigns.</p></Card>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {upcomingCampaigns.map((c) => (
                <CampaignCard
                  key={c.id} campaign={c} postCount={postCounts[c.id] || 0}
                  onEdit={() => { setEditing(c); setShowForm(true) }}
                  onDelete={() => handleDelete(c.id)}
                />
              ))}
            </div>
          )}
        </section>

        {/* Completed */}
        <section>
          <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-3">Completed</h2>
          {completedCampaigns.length === 0 ? (
            <Card><p className="text-sm text-[var(--color-text-muted)] text-center py-4">No completed campaigns.</p></Card>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {completedCampaigns.map((c) => (
                <CampaignCard
                  key={c.id} campaign={c} postCount={postCounts[c.id] || 0}
                  onEdit={() => { setEditing(c); setShowForm(true) }}
                  onDelete={() => handleDelete(c.id)}
                />
              ))}
            </div>
          )}
        </section>
        </>
      )}
      </div>

      {/* Monthly planning view */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">
            {viewMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </h2>
          <div className="flex items-center gap-2">
            <button onClick={() => setMonthOffset((p) => p - 1)} className="cursor-pointer p-1.5 rounded-[var(--radius-sm)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button onClick={() => setMonthOffset(0)} className="text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]">Today</button>
            <button onClick={() => setMonthOffset((p) => p + 1)} className="cursor-pointer p-1.5 rounded-[var(--radius-sm)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {monthCampaigns.length === 0 ? (
          <Card><p className="text-sm text-[var(--color-text-muted)] text-center py-4">No campaigns this month.</p></Card>
        ) : (
          <div className="space-y-2">
            {monthCampaigns.map((c) => {
              const postCount = postCounts[c.id] || 0
              const campaignContents = contents.filter((ct) => ct.campaign_id === c.id)
              const daysInMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 0).getDate()

              const cs = c.start_date ? new Date(c.start_date) : null
              const ce = c.end_date ? new Date(c.end_date) : null
              const firstDay = cs && cs > viewMonth ? cs.getDate() : 1
              const lastDay = ce && ce < new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 0) ? ce.getDate() : daysInMonth
              const barWidth = ((lastDay - firstDay + 1) / daysInMonth) * 100
              const barLeft = ((firstDay - 1) / daysInMonth) * 100

              return (
                <Card key={c.id} padding={false}>
                  <div className="p-3">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`h-2 w-2 rounded-full shrink-0 ${
                          c.priority === 'high' ? 'bg-red-500' : c.priority === 'medium' ? 'bg-yellow-500' : 'bg-gray-400'
                        }`} />
                        <span className="text-sm font-medium text-[var(--color-text-primary)] truncate">{c.name}</span>
                        <span className={`text-xs px-1.5 py-0.5 rounded ${goalColors[c.goal] || ''}`}>{c.goal}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs text-[var(--color-text-muted)]">{postCount} posts</span>
                        {campaignContents.length > 0 && (
                          <a href={`/content?campaign=${c.id}`} className="text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]">
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                    <div className="relative h-6 bg-[var(--color-surface-secondary)] rounded-[var(--radius-sm)] overflow-hidden">
                      <div
                        className="absolute top-0 h-full bg-[var(--color-primary)]/20 rounded-[var(--radius-sm)] border-l-2 border-[var(--color-primary)]"
                        style={{ left: `${barLeft}%`, width: `${Math.max(barWidth, 2)}%` }}
                      />
                    </div>
                    <div className="flex justify-between mt-1">
                      <span className="text-[10px] text-[var(--color-text-muted)]">{formatDate(c.start_date)}</span>
                      <span className="text-[10px] text-[var(--color-text-muted)]">{formatDate(c.end_date)}</span>
                    </div>
                  </div>
                </Card>
              )
            })}
          </div>
        )}
      </div>

      {/* Campaign form drawer */}
      {showForm && (
        <CampaignForm
          campaign={editing}
          saving={saving}
          onSave={(data) => editing ? handleUpdate(editing.id, data) : handleCreate(data)}
          onClose={() => { setShowForm(false); setEditing(null) }}
        />
      )}
    </div>
  )
}

function CampaignCard({ campaign: c, postCount, onEdit, onDelete }: { campaign: Campaign; postCount: number; onEdit: () => void; onDelete: () => void }) {
  return (
    <Card>
      <div className="flex items-start justify-between mb-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className={`h-2 w-2 rounded-full shrink-0 ${
              c.priority === 'high' ? 'bg-red-500' : c.priority === 'medium' ? 'bg-yellow-500' : 'bg-gray-400'
            }`} />
            <span className="text-sm font-medium text-[var(--color-text-primary)] truncate">{c.name}</span>
          </div>
          <span className={`text-xs px-1.5 py-0.5 rounded ${goalColors[c.goal] || ''}`}>{c.goal}</span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button onClick={onEdit} className="cursor-pointer p-1 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]">
            <Edit3 className="h-3.5 w-3.5" />
          </button>
          <button onClick={onDelete} className="cursor-pointer p-1 text-[var(--color-text-muted)] hover:text-[var(--color-danger)]">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
      <div className="flex items-center gap-3 text-xs text-[var(--color-text-muted)]">
        {c.start_date && <span>{new Date(c.start_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>}
        {c.end_date && <span>→ {new Date(c.end_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>}
        <span className="ml-auto">{postCount} posts</span>
      </div>
    </Card>
  )
}

function CampaignForm({ campaign, saving, onSave, onClose }: {
  campaign: Campaign | null
  saving: boolean
  onSave: (data: CampaignFormData) => void
  onClose: () => void
}) {
  const [name, setName] = useState(campaign?.name || '')
  const [goal, setGoal] = useState(campaign?.goal || 'awareness')
  const [priority, setPriority] = useState(campaign?.priority || 'medium')
  const [status, setStatus] = useState(campaign?.status || 'draft')
  const [startDate, setStartDate] = useState(campaign?.start_date || '')
  const [endDate, setEndDate] = useState(campaign?.end_date || '')
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!name.trim()) {
      setError('Name is required')
      return
    }

    if (startDate && endDate && new Date(endDate) < new Date(startDate)) {
      setError('End date must be after start date')
      return
    }

    onSave({
      name: name.trim(),
      goal,
      priority,
      status,
      start_date: startDate || null,
      end_date: endDate || null,
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex" onClick={onClose}>
      <div className="flex-1" />
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[var(--color-surface)] shadow-[var(--shadow-xl)] border-l border-[var(--color-border)] p-6 overflow-y-auto">
        <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-4">
          {campaign ? 'Edit campaign' : 'New campaign'}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">Name</label>
            <input
              value={name} onChange={(e) => setName(e.target.value)}
              className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]"
              placeholder="Campaign name"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">Goal</label>
              <select value={goal} onChange={(e) => setGoal(e.target.value)}
                className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]"
              >
                {GOALS.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">Priority</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value)}
                className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]"
              >
                {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)}
              className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]"
            >
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">Start date</label>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">End date</label>
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]"
              />
            </div>
          </div>

          {error && <p className="text-xs text-[var(--color-danger)]">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" type="button" onClick={onClose}>Cancel</Button>
            <Button variant="primary" type="submit" loading={saving}>
              {campaign ? 'Save' : 'Create'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
