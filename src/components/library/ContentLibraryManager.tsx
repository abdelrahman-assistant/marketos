'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { LayoutGrid, Library, Plus, Search } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { EmptyState } from '@/components/ui/EmptyState'
import { SkeletonCard } from '@/components/ui/Skeleton'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { useToast } from '@/components/ui/Toast'
import { ContentItemCard } from './ContentItemCard'
import { ContentCreateDrawer, ContentEditDrawer, ContentDetailsDrawer } from './ContentItemDrawers'
import { listContentItems, deleteContentItem } from '@/lib/actions/content-library'
import { must } from '@/lib/action-result'
import { CONTENT_ITEM_TYPE_META, contentItemTypeMeta } from '@/lib/content-library'
import type { ContentItem, ContentItemType } from '@/types'
import type { WorkspaceRole } from '@/types/roles'
import { useI18n } from '@/components/I18nProvider'

type TypeFilter = ContentItemType | 'all'

const FILTERS: { key: TypeFilter; label: string; short: string }[] = [
  { key: 'all', label: 'الكل', short: 'All' },
  ...CONTENT_ITEM_TYPE_META.map((meta) => ({ key: meta.key, label: meta.label, short: meta.short })),
]

interface ContentLibraryManagerProps {
  workspaceId: string
  role: WorkspaceRole | null
  initialType: ContentItemType | null
  initialItems: ContentItem[]
  initialError?: string | null
}

export function ContentLibraryManager({
  workspaceId,
  role,
  initialType,
  initialItems,
  initialError = null,
}: ContentLibraryManagerProps) {
  const { t } = useI18n()
  const router = useRouter()
  const { toast } = useToast()

  const canManage = role !== 'employee'

  const [items, setItems] = useState<ContentItem[]>(initialItems)
  const [error, setError] = useState<string | null>(initialError)
  const [loading, setLoading] = useState(false)

  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [activeType, setActiveType] = useState<TypeFilter>(initialType ?? 'all')

  const [createOpen, setCreateOpen] = useState(false)
  const [editFor, setEditFor] = useState<ContentItem | null>(null)
  const [detailsFor, setDetailsFor] = useState<ContentItem | null>(null)
  const [deleteFor, setDeleteFor] = useState<ContentItem | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300)
    return () => clearTimeout(timer)
  }, [search])

  const fetchAll = useCallback(
    (wsId: string) => listContentItems(wsId),
    [],
  )

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setItems(must(await fetchAll(workspaceId)))
    } catch (err) {
      setError(err instanceof Error ? err.message : t('تعذر تحميل المحتوى'))
    } finally {
      setLoading(false)
    }
  }, [workspaceId, fetchAll])

  const selectType = useCallback(
    (t: TypeFilter) => {
      setActiveType(t)
      const base = `/workspace/${workspaceId}/library`
      router.replace(t === 'all' ? base : `${base}?type=${t}`, { scroll: false })
    },
    [workspaceId, router],
  )

  const handleCreated = useCallback((item: ContentItem) => {
    setItems((prev) => [item, ...prev])
    setDetailsFor(item)
  }, [])

  const handleUpdated = useCallback((item: ContentItem) => {
    setItems((prev) => [item, ...prev.filter((x) => x.id !== item.id)])
  }, [])

  const handleDelete = useCallback(
    async (item: ContentItem) => {
      setDeleting(true)
      try {
        await deleteContentItem(item.id)
        setItems((prev) => prev.filter((x) => x.id !== item.id))
        if (detailsFor?.id === item.id) setDetailsFor(null)
        toast('success', t('تم حذف المحتوى'))
      } catch (err) {
        toast('error', err instanceof Error ? err.message : t('تعذر حذف المحتوى'))
      } finally {
        setDeleting(false)
        setDeleteFor(null)
      }
    },
    [detailsFor, toast],
  )

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase()
    return items
      .filter((item) => activeType === 'all' || item.type === activeType)
      .filter((item) => {
        if (!q) return true
        return (
          item.title.toLowerCase().includes(q) ||
          (item.description ?? '').toLowerCase().includes(q)
        )
      })
      .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
  }, [items, activeType, debouncedSearch])

  const typeCount = useMemo(() => {
    const counts = new Map<TypeFilter, number>()
    counts.set('all', items.length)
    for (const meta of CONTENT_ITEM_TYPE_META) {
      counts.set(meta.key, items.filter((i) => i.type === meta.key).length)
    }
    return counts
  }, [items])

  const handleOpen = useCallback(
    (item: ContentItem) => {
      if (item.source === 'legacy_post' && item.legacy_id) {
        router.push(`/workspace/${workspaceId}/content/${item.legacy_id}`)
        return
      }
      setDetailsFor(item)
    },
    [workspaceId, router],
  )

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">{t('مكتبة المحتوى')}</h1>
          <p className="mt-1 text-sm text-[var(--color-text-muted)]">
            {t('إدارة وتنظيم كل أعمالك ومحتواك في مكان واحد.')}
          </p>
        </div>
        {canManage && (
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            {t('إنشاء محتوى')}
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]" />
          <Input
            className="pl-10"
            placeholder={t('ابحث في العنوان أو الوصف...')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 scrollbar-thin">
          {FILTERS.map((filter) => {
            const active = activeType === filter.key
            return (
              <button
                key={filter.key}
                type="button"
                onClick={() => selectType(filter.key)}
                className={`flex shrink-0 cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-all ${
                  active
                    ? 'border-transparent bg-[var(--color-primary)] text-white'
                    : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
                }`}
              >
                {filter.key !== 'all' && filterLabelIcon(filter.key, active)}
                {t(filter.label)}
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none ${
                    active ? 'bg-white/20 text-white' : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)]'
                  }`}
                >
                  {typeCount.get(filter.key) ?? 0}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {error ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <p className="mb-4 text-sm text-[var(--color-danger)]">{error}</p>
          <Button variant="secondary" onClick={() => { void refresh() }}>
            {t('إعادة المحاولة')}
          </Button>
        </div>
      ) : loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Library}
          title={t('لا يوجد محتوى بعد')}
          description={t('ابدأ بإضافة أول عمل لك إلى مكتبة المحتوى.')}
          actionLabel={canManage ? t('إنشاء محتوى') : undefined}
          onAction={canManage ? () => setCreateOpen(true) : undefined}
        />
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <LayoutGrid className="mb-4 h-10 w-10 text-[var(--color-text-muted)]" />
          <p className="text-sm text-[var(--color-text-muted)]">
            {t('لا توجد عناصر تطابق البحث أو الفلتر الحالي.')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <ContentItemCard
              key={item.id}
              item={item}
              canManage={canManage}
              onOpen={handleOpen}
              onEdit={setEditFor}
              onDelete={setDeleteFor}
            />
          ))}
        </div>
      )}

      <ContentCreateDrawer
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        workspaceId={workspaceId}
        onCreated={handleCreated}
      />

      <ContentEditDrawer
        item={editFor}
        open={!!editFor}
        onClose={() => setEditFor(null)}
        onUpdated={handleUpdated}
      />

      <ContentDetailsDrawer
        item={detailsFor}
        open={!!detailsFor}
        onClose={() => setDetailsFor(null)}
        onEdit={(item) => {
          setDetailsFor(null)
          setEditFor(item)
        }}
        onDelete={setDeleteFor}
        workspaceId={workspaceId}
      />

      <ConfirmDialog
        open={!!deleteFor}
        onClose={() => setDeleteFor(null)}
        onConfirm={() => {
          if (deleteFor) void handleDelete(deleteFor)
        }}
        loading={deleting}
        title={t('حذف المحتوى؟')}
        message={t('سيتم حذف «{title}» من مكتبة المحتوى.', {title: deleteFor?.title ?? ''})}
        confirmLabel={t('حذف')}
      />
    </div>
  )
}

function filterLabelIcon(key: ContentItemType, active: boolean) {
  const Icon = contentItemTypeMeta(key).icon
  return <Icon className={`h-3.5 w-3.5 ${active ? 'text-white' : 'text-[var(--color-text-muted)]'}`} />
}