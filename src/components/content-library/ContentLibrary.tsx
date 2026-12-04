'use client'

import { useState, useCallback, useEffect, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { PenSquare } from 'lucide-react'
import { LibraryToolbar } from './LibraryToolbar'
import { PostCard } from './PostCard'
import { PaginationBar } from './PaginationBar'
import { useRealtime } from '@/hooks/useRealtime'
import { useToast } from '@/components/ui/Toast'
import { EmptyState } from '@/components/ui/EmptyState'
import { SkeletonCard } from '@/components/ui/Skeleton'
import { getContents, createContent, softDeleteContent, restoreContent } from '@/lib/actions/content'
import { must } from '@/lib/action-result'
import { getContentShare, createContentShare, revokeContentShare } from '@/lib/actions/content-shares'
import { ClientApprovalPanel } from '@/components/content-library/ClientApprovalPanel'
import { ShareDialog, type ShareDialogLink } from '@/components/ShareDialog'
import { wsContentPath } from '@/lib/workspace-paths'
import type { Content } from '@/types'
import type { WorkspaceRole } from '@/types/roles'
import { useWorkspaceCaps } from '@/components/workspace/WorkspaceCaps'
import { useI18n } from '@/components/I18nProvider'


const PAGE_SIZE = 12

interface ContentLibraryProps {
  workspaceId: string | null
  role?: WorkspaceRole | null
  initialContents?: Content[]
}

export function ContentLibrary({ workspaceId, initialContents }: ContentLibraryProps) {
  const { t } = useI18n()
  const { can } = useWorkspaceCaps()
  const router = useRouter()
  const { toast } = useToast()
  const [contents, setContents] = useState<Content[]>(initialContents ?? [])
  const [loading, setLoading] = useState(!!workspaceId && !initialContents)
  const [error, setError] = useState<string | null>(null)

  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [shareFor, setShareFor] = useState<Content | null>(null)

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300)
    return () => clearTimeout(timer)
  }, [search])

  const fetchAll = useCallback(async (wsId: string) => {
    return getContents(wsId).then((r) => must(r))
  }, [])

  useEffect(() => {
    if (!workspaceId) return
    // Server already sent the list with the page.
    if (initialContents) {
      fetchAll(workspaceId).then(setContents).catch(() => {})
      return
    }
    const wsId = workspaceId
    let cancelled = false
    fetchAll(wsId)
      .then((data) => {
        if (!cancelled) {
          setContents(data)
          setError(null)
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : t('Failed to load content'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [workspaceId, fetchAll, t, initialContents])

  const handleRealtimeInsert = useCallback((payload: Record<string, unknown>) => {
    const item = payload as unknown as Content
    setContents((prev) => (prev.some((c) => c.id === item.id) ? prev : [item, ...prev]))
  }, [])

  const handleRealtimeUpdate = useCallback((payload: Record<string, unknown>) => {
    const item = payload as unknown as Content
    setContents((prev) => prev.map((c) => (c.id === item.id ? item : c)))
  }, [])

  const handleRealtimeDelete = useCallback((payload: Record<string, unknown>) => {
    const item = payload as unknown as Content
    setContents((prev) => prev.filter((c) => c.id !== item?.id))
  }, [])

  useRealtime({
    table: 'content',
    workspaceId: workspaceId || '',
    onInsert: handleRealtimeInsert,
    onUpdate: handleRealtimeUpdate,
    onDelete: handleRealtimeDelete,
  })

  const handleCreate = useCallback(async () => {
    if (!workspaceId) return
    try {
      const newContent = must(await createContent(workspaceId))
      router.push(wsContentPath(workspaceId, newContent.id))
    } catch {
      toast('error', t('Failed to create content'))
    }
  }, [workspaceId, router, toast, t])

  const handleDelete = useCallback(
    async (id: string) => {
      try {
        await softDeleteContent(id)
        setContents((prev) => prev.filter((c) => c.id !== id))
        toast('success', t('Post deleted'), {
          label: t('Undo'),
          onClick: () => {
            restoreContent(id).then((r) => {
              const restored = r.data
              if (!restored) return
              setContents((prev) => (prev.some((c) => c.id === restored.id) ? prev : [restored, ...prev]))
            }).catch(() => {})
          },
        })
      } catch {
        toast('error', t('Failed to delete post'))
      }
    },
    [toast, t],
  )

  const loadContentShareLink = useCallback(async (contentId: string): Promise<ShareDialogLink | null> => {
    const share = must(await getContentShare(contentId))
    return share ? { url: `${window.location.origin}/share/content/${share.public_id}`, enabled: true } : null
  }, [])

  const createContentShareLink = useCallback(async (contentId: string): Promise<ShareDialogLink> => {
    const share = must(await createContentShare(contentId))
    return { url: `${window.location.origin}/share/content/${share.public_id}`, enabled: true }
  }, [])

  const revokeContentShareLink = useCallback(async (contentId: string) => {
    const share = must(await getContentShare(contentId))
    if (share) await revokeContentShare(share.id)
  }, [])

  const filtered = useMemo(() => {
    const q = debouncedSearch.toLowerCase()
    return contents
      .filter((c) => {
        if (q && !c.caption.toLowerCase().includes(q)) return false
        if (statusFilter !== 'all' && c.status !== statusFilter) return false
        return true
      })
      .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
  }, [contents, debouncedSearch, statusFilter])

  // Permissions, not the role name: a member with "approve content" ticked can
  // approve even when their role is employee.
  const isApprover = can('content_approve')
  const canEdit = can('content_edit')
  const reviewCount = useMemo(
    () => (isApprover ? contents.filter((c) => c.status === 'in_review').length : 0),
    [contents, isApprover],
  )

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  if (!workspaceId) {
    return (
      <div className="flex items-center justify-center py-16">
        <p className="text-sm text-[var(--color-text-muted)]">{t('Create a workspace to get started.')}</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <p className="text-sm text-[var(--color-danger)] mb-4">{error}</p>
        <button
          onClick={() => {
            setLoading(true)
            setError(null)
            fetchAll(workspaceId)
              .then(setContents)
              .catch((err) => setError(err instanceof Error ? err.message : t('Failed to load content')))
              .finally(() => setLoading(false))
          }}
          className="rounded-[var(--radius-md)] bg-[var(--color-primary)] px-5 py-2.5 text-sm font-medium text-white cursor-pointer hover:bg-[var(--color-primary-hover)] transition-colors"
        >
          {t('Retry')}
        </button>
      </div>
    )
  }

  return (
    <div className="flex h-[calc(100vh-7rem)] flex-col -mx-4 sm:-mx-6 lg:-mx-8">
      <div className="shrink-0 px-4 sm:px-6 lg:px-8 pt-6 pb-4 border-b border-[var(--color-border)]">
        <LibraryToolbar
          search={search}
          onSearchChange={(v) => {
            setSearch(v)
            setPage(1)
          }}
          status={statusFilter}
          onStatusChange={(v) => {
            setStatusFilter(v)
            setPage(1)
          }}
          onNew={handleCreate}
          canCreate={canEdit}
          totalCount={filtered.length}
          reviewCount={reviewCount}
        />
      </div>

      <div className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6 scrollbar-thin">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {Array.from({ length: 8 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : contents.length === 0 ? (
          <EmptyState
            icon={PenSquare}
            title={t('No content yet')}
            description={canEdit ? t('Your posts and drafts will appear here.') : t('No content has been created yet.')}
            actionLabel={canEdit ? t('Create your first post') : undefined}
            onAction={canEdit ? handleCreate : undefined}
          />
        ) : filtered.length === 0 ? (
          <p className="text-sm text-[var(--color-text-muted)] text-center py-16">
            {t('No content matches your filters')}
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {pageItems.map((item) => (
              <PostCard
                key={item.id}
                content={item}
                canManage={canEdit}
                onOpen={() => router.push(wsContentPath(workspaceId, item.id))}
                onDelete={() => handleDelete(item.id)}
                onShare={() => setShareFor(item)}
              />
            ))}
          </div>
        )}
      </div>

      {!loading && contents.length > 0 && filtered.length > 0 && (
        <div className="shrink-0 px-4 sm:px-6 lg:px-8 py-4 border-t border-[var(--color-border)]">
          <PaginationBar
            page={safePage}
            totalPages={totalPages}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onChange={setPage}
          />
        </div>
      )}

      {shareFor && (
        <ShareDialog
          open={true}
          onClose={() => setShareFor(null)}
          title={t('Share post')}
          description={t("Generate a public link to share this post with clients or stakeholders. Anyone with the link can view it — they never get workspace access.")}
          resourceLabel={t('post')}
          getLink={() => loadContentShareLink(shareFor.id)}
          createLink={() => createContentShareLink(shareFor.id)}
          revokeLink={() => revokeContentShareLink(shareFor.id)}
          extra={<ClientApprovalPanel contentId={shareFor.id} canManage={isApprover} />}
        />
      )}
    </div>
  )
}
