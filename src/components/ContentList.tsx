'use client'

import { useState, useMemo, useEffect } from 'react'
import { Plus, Search, PenSquare, ClipboardList } from 'lucide-react'
import { StatusBadge } from './StatusBadge'
import { getPlatformLabel, getPlatformColor } from './PlatformSelector'
import { EmptyState } from './ui/EmptyState'
import { SkeletonCard } from './ui/Skeleton'
import type { Content, Campaign } from '@/types'

const statuses = ['all', 'idea', 'draft', 'ready', 'scheduled', 'published', 'archived']
const platforms = ['all', 'instagram', 'facebook', 'linkedin', 'tiktok', 'x', 'threads']

function TimeDisplay({ date }: { date: string }) {
  const [label, setLabel] = useState('')

  useEffect(() => {
    const update = () => {
      const diff = Date.now() - new Date(date).getTime()
      const mins = Math.floor(diff / 60000)
      if (mins < 1) setLabel('just now')
      else if (mins < 60) setLabel(`${mins}m ago`)
      else {
        const hours = Math.floor(mins / 60)
        if (hours < 24) setLabel(`${hours}h ago`)
        else {
          const days = Math.floor(hours / 24)
          if (days < 7) setLabel(`${days}d ago`)
          else setLabel(new Date(date).toLocaleDateString())
        }
      }
    }
    update()
    const interval = setInterval(update, 60000)
    return () => clearInterval(interval)
  }, [date])

  return <span>{label}</span>
}

interface ContentListProps {
  contents: Content[]
  campaigns: Campaign[]
  selectedId: string | null
  loading: boolean
  error: string | null
  role?: 'owner' | 'editor' | 'viewer' | null
  onSelect: (id: string) => void
  onNew: () => void
  onRetry: () => void
}

export function ContentList({
  contents,
  campaigns,
  selectedId,
  loading,
  error,
  role,
  onSelect,
  onNew,
  onRetry,
}: ContentListProps) {
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [platformFilter, setPlatformFilter] = useState('all')
  const [campaignFilter, setCampaignFilter] = useState('all')

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300)
    return () => clearTimeout(timer)
  }, [search])

  const campaignMap = useMemo(() => {
    const map: Record<string, string> = {}
    for (const c of campaigns) map[c.id] = c.name
    return map
  }, [campaigns])

  const filtered = useMemo(() => {
    return contents.filter((c) => {
      if (debouncedSearch) {
        const q = debouncedSearch.toLowerCase()
        if (!c.title.toLowerCase().includes(q) && !c.caption.toLowerCase().includes(q)) return false
      }
      if (statusFilter !== 'all' && c.status !== statusFilter) return false
      if (platformFilter !== 'all' && c.platform !== platformFilter) return false
      if (campaignFilter !== 'all' && c.campaign_id !== campaignFilter) return false
      return true
    })
  }, [contents, debouncedSearch, statusFilter, platformFilter, campaignFilter])

  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
        <p className="text-sm text-[var(--color-danger)] mb-4">{error}</p>
        <button
          onClick={onRetry}
          className="rounded-[var(--radius-md)] bg-[var(--color-primary)] px-5 py-2.5 text-sm font-medium text-white cursor-pointer hover:bg-[var(--color-primary-hover)] transition-colors"
        >
          Retry
        </button>
      </div>
    )
  }

  if (contents.length === 0) {
    return (
      <EmptyState
        icon={PenSquare}
        title="No content yet"
        description={role === 'viewer' ? 'No content has been published yet.' : 'Your posts, drafts, and ideas will appear here.'}
        actionLabel={role === 'viewer' ? undefined : 'Create your first post'}
        onAction={role === 'viewer' ? undefined : onNew}
      />
    )
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-text-muted)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search content..."
            className="w-full h-10 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] pl-9 pr-3 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:border-transparent"
          />
        </div>
        {role !== 'viewer' && (
          <button
            onClick={onNew}
            className="flex items-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-white cursor-pointer hover:bg-[var(--color-primary-hover)] transition-colors shrink-0"
          >
            <Plus className="h-4 w-4" />
            New
          </button>
        )}
      </div>

      <div className="flex gap-2 mb-4">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="flex-1 h-9 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-xs text-[var(--color-text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] cursor-pointer"
        >
          {statuses.map((s) => (
            <option key={s} value={s}>
              {s === 'all' ? 'All status' : s.charAt(0).toUpperCase() + s.slice(1)}
            </option>
          ))}
        </select>
        <select
          value={platformFilter}
          onChange={(e) => setPlatformFilter(e.target.value)}
          className="flex-1 h-9 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-xs text-[var(--color-text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] cursor-pointer"
        >
          {platforms.map((p) => (
            <option key={p} value={p}>
              {p === 'all' ? 'All platforms' : p.charAt(0).toUpperCase() + p.slice(1)}
            </option>
          ))}
        </select>
      </div>

      <div className="flex gap-2 mb-4">
        <select
          value={campaignFilter}
          onChange={(e) => setCampaignFilter(e.target.value)}
          className="flex-1 h-9 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-xs text-[var(--color-text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] cursor-pointer"
        >
          <option value="all">All campaigns</option>
          {campaigns.filter((c) => c.status !== 'archived').map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2 scrollbar-thin">
        {filtered.length === 0 ? (
          <p className="text-sm text-[var(--color-text-muted)] text-center py-8">
            No content matches your filters
          </p>
        ) : (
          filtered.map((item) => {
            const campaignName = item.campaign_id ? campaignMap[item.campaign_id] : null
            return (
              <button
                key={item.id}
                onClick={() => onSelect(item.id)}
                className={`w-full text-left rounded-[var(--radius-md)] border p-4 cursor-pointer transition-all duration-150 ${
                  selectedId === item.id
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary-light)]'
                    : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-primary)]/30 hover:shadow-[var(--shadow-sm)]'
                }`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: getPlatformColor(item.platform) }}
                  />
                  <span className="text-xs font-medium text-[var(--color-text-secondary)]">
                    {getPlatformLabel(item.platform)}
                  </span>
                  <StatusBadge status={item.status} />
                  {campaignName && (
                    <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-[var(--color-primary)]/10 text-[var(--color-primary)] ml-auto">
                      <ClipboardList className="h-3 w-3" />
                      {campaignName}
                    </span>
                  )}
                </div>
                <p className="text-sm font-medium text-[var(--color-text-primary)] truncate">
                  {item.title || '(Untitled)'}
                </p>
                <p className="text-xs text-[var(--color-text-muted)] mt-1">
                  <TimeDisplay date={item.updated_at} />
                </p>
              </button>
            )
          })
        )}
      </div>
    </div>
  )
}
