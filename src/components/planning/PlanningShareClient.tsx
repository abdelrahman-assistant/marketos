'use client'

import { useMemo, useState, useCallback } from 'react'
import { Clock, FileText } from 'lucide-react'
import type { PlanningItem, PlanningStatus, ContentType, Platform } from '@/types'
import { useI18n } from '@/components/I18nProvider'
import { SharePageLayout } from '@/components/share/SharePageLayout'


const statusColors: Record<PlanningStatus, string> = {
  planning: 'bg-[var(--color-text-muted)]/10 text-[var(--color-text-muted)]',
  draft: 'bg-[var(--color-warning)]/10 text-[var(--color-warning)]',
  writing: 'bg-blue-500/10 text-blue-500',
  review: 'bg-purple-500/10 text-purple-500',
  approved: 'bg-green-500/10 text-green-500',
  scheduled: 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]',
  published: 'bg-green-500/10 text-green-500',
}

const statusLabels: Record<PlanningStatus, string> = {
  planning: 'Planning',
  draft: 'Draft',
  writing: 'Writing',
  review: 'Review',
  approved: 'Approved',
  scheduled: 'Scheduled',
  published: 'Published',
}

const platformLabels: Record<Platform, string> = {
  instagram: 'Instagram',
  facebook: 'Facebook',
  linkedin: 'LinkedIn',
  tiktok: 'TikTok',
  x: 'X',
  threads: 'Threads',
  youtube: 'YouTube',
  email: 'Email',
  blog: 'Blog',
}

const contentTypeLabels: Record<ContentType, string> = {
  post: 'Post',
  reel: 'Reel',
  story: 'Story',
  video: 'Video',
  carousel: 'Carousel',
  article: 'Article',
  email: 'Email',
  other: 'Other',
}

interface PlanningShareClientProps {
  items: PlanningItem[]
  workspace: {
    name: string
    logo_url: string | null
    brand_name: string | null
  }
  platformName: string
  registerUrl: string
}

type ColumnKey = 'week' | 'planned_date' | 'platform' | 'content_type' | 'topic' | 'goal' | 'content_pillar' | 'campaign' | 'cta' | 'status'

interface ColumnDef {
  key: ColumnKey
  label: string
  width: number
}

const COLUMNS: ColumnDef[] = [
  { key: 'week', label: 'Week', width: 80 },
  { key: 'planned_date', label: 'Planned Date', width: 140 },
  { key: 'platform', label: 'Platform', width: 120 },
  { key: 'content_type', label: 'Content Type', width: 120 },
  { key: 'topic', label: 'Topic', width: 200 },
  { key: 'goal', label: 'Goal', width: 150 },
  { key: 'content_pillar', label: 'Content Pillar', width: 150 },
  { key: 'campaign', label: 'Campaign', width: 150 },
  { key: 'cta', label: 'CTA', width: 120 },
  { key: 'status', label: 'Status', width: 110 },
]

export function PlanningShareClient({
  items,
  workspace,
  platformName,
  registerUrl,
}: PlanningShareClientProps) {
  const { t } = useI18n()
  const [search, setSearch] = useState('')
  const [sortKey, setSortKey] = useState<ColumnKey | null>('planned_date')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')
  const [sidebarItem, setSidebarItem] = useState<PlanningItem | null>(null)

  const brandName = workspace.brand_name || workspace.name

  // Filter and sort items
  const processedItems = useMemo(() => {
    let result = [...items]

    // Apply search
    if (search.trim()) {
      const q = search.trim().toLowerCase()
      result = result.filter(
        (item) =>
          item.topic.toLowerCase().includes(q) ||
          item.goal.toLowerCase().includes(q) ||
          item.content_pillar.toLowerCase().includes(q) ||
          item.campaign?.toLowerCase().includes(q) ||
          item.cta?.toLowerCase().includes(q) ||
          item.notes?.toLowerCase().includes(q) ||
          item.platform.toLowerCase().includes(q) ||
          item.content_type.toLowerCase().includes(q),
      )
    }

    // Apply sorting
    if (sortKey) {
      result.sort((a, b) => {
        let aVal: string | Date = (a as Record<ColumnKey, unknown>)[sortKey] as string | Date
        let bVal: string | Date = (b as Record<ColumnKey, unknown>)[sortKey] as string | Date

        if (aVal === null || aVal === undefined) return sortDirection === 'asc' ? 1 : -1
        if (bVal === null || bVal === undefined) return sortDirection === 'asc' ? -1 : 1

        if (sortKey === 'planned_date') {
          const aDate = aVal ? new Date(String(aVal)) : new Date(0)
          const bDate = bVal ? new Date(String(bVal)) : new Date(0)
          return sortDirection === 'asc' ? aDate.getTime() - bDate.getTime() : bDate.getTime() - aDate.getTime()
        }

        aVal = String(aVal).toLowerCase()
        bVal = String(bVal).toLowerCase()
        if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1
        if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1
        return 0
      })
    }

    return result
  }, [items, search, sortKey, sortDirection])

  const handleSort = useCallback((key: ColumnKey) => {
    setSortDirection((prev) => {
      const newDirection = sortKey === key ? (prev === 'asc' ? 'desc' : 'asc') : 'asc'
      if (sortKey !== key) setSortKey(key)
      return newDirection
    })
  }, [sortKey])

  const formatDate = (dateString: string | null): string => {
    if (!dateString) return ''
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    })
  }

  function getCellValue(item: PlanningItem, key: ColumnKey): React.ReactNode {
    const value = (item as Record<ColumnKey, string | null>)[key]
    if (value === null || value === undefined) return ''

    switch (key) {
      case 'planned_date':
        return formatDate(value as string)
      case 'platform':
        return t(platformLabels[value as Platform] || String(value))
      case 'content_type':
        return t(contentTypeLabels[value as ContentType] || String(value))
      case 'status':
        return (
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusColors[item.status as PlanningStatus]}`}
          >
            {t(statusLabels[item.status as PlanningStatus])}
          </span>
        )
      default:
        return String(value)
    }
  }

  const tableWidth = useMemo(
    () => COLUMNS.reduce((sum, col) => sum + col.width, 0),
    [],
  )

  const lastUpdated = useMemo(() => {
    if (items.length === 0) return ''
    const dates = items.map((i) => new Date(i.updated_at).getTime())
    return new Date(Math.max(...dates)).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'UTC',
    })
  }, [items])

  return (
    <SharePageLayout
      badgeText="التخطيط · مشارك معك"
      title="خطة المحتوى الشهرية"
      subtitle="عرض للقراءة فقط"
      workspaceName={brandName}
      workspaceLogoUrl={workspace.logo_url}
      platformName={platformName}
      registerUrl={registerUrl}
    >
      <div className="mx-auto max-w-screen-2xl px-4 pb-20 sm:px-6">
        <div className="mb-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-[var(--color-text-muted)]">
          <span className="flex items-center gap-1.5">
            <Clock className="h-4 w-4" />
            {t('Last updated')} {lastUpdated}
          </span>
          <span className="flex items-center gap-1.5">
            <FileText className="h-4 w-4" />
            {processedItems.length} {processedItems.length === 1 ? t('item') : t('items')}
          </span>
        </div>

        {/* Search */}
        <div className="mb-4">
          <div className="relative max-w-md">
            <svg
              className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-text-muted)]"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder={t('Search planning...')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] pl-10 pr-4 py-2 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:border-[var(--color-primary)]"
            />
          </div>
        </div>

        {/* Spreadsheet */}
        <div className="relative overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)]">
          <div className="overflow-x-auto">
            <table className="w-max border-collapse" style={{ minWidth: `${tableWidth}px` }}>
              {/* Header */}
              <thead>
                <tr className="border-b border-[var(--color-border)]">
                  {COLUMNS.map((column) => (
                    <th
                      key={column.key}
                      className="h-12 border-r border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-start text-xs font-semibold text-[var(--color-text-secondary)] uppercase tracking-wider"
                      style={{ width: column.width }}
                    >
                       <div className="flex items-center gap-1">
                          <span>{t(column.label)}</span>
                         {column.key !== ('notes' as ColumnKey) && (
                           <button
                             onClick={() => handleSort(column.key as ColumnKey)}
                             className="flex flex-col hover:text-[var(--color-primary)]"
                           >
                            <svg
                              className={`h-3 w-3 ${sortKey === column.key && sortDirection === 'asc' ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-muted)]'}`}
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                            </svg>
                            <svg
                              className={`h-3 w-3 ${sortKey === column.key && sortDirection === 'desc' ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-muted)]'}`}
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                          </button>
                        )}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>

              {/* Body */}
              <tbody>
                {processedItems.length === 0 ? (
                  <tr>
                    <td colSpan={COLUMNS.length} className="h-20 text-center text-sm text-[var(--color-text-muted)]">
                      {t('No planning items match your search.')}
                    </td>
                  </tr>
                ) : (
                  processedItems.map((item) => (
                    <tr
                      key={item.id}
                      className="border-b border-[var(--color-border)] hover:bg-[var(--color-surface-secondary)]/50 cursor-pointer"
                      onClick={() => setSidebarItem(item)}
                    >
                      {COLUMNS.map((column) => (
                        <td
                          key={column.key}
                          className="h-11 border-r border-[var(--color-border)] px-3 py-1 text-sm text-[var(--color-text-primary)]"
                          style={{ width: column.width }}
                        >
                          <div className="truncate">{getCellValue(item, column.key as ColumnKey)}</div>
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {processedItems.length > 0 && (
          <p className="mt-3 text-right text-xs text-[var(--color-text-muted)]">
            {t('Showing')} {processedItems.length} {t('of')} {items.length} {t('items')}
          </p>
        )}

      {/* Row Details Sidebar */}
      {sidebarItem && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black"
            onClick={() => setSidebarItem(null)}
          />
          <aside className="fixed right-0 top-0 z-50 h-full w-80 bg-[var(--color-surface)] border-l border-[var(--color-border)] shadow-[var(--shadow-xl)] transform translate-x-0 transition-transform">
            <div className="flex h-full flex-col">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-[var(--color-border)] p-4">
                <h3 className="text-sm font-semibold text-[var(--color-text-primary)]">{t('Row Details')}</h3>
                <button
                  onClick={() => setSidebarItem(null)}
                  className="cursor-pointer rounded-[var(--radius-sm)] p-1 text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto p-4">
                <div className="space-y-4">
                  <DetailRow label={t('Topic')} value={sidebarItem.topic || '—'} />
                  <DetailRow label={t('Week')} value={sidebarItem.week || '—'} />
                  <DetailRow label={t('Planned Date')} value={formatDate(sidebarItem.planned_date) || '—'} />
                  <DetailRow
                    label={t('Platform')}
                    value={t(platformLabels[sidebarItem.platform as Platform] || sidebarItem.platform)}
                  />
                  <DetailRow
                    label={t('Content Type')}
                    value={t(contentTypeLabels[sidebarItem.content_type as ContentType] || sidebarItem.content_type)}
                  />
                  <DetailRow label={t('Goal')} value={sidebarItem.goal || '—'} />
                  <DetailRow label={t('Content Pillar')} value={sidebarItem.content_pillar || '—'} />
                  <DetailRow label={t('Campaign')} value={sidebarItem.campaign || '—'} />
                  <DetailRow label={t('CTA')} value={sidebarItem.cta || '—'} />
                  <DetailRow
                    label={t('Status')}
                    value={
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusColors[sidebarItem.status as PlanningStatus]}`}
                      >
                        {t(statusLabels[sidebarItem.status as PlanningStatus])}
                      </span>
                    }
                  />
                  <DetailRow label={t('Notes')} value={sidebarItem.notes || '—'} multiline />
                </div>
              </div>
            </div>
          </aside>
        </>
      )}
      </div>
    </SharePageLayout>
  )
}

// Helper component for detail rows
function DetailRow({ label, value, multiline = false }: { label: string; value: string | React.ReactNode; multiline?: boolean }) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-wider">{label}</p>
      {multiline ? (
        <p className="text-sm leading-relaxed text-[var(--color-text-secondary)] whitespace-pre-wrap">{value}</p>
      ) : (
        <p className="text-sm text-[var(--color-text-primary)]">{value}</p>
      )}
    </div>
  )
}
