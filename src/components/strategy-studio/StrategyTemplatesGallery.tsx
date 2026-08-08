'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft, Search, Star, MoreHorizontal, Copy, Trash2, Download,
  Upload, Plus, Loader2, LayoutTemplate,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import {
  listTemplatesSummary, createStrategyFromTemplate, deleteTemplate, toggleFavoriteTemplate, exportTemplate, importTemplate,
  duplicateTemplate,
} from '@/lib/actions/strategy-templates'
import { TEMPLATE_CATEGORY_LABELS } from '@/lib/strategy-templates'
import type { StrategyTemplate } from '@/types'
import { wsPath, wsStrategyPath } from '@/lib/workspace-paths'

interface TemplatesGalleryProps {
  workspaceId: string
  initialTemplates: StrategyTemplate[]
  initialError?: string | null
}

export function StrategyTemplatesGallery({ workspaceId, initialTemplates, initialError = null }: TemplatesGalleryProps) {
  const router = useRouter()
  const { toast } = useToast()
  const [templates, setTemplates] = useState<StrategyTemplate[]>(initialTemplates)
  const [error, setError] = useState<string | null>(initialError)
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const [menuFor, setMenuFor] = useState<string | null>(null)
  const [usingId, setUsingId] = useState<string | null>(null)
  const importInputRef = useRef<HTMLInputElement>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setTemplates(await listTemplatesSummary(workspaceId))
      setError(null)
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to load templates')
    } finally {
      setLoading(false)
    }
  }, [workspaceId, toast])

  useEffect(() => {
    if (!menuFor) return
    const handler = () => setMenuFor(null)
    document.addEventListener('click', handler)
    return () => document.removeEventListener('click', handler)
  }, [menuFor])

  const filtered = useMemo(() => {
    let list = templates
    if (category !== 'all') list = list.filter((t) => t.category === category)
    if (favoritesOnly) list = list.filter((t) => t.is_favorite)
    if (search.trim()) {
      const q = search.trim().toLowerCase()
      list = list.filter((t) => t.name.toLowerCase().includes(q) || t.description.toLowerCase().includes(q))
    }
    return list
  }, [templates, category, favoritesOnly, search])

  const applyTemplate = useCallback(
    async (t: StrategyTemplate) => {
      setUsingId(t.id)
      try {
        const strategy = await createStrategyFromTemplate(workspaceId, t.id)
        toast('success', `Created strategy from template ${t.name}`)
        router.push(wsStrategyPath(workspaceId, strategy.id))
      } catch (err) {
        toast('error', err instanceof Error ? err.message : 'Failed to create strategy')
        setUsingId(null)
      }
    },
    [workspaceId, router, toast],
  )

  const handleDuplicate = useCallback(
    async (id: string) => {
      try {
        await duplicateTemplate(id)
        toast('success', 'Template duplicated')
        load()
      } catch (err) {
        toast('error', err instanceof Error ? err.message : 'Duplicate failed')
      }
    },
    [toast, load],
  )

  const handleDelete = useCallback(
    async (id: string) => {
      try {
        await deleteTemplate(id)
        toast('success', 'Template deleted')
        load()
      } catch (err) {
        toast('error', err instanceof Error ? err.message : 'Delete failed')
      }
    },
    [toast, load],
  )

  const handleFavorite = useCallback(
    async (t: StrategyTemplate) => {
      try {
        await toggleFavoriteTemplate(t.id)
        setTemplates((prev) => prev.map((x) => (x.id === t.id ? { ...x, is_favorite: !x.is_favorite } : x)))
      } catch (err) {
        toast('error', err instanceof Error ? err.message : 'Failed to update favorite')
      }
    },
    [toast],
  )

  const handleExport = useCallback(
    async (t: StrategyTemplate) => {
      try {
        const payload = await exportTemplate(t.id)
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `${t.name}.template.json`
        a.click()
        URL.revokeObjectURL(url)
        toast('success', 'Template exported')
      } catch (err) {
        toast('error', err instanceof Error ? err.message : 'Export failed')
      }
    },
    [toast],
  )

  const handleImportFile = useCallback(
    async (file: File) => {
      try {
        const text = await file.text()
        const payload = JSON.parse(text)
        if (!payload.name || !payload.content) throw new Error('Invalid template file')
        await importTemplate(workspaceId, {
          name: String(payload.name),
          category: TEMPLATE_CATEGORY_LABELS[payload.category] ? String(payload.category) : 'content',
          emoji: String(payload.emoji || '📋'),
          description: String(payload.description || ''),
          content: payload.content,
          metadata: payload.metadata ?? {},
        })
        toast('success', 'Template imported')
        load()
      } catch (err) {
        toast('error', err instanceof Error ? err.message : 'Import failed')
      }
    },
    [workspaceId, toast, load],
  )

  return (
    <div className="pb-24">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push(wsPath(workspaceId, 'strategy'))}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-2 text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Strategies
          </button>
          <div>
            <h1 className="text-xl font-bold text-[var(--color-text-primary)]">Strategy Templates</h1>
            <p className="mt-0.5 text-sm text-[var(--color-text-muted)]">Start fast from ready templates — or create your own.</p>
          </div>
        </div>
        <Button variant="secondary" className="h-10" onClick={() => importInputRef.current?.click()}>
          <Upload className="h-4 w-4" />
          Import template
        </Button>
        <input
          ref={importInputRef}
          type="file"
          accept=".json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) handleImportFile(f)
          }}
        />
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search templates…"
            className="h-10 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] pl-9 pr-3 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] transition-shadow"
          />
        </div>

        <button
          onClick={() => setFavoritesOnly((v) => !v)}
          className={`flex h-10 cursor-pointer items-center gap-1.5 rounded-[var(--radius-md)] border px-3.5 text-sm font-medium transition-colors ${
            favoritesOnly
              ? 'border-[var(--color-warning)] bg-[var(--color-warning)]/10 text-[var(--color-warning)]'
              : 'border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]'
          }`}
        >
          <Star className={`h-3.5 w-3.5 ${favoritesOnly ? 'fill-current' : ''}`} />
          Favorites
        </button>
      </div>

      <div className="mb-6 flex flex-wrap gap-1.5">
        <button
          onClick={() => setCategory('all')}
          className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
            category === 'all'
              ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
              : 'border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]'
          }`}
        >
          All
        </button>
        {Object.entries(TEMPLATE_CATEGORY_LABELS).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setCategory(key)}
            className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
              category === key
                ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
                : 'border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {error ? (
        <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
          <p className="mb-4 text-sm text-[var(--color-danger)]">{error}</p>
          <Button variant="secondary" onClick={load}>Retry</Button>
        </div>
      ) : loading ? (
        <div className="flex items-center justify-center py-20 text-sm text-[var(--color-text-muted)]">
          <Loader2 className="me-2 h-4 w-4 animate-spin" />
          Loading templates…
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-[var(--radius-xl)] bg-[var(--color-surface-secondary)]">
            <LayoutTemplate className="h-8 w-8 text-[var(--color-text-muted)]" />
          </div>
          <h3 className="text-lg font-semibold text-[var(--color-text-primary)] mb-1">No templates yet</h3>
          <p className="text-sm text-[var(--color-text-muted)]">Try another category or import a template from a JSON file.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((t) => (
            <div
              key={t.id}
              className="group relative flex cursor-pointer flex-col rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-sm)] transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[var(--shadow-md)] hover:border-[var(--color-primary)]/40"
              onClick={() => applyTemplate(t)}
            >
              <div className="mb-3 flex items-start justify-between gap-2">
                <div className="flex h-12 w-12 items-center justify-center rounded-[var(--radius-md)] bg-gradient-to-br from-[var(--color-surface-secondary)] to-[var(--color-primary)]/10 text-2xl">
                  {t.emoji}
                </div>
                <div className="flex items-center gap-0.5">
                  {!t.is_system && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        handleFavorite(t)
                      }}
                      className={`relative z-10 cursor-pointer rounded-[var(--radius-sm)] p-1.5 transition-colors ${
                        t.is_favorite ? 'text-[var(--color-warning)]' : 'text-[var(--color-text-muted)] opacity-0 hover:opacity-100 group-hover:opacity-100'
                      }`}
                      title={t.is_favorite ? 'Remove from favorites' : 'Add to favorites'}
                    >
                      <Star className={`h-4 w-4 ${t.is_favorite ? 'fill-current' : ''}`} />
                    </button>
                  )}
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      setMenuFor(menuFor === t.id ? null : t.id)
                    }}
                    className="relative z-10 cursor-pointer rounded-[var(--radius-sm)] p-1.5 text-[var(--color-text-muted)] opacity-0 transition-opacity hover:bg-[var(--color-surface-secondary)] group-hover:opacity-100"
                    aria-label="Template menu"
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <h3 className="mb-1 truncate text-[15px] font-semibold text-[var(--color-text-primary)]">{t.name}</h3>
              <p className="mb-3 line-clamp-2 min-h-[2.5rem] text-[13px] leading-relaxed text-[var(--color-text-secondary)]">{t.description}</p>

              <div className="mt-auto flex items-center justify-between border-t border-[var(--color-border)] pt-3">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-primary)]">
                  {TEMPLATE_CATEGORY_LABELS[t.category] || t.category}
                </span>
                <span className="flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
                  {t.is_system && <span className="rounded-full bg-[var(--color-primary)]/10 px-2 py-0.5 text-[10px] font-semibold text-[var(--color-primary)]">Official</span>}
                  <Button variant="ghost" className="h-8 px-2.5 text-xs" loading={usingId === t.id} onClick={(e) => { e.stopPropagation(); applyTemplate(t) }}>
                    <Plus className="h-3.5 w-3.5" />
                    Use
                  </Button>
                </span>
              </div>

              {menuFor === t.id && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute right-12 top-14 z-20 w-48 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-1.5 shadow-[var(--shadow-lg)]"
                >
                  <MenuAction label="Duplicate template" icon={Copy} onClick={() => handleDuplicate(t.id)} />
                  <MenuAction label="Export file" icon={Download} onClick={() => handleExport(t)} />
                  {!t.is_system && (
                    <MenuAction label="Delete" icon={Trash2} danger onClick={() => handleDelete(t.id)} />
                  )}
                </div>
              )}
            </div>
          ))}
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
