'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft, Share2, Download, Sparkles, Clock,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { useToast } from '@/components/ui/Toast'
import { useRealtime } from '@/hooks/useRealtime'
import { ShareDialog, type ShareDialogLink } from '@/components/ShareDialog'
import { getShareLink, createShareLink, toggleShareLink } from '@/lib/actions/shared-links'
import type { SharedLink } from '@/types'
import {
  listSwotCards, createSwotCard, updateSwotCard, softDeleteSwotCard,
  reorderSwotCards, moveSwotCard, exportSwotCards, generateStrategyFromSwot,
} from '@/lib/actions/swot'
import type { SwotCard as SwotCardType, SwotCategory } from '@/types'
import { SwotColumn } from './SwotColumn'
import { SwotInsightsPanel } from './SwotInsightsPanel'
import { SwotGenerateDialog } from './SwotGenerateDialog'
import type { SwotFormValues } from './SwotCardForm'
import { wsStrategyPath } from '@/lib/workspace-paths'
import type { WorkspaceRole } from '@/types/roles'
import { useI18n } from '@/components/I18nProvider'


const CATEGORY_ORDER: SwotCategory[] = ['strengths', 'weaknesses', 'opportunities', 'threats']

function timeAgo(iso: string | null): string {
  if (!iso) return ''
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days}d ago`
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

interface SwotBoardProps {
  workspaceId: string
  workspaceName: string
  initialCards: SwotCardType[]
  initialError: string | null
  role: WorkspaceRole | null
  memberOptions: { id: string; name: string }[]
}

export function SwotBoard({
  workspaceId,
  workspaceName,
  initialCards,
  initialError,
  role,
  memberOptions,
}: SwotBoardProps) {
  const { t } = useI18n()
  const router = useRouter()
  const { toast } = useToast()
  const canEdit = role !== 'employee' && role !== null

  const [cards, setCards] = useState<SwotCardType[]>(initialCards)
  const [error, setError] = useState<string | null>(initialError)
  const [retrying, setRetrying] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [deleteFor, setDeleteFor] = useState<SwotCardType | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [generateOpen, setGenerateOpen] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)

  const toShareLink = (row: SharedLink): ShareDialogLink => ({
    url: `${window.location.origin}/share/swot/${row.slug}`,
    enabled: row.is_active,
  })

  const loadShareLink = useCallback(async (): Promise<ShareDialogLink | null> => {
    const row = await getShareLink(workspaceId)
    return row ? toShareLink(row) : null
  }, [workspaceId])

  const createShareLinkFor = useCallback(async (): Promise<ShareDialogLink> => {
    const row = await createShareLink(workspaceId)
    return toShareLink(row)
  }, [workspaceId])

  const setShareEnabled = useCallback(
    async (enabled: boolean) => {
      const row = await getShareLink(workspaceId)
      if (row) await toggleShareLink(row.id, enabled)
    },
    [workspaceId],
  )

  const dragRef = useRef<{ cardId: string; fromCategory: SwotCategory } | null>(null)
  const cardsRef = useRef<SwotCardType[]>(cards)

  useEffect(() => {
    cardsRef.current = cards
  }, [cards])

  const refresh = useCallback(async () => {
    setRetrying(true)
    try {
      setCards(await listSwotCards(workspaceId))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Failed to load SWOT board'))
    } finally {
      setRetrying(false)
    }
  }, [workspaceId])

  const handleRealtimeInsert = useCallback((payload: Record<string, unknown>) => {
    const card = payload as unknown as SwotCardType
    if (card.deleted_at) return
    setCards((prev) =>
      prev.some((c) => c.id === card.id) ? prev : [...prev, card],
    )
  }, [])

  const handleRealtimeUpdate = useCallback((payload: Record<string, unknown>) => {
    const card = payload as unknown as SwotCardType
    if (card.deleted_at) return
    setCards((prev) =>
      prev.some((c) => c.id === card.id)
        ? prev.map((c) => (c.id === card.id ? card : c))
        : [...prev, card],
    )
  }, [])

  const handleRealtimeDelete = useCallback((payload: Record<string, unknown>) => {
    const old = payload as unknown as SwotCardType
    setCards((prev) => prev.filter((c) => c.id !== old.id))
  }, [])

  useRealtime({
    table: 'swot_cards',
    workspaceId,
    onInsert: handleRealtimeInsert,
    onUpdate: handleRealtimeUpdate,
    onDelete: handleRealtimeDelete,
  })

  const counts = useMemo(() => {
    const map = { strengths: 0, weaknesses: 0, opportunities: 0, threats: 0 } as Record<SwotCategory, number>
    for (const card of cards) map[card.category] += 1
    return map
  }, [cards])

  const completedBoards = CATEGORY_ORDER.filter((cat) => counts[cat] > 0).length
  const completionPct = Math.round((completedBoards / 4) * 100)
  const ready = completedBoards === 4
  const highPriorityCount = cards.filter((c) => c.priority === 'high').length
  const recentlyUpdated = useMemo(
    () =>
      [...cards]
        .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
        .slice(0, 3)
        .map((c) => c.title),
    [cards],
  )
  const lastUpdated = useMemo(
    () => cards.reduce<string | null>((latest, c) => (latest === null || c.updated_at > latest ? c.updated_at : latest), null),
    [cards],
  )

  const handleSave = useCallback(
    async (category: SwotCategory, values: SwotFormValues, cardId?: string) => {
      try {
        if (cardId) {
          const updated = await updateSwotCard(cardId, { ...values, category })
          setCards((prev) => prev.map((c) => (c.id === cardId ? updated : c)))
          toast('success', t('Card updated'))
        } else {
          const created = await createSwotCard(workspaceId, { ...values, category })
          setCards((prev) => [...prev, created])
          toast('success', t('Card added'))
        }
      } catch (err) {
        toast('error', err instanceof Error ? err.message : t('Failed to save card'))
        throw err
      }
    },
    [workspaceId, toast],
  )

  const handleDelete = useCallback(async () => {
    if (!deleteFor) return
    setDeleting(true)
    try {
      await softDeleteSwotCard(deleteFor.id)
      setCards((prev) => prev.filter((c) => c.id !== deleteFor.id))
      setDeleteFor(null)
      toast('success', t('Card removed'))
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('Failed to remove card'))
    } finally {
      setDeleting(false)
    }
  }, [deleteFor, toast])

  const applyDrop = useCallback(
    (cardId: string, targetCategory: SwotCategory, insertIndex: number) => {
      const drag = dragRef.current
      if (!drag) return
      dragRef.current = null
      setDragging(false)
      if (drag.cardId === cardId && drag.fromCategory === targetCategory) return

      const current = cardsRef.current
      const moved = current.find((c) => c.id === drag.cardId)
      if (!moved) return

      const rest = current.filter((c) => c.id !== drag.cardId)
      const targetList = rest.filter((c) => c.category === targetCategory)
      const idx = Math.min(insertIndex, targetList.length)
      const nextTarget = [
        ...targetList.slice(0, idx),
        { ...moved, category: targetCategory },
        ...targetList.slice(idx),
      ]
      const nextRest = rest.filter((c) => c.category !== targetCategory)
      const nextCards = [...nextRest, ...nextTarget]

      const sourceOrder = rest.filter((c) => c.category === drag.fromCategory).map((c) => c.id)
      const targetOrder = nextTarget.map((c) => c.id)
      cardsRef.current = nextCards
      setCards(nextCards)

      const sync = async () => {
        try {
          if (drag.fromCategory === targetCategory) {
            await reorderSwotCards(workspaceId, targetCategory, targetOrder)
          } else {
            await moveSwotCard(moved.id, targetCategory)
            await reorderSwotCards(workspaceId, targetCategory, targetOrder)
            await reorderSwotCards(workspaceId, drag.fromCategory, sourceOrder)
          }
        } catch (err) {
          toast('error', err instanceof Error ? err.message : t('Failed to reorder cards'))
          refresh()
        }
      }
      sync()
    },
    [workspaceId, toast, refresh],
  )

  const handleDropBefore = useCallback(
    (cardId: string, targetCardId: string, category: SwotCategory) => {
      const targetList = cardsRef.current.filter((c) => c.category === category && c.id !== cardId)
      const idx = targetList.findIndex((c) => c.id === targetCardId)
      applyDrop(cardId, category, idx === -1 ? targetList.length : idx)
    },
    [applyDrop],
  )

  const handleDropAtEnd = useCallback(
    (cardId: string, category: SwotCategory) => {
      const targetList = cardsRef.current.filter((c) => c.category === category && c.id !== cardId)
      applyDrop(cardId, category, targetList.length)
    },
    [applyDrop],
  )

  const handleDragStart = useCallback((cardId: string, fromCategory: SwotCategory) => {
    dragRef.current = { cardId, fromCategory }
    setDragging(true)
  }, [])

  const handleDragEnd = useCallback(() => {
    dragRef.current = null
    setDragging(false)
  }, [])

  const handleExport = useCallback(async () => {
    try {
      const csv = await exportSwotCards(workspaceId)
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `swot-analysis-${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      URL.revokeObjectURL(url)
      toast('success', t('SWOT board exported'))
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('Export failed'))
    }
  }, [workspaceId, toast])

  const handleGenerate = useCallback(async () => {
    setGenerating(true)
    try {
      const result = await generateStrategyFromSwot(workspaceId)
      setGenerateOpen(false)
      toast('success', t('Brand strategy generated'))
      router.push(wsStrategyPath(workspaceId, result.strategyId))
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('Generation failed'))
    } finally {
      setGenerating(false)
    }
  }, [workspaceId, router, toast])

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <p className="mb-4 text-sm text-[var(--color-danger)]">{error}</p>
        <Button variant="secondary" onClick={refresh} loading={retrying}>
          {t('Retry')}
        </Button>
      </div>
    )
  }

  return (
    <div className="pb-24">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push('/workspace')}
            className="flex cursor-pointer items-center gap-1 rounded-[var(--radius-md)] px-2 py-1.5 text-sm text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]"
          >
            <ArrowLeft className="h-4 w-4" />
            {t('Workspace')}
          </button>
          <div>
            <h1 className="text-xl font-bold text-[var(--color-text-primary)]">{t('SWOT Analysis')}</h1>
            <p className="mt-0.5 flex items-center gap-1.5 text-sm text-[var(--color-text-muted)]">
              <span className="font-medium text-[var(--color-text-secondary)]">{workspaceName}</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {lastUpdated ? t(`Updated ${timeAgo(lastUpdated)}`) : t('No activity yet')}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" className="h-10" onClick={() => setShareOpen(true)}>
            <Share2 className="h-4 w-4" />
            {t('Share')}
          </Button>

          <Button variant="secondary" className="h-10" onClick={handleExport}>
            <Download className="h-4 w-4" />
            {t('Export')}
          </Button>

          <Button
            variant="primary"
            className="h-10"
            disabled={!ready}
            onClick={() => setGenerateOpen(true)}
          >
            <Sparkles className="h-4 w-4" />
            {t('Generate Strategy')}
          </Button>
        </div>
      </div>

      {role === 'employee' && (
        <div className="mb-4 rounded-[var(--radius-md)] bg-[var(--color-info)]/10 px-4 py-2 text-xs text-[var(--color-info)]">
          {t('You have read-only access to this workspace. Ask a workspace manager to add or edit cards.')}
        </div>
      )}

      <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
        <div className="grid min-w-0 flex-1 grid-cols-1 gap-4 md:grid-cols-2">
          {CATEGORY_ORDER.map((cat) => (
            <SwotColumn
              key={cat}
              category={cat}
              cards={cards.filter((c) => c.category === cat)}
              memberOptions={memberOptions}
              canEdit={canEdit}
              dragging={dragging}
              onSave={handleSave}
              onDelete={setDeleteFor}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
              onDropBefore={handleDropBefore}
              onDropAtEnd={handleDropAtEnd}
            />
          ))}
        </div>

        <SwotInsightsPanel
          counts={counts}
          completionPct={completionPct}
          ready={ready}
          highPriorityCount={highPriorityCount}
          recentlyUpdated={recentlyUpdated}
          onGenerate={() => setGenerateOpen(true)}
        />
      </div>

      <ConfirmDialog
        open={!!deleteFor}
        onClose={() => setDeleteFor(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title={t('Remove card')}
        message={`Remove "${deleteFor?.title || 'This card'}" from the board? This can't be undone.`}
        confirmLabel={t('Remove')}
      />

      <SwotGenerateDialog
        open={generateOpen}
        onClose={() => setGenerateOpen(false)}
        counts={counts}
        generating={generating}
        onConfirm={handleGenerate}
      />

      <ShareDialog
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title={t('Share SWOT analysis')}
        description={t("Generate a public link to share your SWOT board with clients or stakeholders. Anyone with the link can view your analysis — they never get workspace access.")}
        resourceLabel={t('SWOT analysis')}
        getLink={loadShareLink}
        createLink={createShareLinkFor}
        setEnabled={setShareEnabled}
      />
    </div>
  )
}