'use client'

import { useViewportClamp } from '@/lib/use-viewport-clamp'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { Markdown } from '@tiptap/markdown'
import {
  Search, Plus, Target, MoreHorizontal, CalendarDays, ArrowUpDown,
  ArrowUp, ArrowDown, CheckCircle, X, FilePlus2, LayoutTemplate,
  Upload, Loader2, FileText, Trash2,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { useToast } from '@/components/ui/Toast'
import {
  listStrategies, createStrategy, archiveStrategy, restoreStrategy, deleteStrategy,
} from '@/lib/actions/strategy'
import { must } from '@/lib/action-result'
import { listTemplatesSummary, createStrategyFromTemplate } from '@/lib/actions/strategy-templates'
import { wsPath, wsStrategyPath } from '@/lib/workspace-paths'
import { TEMPLATE_CATEGORY_LABELS } from '@/lib/strategy-templates'
import { BrandLogoUploader } from './StrategyMetaSidebar'
import type { Strategy, StrategyTemplate } from '@/types'
import { useI18n } from '@/components/I18nProvider'
import { fmtDate } from '@/lib/format-localized'


const statusPill: Record<string, string> = {
  draft: 'bg-[var(--color-warning)]/10 text-[var(--color-warning)]',
  published: 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]',
  archived: 'bg-[var(--color-text-muted)]/10 text-[var(--color-text-muted)]',
}

const statusLabel: Record<string, string> = { draft: 'Draft', published: 'Published', archived: 'Archived' }

type FilterStatus = 'all' | 'draft' | 'published' | 'archived'
type SortKey = 'updated' | 'name' | 'created'

function extractPreview(content: Record<string, unknown> | null): string {
  if (!content) return ''
  let out = ''
  const walk = (nodes: unknown): boolean => {
    if (out.length >= 140) return false
    if (Array.isArray(nodes)) {
      for (const node of nodes) {
        if (!walk(node)) return false
      }
      return true
    }
    if (nodes && typeof nodes === 'object') {
      const n = nodes as { type?: string; text?: string; content?: unknown[] }
      if (n.type === 'taskList' || n.type === 'bulletList' || n.type === 'orderedList') return true
      if (typeof n.text === 'string' && n.text.trim()) {
        out += (out ? ' ' : '') + n.text.trim()
        return true
      }
      return walk(n.content)
    }
    return true
  }
  walk((content as { content?: unknown[] }).content)
  return out.length > 140 ? out.slice(0, 137) + '…' : out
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
  return fmtDate(new Date(iso), { month: 'short', day: 'numeric', year: 'numeric' })
}

interface StrategyLibraryProps {
  workspaceId: string
  initialStrategies: Strategy[]
  initialError?: string | null
}

export function StrategyLibrary({ workspaceId, initialStrategies, initialError = null }: StrategyLibraryProps) {
  const { t } = useI18n()
  const router = useRouter()
  const { toast } = useToast()
  const [strategies, setStrategies] = useState<Strategy[]>(initialStrategies)
  const [error, setError] = useState<string | null>(initialError)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<FilterStatus>('all')
  const [sort, setSort] = useState<SortKey>('updated')
  const [filterOpen, setFilterOpen] = useState(false)
  const [sortOpen, setSortOpen] = useState(false)
  const [menuFor, setMenuFor] = useState<string | null>(null)
  const [deleteFor, setDeleteFor] = useState<Strategy | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const [newName, setNewName] = useState('')
  const [newLogo, setNewLogo] = useState('')
  const [templates, setTemplates] = useState<StrategyTemplate[]>([])
  const [templatesLoading, setTemplatesLoading] = useState(false)
  const [templateCategory, setTemplateCategory] = useState('all')
  const [importText, setImportText] = useState('')
  const [importFormat, setImportFormat] = useState<'markdown' | 'html'>('markdown')
  const [importName, setImportName] = useState('')
  const [parsedDoc, setParsedDoc] = useState<Record<string, unknown> | null>(null)
  const [createTab, setCreateTab] = useState<'blank' | 'template' | 'import'>('blank')
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!menuFor) return
    const handler = () => setMenuFor(null)
    document.addEventListener('click', handler)
    return () => document.removeEventListener('click', handler)
  }, [menuFor])

  const loadTemplates = useCallback(async () => {
    setTemplatesLoading(true)
    try {
      setTemplates(must(await listTemplatesSummary(workspaceId)))
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('Failed to load templates'))
    } finally {
      setTemplatesLoading(false)
    }
  }, [workspaceId, toast, t])

  const filtered = useMemo(() => {
    let list = strategies
    if (filter !== 'all') list = list.filter((s) => s.status === filter)
    if (search.trim()) {
      const q = search.trim().toLowerCase()
      list = list.filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          extractPreview(s.content).toLowerCase().includes(q) ||
          s.brand_name.toLowerCase().includes(q),
      )
    }
    const sorted = [...list]
    if (sort === 'name') sorted.sort((a, b) => a.title.localeCompare(b.title))
    else if (sort === 'created') sorted.sort((a, b) => b.created_at.localeCompare(a.created_at))
    else sorted.sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    return sorted
  }, [strategies, filter, search, sort])

  const filteredTemplates = useMemo(() => {
    if (templateCategory === 'all') return templates
    return templates.filter((t) => t.category === templateCategory)
  }, [templates, templateCategory])

  const createFromTemplate = useCallback(
    async (tpl: StrategyTemplate) => {
      setCreating(true)
      try {
        const strategy = must(await createStrategyFromTemplate(workspaceId, tpl.id))
        toast('success', t('Created strategy from template "{name}"', { name: tpl.name }))
        router.push(wsStrategyPath(workspaceId, strategy.id))
      } catch (err) {
        toast('error', err instanceof Error ? err.message : t('Failed to create strategy'))
        setCreating(false)
      }
    },
    [workspaceId, router, toast, t],
  )

  const handleCreate = useCallback(async () => {
    setCreating(true)
    try {
      const strategy = must(await createStrategy(workspaceId, {
        title: newName.trim() || 'Untitled strategy',
        logo_url: newLogo,
      }))
      toast('success', t('Strategy created'))
      router.push(wsStrategyPath(workspaceId, strategy.id))
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('Failed to create strategy'))
      setCreating(false)
    }
  }, [workspaceId, newName, newLogo, router, toast, t])

  const handleImport = useCallback(async () => {
    if (!parsedDoc && !importText.trim()) {
      toast('error', t('Paste content or upload a file first'))
      return
    }
    setCreating(true)
    try {
      const strategy = must(await createStrategy(workspaceId, {
        title: importName.trim() || t('Imported document'),
        logo_url: newLogo,
        content: parsedDoc ?? {
          type: 'doc',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: importText.trim() }] }],
        },
      }))
      toast('success', t('Document imported'))
      router.push(wsStrategyPath(workspaceId, strategy.id))
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('Import failed'))
      setCreating(false)
    }
  }, [workspaceId, parsedDoc, importText, importName, newLogo, router, toast, t])

  const handleFile = useCallback(
    (file: File) => {
      const ext = file.name.split('.').pop()?.toLowerCase()
      const format = ext === 'html' || ext === 'htm' ? 'html' : 'markdown'
      setImportFormat(format)
      setImportName(file.name.replace(/\.[^.]+$/, ''))
      const reader = new FileReader()
      reader.onload = () => setImportText(String(reader.result ?? ''))
      reader.readAsText(file)
    },
    [],
  )

  const handleConverted = useCallback((doc: Record<string, unknown>) => {
    setParsedDoc(doc)
  }, [])

  const applyStatus = useCallback((id: string, status: Strategy['status']) => {
    setStrategies((prev) =>
      prev.map((s) =>
        s.id === id
          ? { ...s, status, updated_at: new Date().toISOString(), archived_at: status === 'archived' ? new Date().toISOString() : null }
          : s,
      ),
    )
  }, [])

  const handleArchive = useCallback(
    async (id: string) => {
      try {
        await archiveStrategy(id)
        applyStatus(id, 'archived')
        toast('success', t('Strategy archived'))
      } catch (err) {
        toast('error', err instanceof Error ? err.message : t('Archive failed'))
      }
    },
    [applyStatus, toast, t],
  )

  const handleRestore = useCallback(
    async (id: string) => {
      try {
        await restoreStrategy(id)
        applyStatus(id, 'draft')
        toast('success', t('Strategy restored'))
      } catch (err) {
        toast('error', err instanceof Error ? err.message : t('Restore failed'))
      }
    },
    [applyStatus, toast, t],
  )

  const handleDelete = useCallback(async () => {
    if (!deleteFor) return
    setDeleting(true)
    try {
      await deleteStrategy(deleteFor.id)
      setStrategies((prev) => prev.filter((s) => s.id !== deleteFor.id))
      setDeleteFor(null)
      toast('success', t('Strategy removed'))
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('Delete failed'))
    } finally {
      setDeleting(false)
    }
  }, [deleteFor, toast, t])

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <p className="text-sm text-[var(--color-danger)] mb-4">{error}</p>
        <Button
          variant="secondary"
          onClick={() => {
            listStrategies(workspaceId).then((r) => {
              setStrategies(r.data ?? [])
              setError(null)
            }              ).catch((err) => setError(err instanceof Error ? err.message : t('Failed to load strategies')))
          }}
        >
          {t('Retry')}
        </Button>
      </div>
    )
  }

  const showEmpty = strategies.length === 0

  return (
    <div className="pb-24">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[var(--color-text-primary)]">{t('My Strategies')}</h1>
          <p className="mt-0.5 text-sm text-[var(--color-text-muted)]">{t('Marketing and content plans for your brand — written and shared from one place.')}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" className="h-10" onClick={() => router.push(wsPath(workspaceId, 'strategy/templates'))}>
            <LayoutTemplate className="h-4 w-4" />
            {t('Templates')}
          </Button>
          <Button variant="primary" className="h-10" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            {t('New strategy')}
          </Button>
        </div>
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('Search strategies…')}
            className="h-10 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] pl-9 pr-3 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] transition-shadow"
          />
        </div>

        <FilterDropdown
          open={filterOpen}
          onOpenChange={setFilterOpen}
          value={filter}
          options={[
            { value: 'all', label: t('All') },
            { value: 'draft', label: t('Draft') },
            { value: 'archived', label: t('Archived') },
          ]}
          onSelect={(v) => setFilter(v as FilterStatus)}
        />

        <FilterDropdown
          open={sortOpen}
          onOpenChange={setSortOpen}
          value={sort}
          options={[
            { value: 'updated', label: t('Last edited'), icon: ArrowUpDown },
            { value: 'name', label: t('Name'), icon: ArrowDown },
            { value: 'created', label: t('Created'), icon: ArrowUp },
          ]}
          onSelect={(v) => setSort(v as SortKey)}
        />
      </div>

      {showEmpty ? (
        <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
          <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-[var(--radius-xl)] bg-gradient-to-br from-[var(--color-primary)]/10 to-[var(--color-primary)]/25">
            <Target className="h-12 w-12 text-[var(--color-primary)]" />
          </div>
          <h3 className="text-xl font-semibold text-[var(--color-text-primary)] mb-2">{t('Start your first strategy')}</h3>
          <p className="mb-7 text-sm text-[var(--color-text-muted)] max-w-sm">
            {t('Begin from a ready template, a blank page, or import an existing document.')}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button variant="primary" className="h-11 px-5" onClick={() => setCreateOpen(true)}>
              <FilePlus2 className="h-4 w-4" />
              {t('Blank strategy')}
            </Button>
            <Button variant="secondary" className="h-11 px-5" onClick={() => router.push(wsPath(workspaceId, 'strategy/templates'))}>
              <LayoutTemplate className="h-4 w-4" />
              {t('Pick a template')}
            </Button>
            <Button variant="secondary" className="h-11 px-5" onClick={() => setCreateOpen(true)}>
              <Upload className="h-4 w-4" />
              {t('Import document')}
            </Button>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
          <Search className="mb-4 h-8 w-8 text-[var(--color-text-muted)]" />
          <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-2">{t('No results found')}</h3>
          <p className="text-sm text-[var(--color-text-muted)]">{t('Try a different search term or filter.')}</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((s) => (
            <div
              key={s.id}
              onClick={() => router.push(wsStrategyPath(workspaceId, s.id))}
              className="group relative flex cursor-pointer flex-col rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-sm)] transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[var(--shadow-md)] hover:border-[var(--color-primary)]/40"
            >
              <div className="mb-4 flex items-start justify-between gap-2">
                <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-[var(--radius-md)] bg-gradient-to-br from-[var(--color-surface-secondary)] to-[var(--color-primary)]/10">
                  {s.logo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={s.logo_url} alt={s.brand_name || s.title} className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-2xl">{s.emoji || '📄'}</span>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      setDeleteFor(s)
                    }}
                    className="relative z-10 cursor-pointer rounded-[var(--radius-sm)] p-1.5 text-[var(--color-text-muted)] opacity-0 transition-opacity hover:bg-[var(--color-danger)]/10 hover:text-[var(--color-danger)] group-hover:opacity-100"
                    aria-label={t('Remove strategy')}
                    title={t('Remove strategy')}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      setMenuFor(menuFor === s.id ? null : s.id)
                    }}
                    className="relative z-10 cursor-pointer rounded-[var(--radius-sm)] p-1.5 text-[var(--color-text-muted)] opacity-0 transition-opacity hover:bg-[var(--color-surface-secondary)] group-hover:opacity-100"
                    aria-label={t('Strategy menu')}
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </button>
                </div>
              </div>

                <h3 className="mb-1 truncate text-[15px] font-semibold text-[var(--color-text-primary)]">
                {s.title || t('Untitled strategy')}
              </h3>

              <div className="mb-2.5 flex items-center gap-2">
                  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusPill[s.status] || statusPill.draft}`}>
                  {t(statusLabel[s.status] || s.status)}
                </span>
                {s.brand_name && (
                  <span className="truncate text-xs text-[var(--color-text-muted)]">{s.brand_name}</span>
                )}
              </div>

              <p className="mb-4 line-clamp-2 min-h-[2.5rem] text-[13px] leading-relaxed text-[var(--color-text-secondary)]">
                {extractPreview(s.content) || t('No content yet — open the studio to start writing.')}
              </p>

              <div className="mt-auto flex items-center gap-1.5 border-t border-[var(--color-border)] pt-3 text-xs text-[var(--color-text-muted)]">
                <CalendarDays className="h-3.5 w-3.5" />
                {t('Last edited')} {timeAgo(s.updated_at)}
              </div>

              {menuFor === s.id && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute right-12 top-16 z-20 w-44 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-1.5 shadow-[var(--shadow-lg)]"
                >
                  {s.status === 'archived' && (
                    <MenuAction
                      label={t('Restore')}
                      icon={CheckCircle}
                      onClick={() => handleRestore(s.id)}
                    />
                  )}
                  {s.status !== 'archived' && (
                    <MenuAction
                      label={t('Archive')}
                      icon={FileText}
                      danger
                      onClick={() => handleArchive(s.id)}
                    />
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {strategies.length > 0 && (
        <div className="fixed bottom-6 right-6 z-30">
          <Button variant="primary" className="h-12 rounded-full px-6 shadow-lg" onClick={() => setCreateOpen(true)}>
            <Plus className="h-5 w-5" />
            {t('New strategy')}
          </Button>
        </div>
      )}

      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setCreateOpen(false)}>
          <div className="absolute inset-0 bg-black" aria-hidden />
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl rounded-[var(--radius-lg)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-xl)]"
          >
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[var(--color-text-primary)]">{t('New strategy')}</h3>
              <button
                onClick={() => {
                  setCreateOpen(false)
                  setImportText('')
                  setParsedDoc(null)
                  setImportName('')
                }}
                className="cursor-pointer p-2 rounded-[var(--radius-sm)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] transition-colors"
                aria-label={t('Close')}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mb-5 flex gap-1.5 rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] p-1">
              {([
                { id: 'blank', label: t('Blank page'), icon: FilePlus2 },
                { id: 'template', label: t('Pick a template'), icon: LayoutTemplate },
                { id: 'import', label: t('Import document'), icon: Upload },
              ] as const).map((tab) => {
                const Icon = tab.icon
                const active = (createTab === tab.id)
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setCreateTab(tab.id)
                      if (tab.id === 'template' && templates.length === 0) loadTemplates()
                    }}
                    className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[var(--radius-sm)] px-3 py-2 text-sm font-medium transition-colors ${
                      active ? 'bg-[var(--color-surface)] text-[var(--color-primary)] shadow-sm' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {tab.label}
                  </button>
                )
              })}
            </div>

            {createTab === 'blank' && (
              <div>
                <label className="mb-1.5 block text-sm font-medium text-[var(--color-text-secondary)]">{t('Strategy name')}</label>
                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCreate()
                  }}
                  placeholder={t('e.g. Q3 growth strategy')}
                  autoFocus
                  className="mb-4 h-12 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] transition-shadow"
                />

                <label className="mb-1.5 block text-sm font-medium text-[var(--color-text-secondary)]">{t('Brand logo')}</label>
                <div className="mb-5">
                  <BrandLogoUploader value={newLogo} onChange={setNewLogo} />
                </div>

                <Button variant="primary" className="w-full h-11" loading={creating} onClick={handleCreate}>
                  <Plus className="h-4 w-4" />
                  {t('Create strategy')}
                </Button>
              </div>
            )}

            {createTab === 'template' && (
              <div className="max-h-[55vh] overflow-y-auto scrollbar-thin">
                {templatesLoading ? (
                  <div className="flex items-center justify-center py-12 text-sm text-[var(--color-text-muted)]">
                    <Loader2 className="me-2 h-4 w-4 animate-spin" />
                    {t('Loading templates…')}
                  </div>
                ) : (
                  <>
                    <div className="mb-3 flex flex-wrap gap-1.5">
                      <button
                        onClick={() => setTemplateCategory('all')}
                        className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                          templateCategory === 'all'
                            ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
                            : 'border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]'
                        }`}
                      >
                        {t('All')}
                      </button>
                      {Object.keys(TEMPLATE_CATEGORY_LABELS).map((c) => (
                        <button
                          key={c}
                          onClick={() => setTemplateCategory(c)}
                          className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                            templateCategory === c
                              ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
                              : 'border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]'
                          }`}
                        >
                          {t(TEMPLATE_CATEGORY_LABELS[c])}
                        </button>
                      ))}
                    </div>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {filteredTemplates.map((tpl) => (
                        <button
                          key={tpl.id}
                          onClick={() => createFromTemplate(tpl)}
                          disabled={creating}
                          className="group flex cursor-pointer items-start gap-3 rounded-[var(--radius-md)] border border-[var(--color-border)] p-3.5 text-left transition-all hover:border-[var(--color-primary)]/50 hover:bg-[var(--color-surface-secondary)] disabled:opacity-60"
                        >
                          <span className="text-2xl">{tpl.emoji}</span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-semibold text-[var(--color-text-primary)] group-hover:text-[var(--color-primary)]">{tpl.name}</span>
                            <span className="mt-0.5 block line-clamp-2 text-xs leading-relaxed text-[var(--color-text-muted)]">{tpl.description}</span>
                            <span className="mt-1.5 block text-[10px] font-medium uppercase tracking-wider text-[var(--color-primary)]">
                              {t(TEMPLATE_CATEGORY_LABELS[tpl.category] || tpl.category)}
                            </span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {createTab === 'import' && (
              <div className="space-y-4">
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="flex cursor-pointer flex-col items-center justify-center rounded-[var(--radius-md)] border-2 border-dashed border-[var(--color-border)] px-4 py-8 text-center hover:border-[var(--color-primary)] hover:bg-[var(--color-surface-secondary)] transition-colors"
                >
                  <Upload className="mb-2 h-6 w-6 text-[var(--color-text-muted)]" />
                  <p className="text-sm font-medium text-[var(--color-text-primary)]">{t('Upload a file (.md, .txt or .html)')}</p>
                  <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">{t('Supports Markdown and Word documents exported as HTML')}</p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".md,.markdown,.txt,.html,.htm"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (f) handleFile(f)
                    }}
                  />
                </div>

                {importText && <DocConverter text={importText} format={importFormat} onDoc={handleConverted} />}

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-[var(--color-text-secondary)]">{t('Or paste content here')}</label>
                  <textarea
                    value={importText}
                    onChange={(e) => {
                      setImportText(e.target.value)
                      setParsedDoc(null)
                    }}
                    rows={6}
                    placeholder={t('Paste Markdown or HTML text…')}
                    className="w-full resize-none rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-3 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                  />
                </div>

                <label className="mb-1.5 block text-sm font-medium text-[var(--color-text-secondary)]">{t('Document name')}</label>
                <input
                  value={importName}
                  onChange={(e) => setImportName(e.target.value)}
                  placeholder={t('Name of the imported strategy')}
                  className="h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                />

                <Button variant="primary" className="w-full h-11" loading={creating} onClick={handleImport} disabled={!importText.trim()}>
                  <Upload className="h-4 w-4" />
                  {t('Import and create')}
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteFor}
        onClose={() => setDeleteFor(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title={t('Remove strategy')}
        message={t('This removes "{title}" from My Strategies. The strategy can\'t be recovered.', { title: deleteFor?.title || t('Untitled strategy') })}
        confirmLabel={t('Remove')}
      />
    </div>
  )
}

function DocConverter({
  text, format, onDoc,
}: {
  text: string
  format: 'markdown' | 'html'
  onDoc: (doc: Record<string, unknown>) => void
}) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [StarterKit.configure({ codeBlock: false }), Markdown],
    content: '',
  })

  useEffect(() => {
    if (!editor || !text.trim()) return
    if (format === 'markdown') {
      editor.commands.setContent(text, { contentType: 'markdown' })
    } else {
      editor.commands.setContent(text)
    }
    onDoc(editor.getJSON())
  }, [text, format, editor, onDoc])

  return null
}

function FilterDropdown({
  open,
  onOpenChange,
  value,
  options,
  onSelect,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  value: string
  options: { value: string; label: string; icon?: React.ComponentType<{ className?: string }> }[]
  onSelect: (v: string) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const popRef = useRef<HTMLDivElement>(null)
  useViewportClamp(popRef, open)
  const selected = options.find((o) => o.value === value)

  useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onOpenChange(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open, onOpenChange])

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => onOpenChange(!open)}
        className="flex h-10 cursor-pointer items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 text-sm font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-surface-hover)] transition-colors"
      >
        <ArrowUpDown className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
        {selected?.label}
      </button>
      {open && (
        <div ref={popRef} className="absolute start-0 top-11 z-40 w-44 max-w-[calc(100vw-1rem)] rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-1.5 shadow-[var(--shadow-lg)]">
          {options.map((o) => {
            const Icon = o.icon
            return (
              <button
                key={o.value}
                onClick={() => {
                  onSelect(o.value)
                  onOpenChange(false)
                }}
                className={`flex w-full cursor-pointer items-center gap-2 rounded-[var(--radius-sm)] px-2.5 py-2 text-left text-sm transition-colors ${
                  o.value === value
                    ? 'bg-[var(--color-primary)]/10 text-[var(--color-primary)] font-medium'
                    : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]'
                }`}
              >
                {Icon && <Icon className="h-3.5 w-3.5" />}
                {o.label}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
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
