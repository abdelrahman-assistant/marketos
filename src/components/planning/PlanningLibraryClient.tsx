'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Plus, Search, MoreHorizontal, Copy, Pencil, Share, Trash2, X,
  CalendarDays, FileText, Check,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { SharePlanningModal } from '@/components/planning/SharePlanningModal'
import { useToast } from '@/components/ui/Toast'
import {
  listPlanningDocuments, createPlanningDocument, duplicatePlanningDocument,
  renamePlanningDocument, deletePlanningDocument,
} from '@/lib/actions/planning-documents'
import { must } from '@/lib/action-result'
import { PLANNING_TEMPLATES } from '@/lib/planning-templates'
import { wsPlanningPath } from '@/lib/workspace-paths'
import { PlatformIcon } from '@/components/PlatformIcon'
import type { PlanningDocumentWithCount } from '@/lib/actions/planning-documents'
import { useI18n } from '@/components/I18nProvider'
import { fmtDate } from '@/lib/format-localized'


const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

interface ItemSummary {
  document_id: string
  platform: string
  status: string
}

interface PlanningLibraryClientProps {
  workspaceId: string
  initialDocuments: PlanningDocumentWithCount[]
  itemSummary: ItemSummary[]
  initialError?: string | null
}

type SortKey = 'updated' | 'name' | 'created'

export function PlanningLibraryClient({
  workspaceId,
  initialDocuments,
  itemSummary,
  initialError = null,
}: PlanningLibraryClientProps) {
  const { t } = useI18n()
  const router = useRouter()
  const { toast } = useToast()

  const [documents, setDocuments] = useState<PlanningDocumentWithCount[]>(initialDocuments)
  const [error, setError] = useState<string | null>(initialError)
  const [search, setSearch] = useState('')
  const [sortKey, setSortKey] = useState<SortKey>('updated')
  const [menuFor, setMenuFor] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const [renameFor, setRenameFor] = useState<PlanningDocumentWithCount | null>(null)
  const [renaming, setRenaming] = useState(false)
  const [deleteFor, setDeleteFor] = useState<PlanningDocumentWithCount | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [shareFor, setShareFor] = useState<PlanningDocumentWithCount | null>(null)

  const menuRef = useRef<HTMLDivElement>(null)

  // Close card menus on outside click
  useEffect(() => {
    if (!menuFor) return
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuFor(null)
    }
    document.addEventListener('click', handler)
    return () => document.removeEventListener('click', handler)
  }, [menuFor])

  // Platform icons per document
  const platformCounts = useMemo(() => {
    const map = new Map<string, Map<string, number>>()
    for (const row of itemSummary) {
      if (!map.has(row.document_id)) map.set(row.document_id, new Map())
      const counts = map.get(row.document_id)!
      counts.set(row.platform, (counts.get(row.platform) ?? 0) + 1)
    }
    return map
  }, [itemSummary])

  // Completion % per document (rows that moved past "planning" status)
  const completionByDoc = useMemo(() => {
    const map = new Map<string, number>()
    const totals = new Map<string, number>()
    for (const row of itemSummary) {
      totals.set(row.document_id, (totals.get(row.document_id) ?? 0) + 1)
      if (row.status !== 'planning') {
        map.set(row.document_id, (map.get(row.document_id) ?? 0) + 1)
      }
    }
    const result = new Map<string, number>()
    for (const [docId, total] of totals) {
      result.set(docId, Math.round(((map.get(docId) ?? 0) / total) * 100))
    }
    return result
  }, [itemSummary])

  const filtered = useMemo(() => {
    let list = [...documents]
    if (search.trim()) {
      const q = search.trim().toLowerCase()
      list = list.filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          d.brand.toLowerCase().includes(q) ||
          d.description.toLowerCase().includes(q),
      )
    }
    list.sort((a, b) => {
      if (sortKey === 'name') return a.name.localeCompare(b.name)
      if (sortKey === 'created') return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
    })
    return list
  }, [documents, search, sortKey])

  const refresh = useCallback(async () => {
    try {
      setDocuments(must(await listPlanningDocuments(workspaceId)))
      setError(null)
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('Failed to load planning documents'))
    }
  }, [workspaceId, toast, t])

  const handleCreate = useCallback(
    async (data: {
      name: string
      brand: string
      month: string
      year: string
      description: string
      color: string
      template: string
    }) => {
      setCreating(true)
      try {
        const doc = must(await createPlanningDocument(workspaceId, {
          name: data.name,
          brand: data.brand,
          month: data.month ? Number(data.month) : null,
          year: data.year ? Number(data.year) : null,
          description: data.description,
          color: data.color,
          template: data.template,
        }))
        toast('success', t('Planning document created'))
        setCreateOpen(false)
        router.push(wsPlanningPath(workspaceId, doc.id))
      } catch (err) {
        toast('error', err instanceof Error ? err.message : t('Failed to create planning document'))
      } finally {
        setCreating(false)
      }
    },
    [workspaceId, router, toast, t],
  )

  const handleDuplicate = useCallback(
    async (id: string) => {
      try {
        await duplicatePlanningDocument(id)
        await refresh()
        toast('success', t('Planning document duplicated'))
      } catch (err) {
        toast('error', err instanceof Error ? err.message : t('Failed to duplicate'))
      }
    },
    [refresh, toast, t],
  )

  const handleRename = useCallback(async () => {
    if (!renameFor) return
    setRenaming(true)
    try {
      await renamePlanningDocument(renameFor.id, renameFor.name)
      await refresh()
      setRenameFor(null)
        toast('success', t('Planning document renamed'))
      } catch (err) {
        toast('error', err instanceof Error ? err.message : t('Failed to rename'))
    } finally {
      setRenaming(false)
    }
  }, [renameFor, refresh, toast, t])

  const handleDelete = useCallback(async () => {
    if (!deleteFor) return
    setDeleting(true)
    try {
      await deletePlanningDocument(deleteFor.id)
      setDocuments((prev) => prev.filter((d) => d.id !== deleteFor.id))
      setDeleteFor(null)
        toast('success', t('Planning document deleted'))
      } catch (err) {
        toast('error', err instanceof Error ? err.message : t('Failed to delete'))
    } finally {
      setDeleting(false)
    }
  }, [deleteFor, toast, t])

  const monthYear = (d: { month: number | null; year: number | null }) => {
    if (d.month && d.year) return `${t(MONTH_NAMES[d.month - 1])} ${d.year}`
    if (d.month) return t(MONTH_NAMES[d.month - 1])
    if (d.year) return String(d.year)
    return t('No date set')
  }

  return (
    <div className="pb-24">
      {/* Top bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-[var(--color-text-primary)]">{t('Planning')}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-text-muted)]" />
            <input
              type="text"
              placeholder={t('Search plans...')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-52 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] pl-10 pr-4 py-2 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:border-[var(--color-primary)]"
            />
          </div>
          <select
            value={sortKey}
            onChange={(e) => setSortKey(e.target.value as SortKey)}
            className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none focus:border-[var(--color-primary)]"
          >
            <option value="updated">{t('Last edited')}</option>
            <option value="name">{t('Name')}</option>
            <option value="created">{t('Created')}</option>
          </select>
          <Button variant="primary" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            {t('New Planning')}
          </Button>
        </div>
      </div>

      {error ? (
        <div className="flex flex-col items-center justify-center py-20">
          <p className="mb-4 text-sm text-[var(--color-danger)]">{error}</p>
          <Button variant="secondary" onClick={refresh}>{t('Retry')}</Button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 px-6 text-center">
          <FileText className="mb-4 h-10 w-10 text-[var(--color-text-muted)]/50" />
          <h3 className="mb-2 text-lg font-semibold text-[var(--color-text-primary)]">
            {documents.length === 0 ? t('No planning documents yet') : t('No results found')}
          </h3>
          <p className="mb-5 text-sm text-[var(--color-text-muted)]">
            {documents.length === 0
              ? t('Create your first content plan to start planning like a pro.')
              : t('Try a different search term.')}
          </p>
          {documents.length === 0 && (
            <Button variant="primary" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              {t('Create your first plan')}
            </Button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((doc) => {
            const counts = platformCounts.get(doc.id)
            const platforms = counts ? [...counts.entries()].sort((a, b) => b[1] - a[1]) : []
            const completion = completionByDoc.get(doc.id) ?? 0
            return (
              <div
                key={doc.id}
                className="group relative flex cursor-pointer flex-col overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)] transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[var(--shadow-md)] hover:border-[var(--color-primary)]/40"
                onClick={() => router.push(wsPlanningPath(workspaceId, doc.id))}
              >
                {/* Cover color */}
                <div
                  className="h-2 w-full"
                  style={{ background: `linear-gradient(90deg, ${doc.color}, ${doc.color}66)` }}
                />

                <div className="flex flex-1 flex-col p-5">
                  <div className="mb-3 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        {doc.status === 'draft' && (
                          <span className="rounded-full bg-[var(--color-warning)]/10 px-2 py-0.5 text-[10px] font-semibold text-[var(--color-warning)]">
                            {t('Draft')}
                          </span>
                        )}
                        {doc.status === 'published' && (
                          <span className="rounded-full bg-[var(--color-primary)]/10 px-2 py-0.5 text-[10px] font-semibold text-[var(--color-primary)]">
                            {t('Published')}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 truncate text-[15px] font-semibold text-[var(--color-text-primary)]">
                        {doc.name}
                      </h3>
                      <p className="truncate text-xs text-[var(--color-text-muted)]">
                        {doc.brand || t('No brand')}
                      </p>
                    </div>
                    <div
                      ref={menuFor === doc.id ? menuRef : undefined}
                      className="relative"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        onClick={() => setMenuFor(menuFor === doc.id ? null : doc.id)}
                        className="cursor-pointer rounded-[var(--radius-sm)] p-1.5 text-[var(--color-text-muted)] opacity-0 transition-opacity hover:bg-[var(--color-surface-secondary)] group-hover:opacity-100"
                        aria-label={t('Document menu')}
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </button>
                      {menuFor === doc.id && (
                        <div className="absolute end-0 top-8 z-20 w-44 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-1.5 shadow-[var(--shadow-lg)]">
                          <MenuAction label={t('Open')} icon={FileText} onClick={() => router.push(wsPlanningPath(workspaceId, doc.id))} />
                          <MenuAction label={t('Duplicate')} icon={Copy} onClick={() => handleDuplicate(doc.id)} />
                          <MenuAction label={t('Rename')} icon={Pencil} onClick={() => setRenameFor(doc)} />
                          <MenuAction label={t('Share')} icon={Share} onClick={() => setShareFor(doc)} />
                          <MenuAction label={t('Delete')} icon={Trash2} danger onClick={() => setDeleteFor(doc)} />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Platform icons */}
                  {platforms.length > 0 && (
                    <div className="mb-3 flex items-center gap-3">
                      {platforms.map(([platform, count]) => (
                        <span
                          key={platform}
                          title={platform}
                          className="flex items-center gap-1 text-xs text-[var(--color-text-muted)]"
                        >
                          <PlatformIcon platform={platform} className="h-4 w-4" />
                          <span className="text-[11px]">{count}</span>
                        </span>
                      ))}
                    </div>
                  )}

                  <p className="mb-4 line-clamp-2 min-h-[2.5rem] flex-1 text-[13px] leading-relaxed text-[var(--color-text-secondary)]">
                    {doc.description || t('No description yet.')}
                  </p>

                  {/* Completion */}
                  <div className="mb-4 flex items-center gap-2">
                    <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-[var(--color-surface-secondary)]">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${completion}%`,
                          background: doc.color,
                        }}
                      />
                    </div>
                    <span className="shrink-0 text-[11px] font-medium text-[var(--color-text-muted)]">
                      {completion}%
                    </span>
                  </div>

                  <div className="flex items-center gap-3 border-t border-[var(--color-border)] pt-3 text-xs text-[var(--color-text-muted)]">
                    <span className="flex items-center gap-1">
                      <CalendarDays className="h-3.5 w-3.5" />
                      {monthYear(doc)}
                    </span>
                    <span>{doc.posts_count} {doc.posts_count === 1 ? t('post') : t('posts')}</span>
                    <span className="ml-auto truncate">{timeAgo(doc.updated_at, t)}</span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Create modal */}
      {createOpen && <CreatePlanningModal saving={creating} onClose={() => setCreateOpen(false)} onCreate={handleCreate} />}

      {/* Rename modal */}
      {renameFor && (
        <RenameModal
          document={renameFor}
          saving={renaming}
          onClose={() => setRenameFor(null)}
          onSave={(name) => setRenameFor({ ...renameFor, name })}
          onConfirm={handleRename}
        />
      )}

      {/* Delete confirm */}
      <ConfirmDialog
        open={!!deleteFor}
        onClose={() => setDeleteFor(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title={t('Delete planning document')}
        message={`This removes "${deleteFor?.name}" and all of its planning rows. This can't be undone.`}
        confirmLabel="Delete"
      />

      {/* Share modal */}
      <SharePlanningModal
        documentId={shareFor?.id ?? null}
        documentName={shareFor?.name ?? ''}
        open={!!shareFor}
        onClose={() => setShareFor(null)}
      />
    </div>
  )
}

function timeAgo(iso: string, t: (s: string, vars?: Record<string, string | number>) => string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return t('just now')
  if (mins < 60) return t('{mins}m ago', { mins })
  const hours = Math.floor(mins / 60)
  if (hours < 24) return t('{hours}h ago', { hours })
  const days = Math.floor(hours / 24)
  if (days < 30) return t('{days}d ago', { days })
  return fmtDate(new Date(iso), { month: 'short', day: 'numeric', year: 'numeric' })
}



function MenuAction({
  label,
  icon: Icon,
  onClick,
  danger,
}: {
  label: string
  icon: React.ComponentType<{ className?: string }>
  onClick: () => void
  danger?: boolean
}) {
  return (
    <button
      onClick={onClick}
      className={`flex w-full cursor-pointer items-center gap-2 rounded-[var(--radius-sm)] px-2.5 py-2 text-left text-sm transition-colors ${
        danger
          ? 'text-[var(--color-danger)] hover:bg-[var(--color-danger)]/10'
          : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]'
      }`}
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
    </button>
  )
}

const COLOR_OPTIONS = ['#7C3AED', '#2563EB', '#059669', '#DC2626', '#0066cc', '#EFA820', '#DB2777', '#7a7a7a']

function CreatePlanningModal({
  saving,
  onClose,
  onCreate,
}: {
  saving: boolean
  onClose: () => void
  onCreate: (data: { name: string; brand: string; month: string; year: string; description: string; color: string; template: string }) => void
}) {
  const { t } = useI18n()
  const [name, setName] = useState('')
  const [brand, setBrand] = useState('')
  const [month, setMonth] = useState('')
  const [year, setYear] = useState(String(new Date().getFullYear()))
  const [description, setDescription] = useState('')
  const [color, setColor] = useState(COLOR_OPTIONS[0])
  const [template, setTemplate] = useState('blank')
  const [error, setError] = useState<string | null>(null)

  const submit = () => {
    if (!name.trim()) {
      setError(t('Planning name is required'))
      return
    }
    onCreate({ name: name.trim(), brand: brand.trim(), month, year, description: description.trim(), color, template })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black" aria-hidden />
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[var(--radius-lg)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-xl)]"
      >
        <div className="mb-5 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-[var(--color-text-primary)]">{t('New planning')}</h3>
          <button
            onClick={onClose}
            className="cursor-pointer p-2 rounded-[var(--radius-sm)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] transition-colors"
            aria-label={t('Close')}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">{t('Planning name *')}</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('e.g. March Content Plan')}
              autoFocus
              className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">{t('Brand')}</label>
            <input
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder={t('e.g. MarketOS')}
              className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">{t('Month')}</label>
              <select
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]"
              >
                <option value="">{t('Any')}</option>
                 {MONTH_NAMES.map((m, i) => (
                  <option key={m} value={i + 1}>{t(m)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">{t('Year')}</label>
              <input
                type="number"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">{t('Description')}</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder={t('What is this plan about?')}
              className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)] resize-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-secondary)]">{t('Color')}</label>
            <div className="flex flex-wrap gap-2">
              {COLOR_OPTIONS.map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className={`h-8 w-8 cursor-pointer rounded-full transition-transform ${
                    color === c ? 'scale-110 ring-2 ring-[var(--color-primary)] ring-offset-2 ring-offset-[var(--color-surface)]' : 'hover:scale-105'
                  }`}
                  style={{ background: c }}
                  aria-label={`${t('Color')} ${c}`}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--color-text-secondary)]">
              {t('Template')}
            </label>
            <div className="grid grid-cols-2 gap-2">
              {PLANNING_TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTemplate(t.id)}
                  className={`flex cursor-pointer items-start gap-2 rounded-[var(--radius-md)] border p-3 text-left transition-colors ${
                    template === t.id
                      ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/5'
                      : 'border-[var(--color-border)] hover:border-[var(--color-primary)]/40'
                  }`}
                >
                  <span className="text-lg">{t.emoji}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-[var(--color-text-primary)]">{t.name}</span>
                    <span className="mt-0.5 block line-clamp-2 text-[11px] text-[var(--color-text-muted)]">{t.description}</span>
                  </span>
                  {template === t.id && (
                    <Check className="ms-auto mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-primary)]" />
                  )}
                </button>
              ))}
            </div>
          </div>

          {error && <p className="text-xs text-[var(--color-danger)]">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" type="button" onClick={onClose}>{t('Cancel')}</Button>
            <Button variant="primary" onClick={submit} loading={saving}>
              <Plus className="h-4 w-4" />
              {t('Create')}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

function RenameModal({
  document,
  saving,
  onClose,
  onSave,
  onConfirm,
}: {
  document: PlanningDocumentWithCount
  saving: boolean
  onClose: () => void
  onSave: (name: string) => void
  onConfirm: () => void
}) {
  const { t } = useI18n()
  const [name, setName] = useState(document.name)
  const [error, setError] = useState<string | null>(null)

  const submit = () => {
    if (!name.trim()) {
      setError(t('Name is required'))
      return
    }
    onSave(name.trim())
    onConfirm()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black" aria-hidden />
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-[var(--radius-lg)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-xl)]"
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-[var(--color-text-primary)]">{t('Rename planning')}</h3>
          <button
            onClick={onClose}
            className="cursor-pointer p-2 rounded-[var(--radius-sm)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          autoFocus
          className="mb-2 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-primary)]"
        />
        {error && <p className="mb-2 text-xs text-[var(--color-danger)]">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>{t('Cancel')}</Button>
          <Button variant="primary" onClick={submit} loading={saving}>{t('Save')}</Button>
        </div>
      </div>
    </div>
  )
}
