'use client'

import { useState, useCallback, useEffect } from 'react'
import { ContentList } from './ContentList'
import { ContentEditor } from './ContentEditor'
import { useRealtime } from '@/hooks/useRealtime'
import { useToast } from '@/components/ui/Toast'
import { getContents, createContent, restoreContent } from '@/lib/actions/content'
import { getStrategy } from '@/lib/actions/strategy'
import { getCampaigns } from '@/lib/actions/campaign'
import type { Content, Campaign } from '@/types'

interface ContentPageProps {
  workspaceId: string | null
  role?: 'owner' | 'editor' | 'viewer' | null
  canPublish?: boolean
}

export function ContentPage({ workspaceId, role, canPublish = false }: ContentPageProps) {
  const [contents, setContents] = useState<Content[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [loading, setLoading] = useState(!!workspaceId)
  const [error, setError] = useState<string | null>(null)
  const [showStrategyBanner, setShowStrategyBanner] = useState(false)
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const { toast } = useToast()

  useEffect(() => {
    if (!workspaceId) return
    const wsId = workspaceId
    let cancelled = false
    async function fetch() {
      try {
        const data = await getContents(wsId)
        if (!cancelled) {
          setContents(data)
          setError(null)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load content')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetch()
    return () => { cancelled = true }
  }, [workspaceId])

  useEffect(() => {
    if (!workspaceId) return
    const dismissed = localStorage.getItem('strategy-banner-dismissed')
    if (dismissed === workspaceId) return
    getStrategy(workspaceId).then((strategy) => {
      if (!strategy || !strategy.is_complete) {
        setShowStrategyBanner(true)
      }
    }).catch(() => {})
    getCampaigns(workspaceId).then(setCampaigns).catch(() => {})
  }, [workspaceId])

  const dismissBanner = useCallback(() => {
    setShowStrategyBanner(false)
    if (workspaceId) {
      localStorage.setItem('strategy-banner-dismissed', workspaceId)
    }
  }, [workspaceId])

  const handleCreate = useCallback(async () => {
    if (!workspaceId) return
    try {
      const newContent = await createContent(workspaceId)
      setContents((prev) => [newContent, ...prev])
      setSelectedId(newContent.id)
    } catch {
      toast('error', 'Failed to create content')
    }
  }, [workspaceId, toast])

  const handleUpdate = useCallback((id: string, updates: Partial<Content>) => {
    setContents((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...updates, updated_at: new Date().toISOString() } : c)),
    )
  }, [])

  const handleDelete = useCallback((id: string) => {
    setContents((prev) => prev.filter((c) => c.id !== id))
    setSelectedId((prev) => (prev === id ? null : prev))
  }, [])

  const handleRestore = useCallback(async (id: string) => {
    try {
      const restored = await restoreContent(id)
      setContents((prev) => [restored, ...prev])
      setSelectedId(id)
    } catch {
      toast('error', 'Failed to restore content')
    }
  }, [])

  const handleRealtimeInsert = useCallback((payload: Record<string, unknown>) => {
    const item = payload as unknown as Content
    setContents((prev) => {
      if (prev.some((c) => c.id === item.id)) return prev
      return [item, ...prev]
    })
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

  if (!workspaceId) {
    return (
      <div className="flex items-center justify-center py-16">
        <p className="text-sm text-[var(--color-text-muted)]">
          Create a workspace to get started.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-[calc(100vh-7rem)] -mx-4 sm:-mx-6 lg:-mx-8">
      {showStrategyBanner && (
        <div className="flex items-center justify-between gap-4 bg-[var(--color-primary)]/5 border-b border-[var(--color-primary)]/10 px-4 sm:px-6 lg:px-8 py-2.5">
          <p className="text-sm text-[var(--color-text-secondary)]">
            Complete your strategy to get better AI suggestions.
            <a
              href="/strategy"
              className="ml-1.5 font-medium text-[var(--color-primary)] hover:underline"
            >
              Set up strategy →
            </a>
          </p>
          <button
            onClick={dismissBanner}
            className="shrink-0 text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text-secondary)] cursor-pointer transition-colors"
          >
            Dismiss
          </button>
        </div>
      )}
      <div className="flex flex-1 overflow-hidden">
        <div className={`w-full lg:w-80 lg:border-r lg:border-[var(--color-border)] lg:px-4 lg:py-0 overflow-y-auto ${selectedId ? 'hidden lg:block' : 'block'}`}>
          <ContentList
            contents={contents}
            campaigns={campaigns}
            selectedId={selectedId}
            loading={loading}
            error={error}
            role={role}
            onSelect={setSelectedId}
            onNew={handleCreate}
            onRetry={() => {
              setLoading(true)
              setError(null)
              getContents(workspaceId).then(setContents).catch((err) => setError(err.message)).finally(() => setLoading(false))
            }}
          />
        </div>

        <div className={`flex-1 lg:px-8 lg:py-0 overflow-y-auto ${selectedId ? 'block' : 'hidden lg:block'}`}>
          {selectedId ? (
            <ContentEditor
              key={selectedId}
              content={contents.find((c) => c.id === selectedId)!}
              workspaceId={workspaceId}
              readOnly={role === 'viewer'}
              canPublish={canPublish}
              onBack={() => setSelectedId(null)}
              onDelete={handleDelete}
              onUpdate={handleUpdate}
              onRestore={handleRestore}
            />
          ) : (
            <div className="flex items-center justify-center h-full py-16">
              <p className="text-sm text-[var(--color-text-muted)]">
                Select a post to edit, or create a new one.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
