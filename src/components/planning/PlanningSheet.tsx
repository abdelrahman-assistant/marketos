'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft, Search, Share, Plus, Trash2, Loader2,
  CheckCircle2, AlertCircle, CalendarPlus, Copy, Save, FileText, PenLine,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { SharePlanningModal } from '@/components/planning/SharePlanningModal'
import { useToast } from '@/components/ui/Toast'
import {
  updatePlanningItem, createPlanningItem, deletePlanningItem, duplicatePlanningItem,
} from '@/lib/actions/planning'
import { must } from '@/lib/action-result'
import { createContent } from '@/lib/actions/content'
import { PlatformIcon } from '@/components/PlatformIcon'
import { useStoredState } from '@/lib/hooks/useStoredState'
import { wsContentPath, wsPath } from '@/lib/workspace-paths'
import type { PlanningDocument, PlanningItem, PlanningStatus, ContentType, Platform } from '@/types'
import type { Content } from '@/types'
import { useI18n } from '@/components/I18nProvider'
import { fmtDate } from '@/lib/format-localized'


const COLWIDTHS_STORAGE_KEY = 'marktos:planning:colwidths:v2'

const COL_MIN = 60
const COL_MAX = 1000

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

const PLATFORMS: Platform[] = ['instagram', 'facebook', 'linkedin', 'tiktok', 'x', 'threads', 'youtube', 'email', 'blog']
const CONTENT_TYPES: ContentType[] = ['post', 'reel', 'story', 'video', 'carousel', 'article', 'email', 'other']
const STATUSES: PlanningStatus[] = ['planning', 'draft', 'writing', 'review', 'approved', 'scheduled', 'published']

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

type ColumnKey = 'week' | 'planned_date' | 'platform' | 'content_type' | 'topic' | 'goal' | 'content_pillar' | 'campaign' | 'cta' | 'status' | 'notes'

interface ColumnDef {
  key: ColumnKey
  label: string
  width: number
  multiline?: boolean
}

const COLUMN_ORDER: ColumnKey[] = [
  'week', 'planned_date', 'platform', 'content_type',
  'topic', 'goal', 'content_pillar', 'campaign', 'cta', 'status', 'notes',
]

const COLUMN_DEFS: Record<ColumnKey, Omit<ColumnDef, 'key'>> = {
  week: { label: 'Week', width: 84 },
  planned_date: { label: 'Date', width: 128 },
  platform: { label: 'Platform', width: 150 },
  content_type: { label: 'Content Type', width: 152 },
  topic: { label: 'Topic', width: 500, multiline: true },
  goal: { label: 'Goal', width: 400, multiline: true },
  content_pillar: { label: 'Content Pillar', width: 250 },
  campaign: { label: 'Campaign', width: 260, multiline: true },
  cta: { label: 'CTA', width: 280, multiline: true },
  status: { label: 'Status', width: 144 },
  notes: { label: 'Notes', width: 560, multiline: true },
}

const COLUMNS: ColumnDef[] = COLUMN_ORDER.map((key) => ({ key, ...COLUMN_DEFS[key] }))

const ROW_NUM_WIDTH = 48
const ACTIONS_WIDTH = 148

function getWeekNumber(date: Date): string {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  const dayNum = d.getDay() || 7
  d.setDate(d.getDate() + (4 - dayNum))
  const yearStart = new Date(d.getFullYear(), 0, 1)
  return String(Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7))
}

function formatDate(dateString: string | null): string {
  if (!dateString) return ''
  return fmtDate(new Date(dateString), { month: 'short', day: 'numeric' })
}

function rawValue(item: PlanningItem, key: ColumnKey): string {
  const value = (item as unknown as Record<string, unknown>)[key]
  if (value === null || value === undefined) return ''
  if (key === 'planned_date') return (value as string).slice(0, 10)
  return String(value)
}

function displayValue(item: PlanningItem, key: ColumnKey, t: (s: string) => string): string {
  const value = (item as unknown as Record<string, unknown>)[key]
  if (value === null || value === undefined) return ''
  switch (key) {
    case 'planned_date':
      return formatDate(value as string)
    case 'week':
      return `${t('Week')} ${value}`
    case 'platform':
      return t(platformLabels[value as Platform] || String(value))
    case 'content_type':
      return t(contentTypeLabels[value as ContentType] || String(value))
    case 'status':
      return t(statusLabels[value as PlanningStatus] || String(value))
    default:
      return String(value)
  }
}

// Approximate text width measurement for column auto-fit
let measureCtx: CanvasRenderingContext2D | null = null
function measureTextWidth(text: string): number {
  if (typeof window === 'undefined') return text.length * 7.5
  if (!measureCtx) {
    const canvas = window.document.createElement('canvas')
    measureCtx = canvas.getContext('2d')
  }
  if (!measureCtx) return text.length * 7.5
  measureCtx.font = '500 13.5px system-ui, -apple-system, "Segoe UI", sans-serif'
  return measureCtx.measureText(text).width
}

interface HistoryOp {
  rowId: string
  key: ColumnKey
  prev: string
  next: string
}

interface PlanningSheetProps {
  workspaceId: string
  document: PlanningDocument
  initialItems: PlanningItem[]
  strategyTitle: string | null
}

function AutoGrowTextarea({
  value, onChange, onKeyDown, onBlur, placeholder, className,
}: {
  value: string
  onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void
  onKeyDown: (e: React.KeyboardEvent) => void
  onBlur: () => void
  placeholder?: string
  className?: string
}) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = '0px'
    el.style.height = `${el.scrollHeight}px`
  }, [value])
  return (
    <textarea
      ref={ref}
      autoFocus
      value={value}
      onChange={onChange}
      onKeyDown={onKeyDown}
      onBlur={onBlur}
      placeholder={placeholder}
      rows={1}
      className={className}
    />
  )
}

export function PlanningSheet({ workspaceId, document, initialItems, strategyTitle }: PlanningSheetProps) {
  const { t } = useI18n()
  const router = useRouter()
  const { toast } = useToast()

  const [items, setItems] = useState<PlanningItem[]>(initialItems)
  const [search, setSearch] = useState('')
  const [platformFilter, setPlatformFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [selected, setSelected] = useState<{ rowId: string; colIdx: number } | null>(null)
  const [editing, setEditing] = useState<{ rowId: string; colIdx: number } | null>(null)
  const [editValue, setEditValue] = useState('')
  const [deleteFor, setDeleteFor] = useState<PlanningItem | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [creatingContent, setCreatingContent] = useState(false)
  const [addingToCalendar, setAddingToCalendar] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'error'>('saved')

  const [colWidths, setColWidths] = useStoredState<Record<ColumnKey, number>>(
    COLWIDTHS_STORAGE_KEY,
    Object.fromEntries(COLUMNS.map((c) => [c.key, c.width])) as Record<ColumnKey, number>,
    (value) => {
      const next = Object.fromEntries(COLUMNS.map((c) => [c.key, c.width])) as Record<ColumnKey, number>
      for (const key of Object.keys(next) as ColumnKey[]) {
        if (typeof value[key] === 'number') {
          next[key] = Math.min(COL_MAX, Math.max(COL_MIN, value[key]))
        }
      }
      return next
    },
  )

  const gridRef = useRef<HTMLDivElement>(null)
  const pendingRef = useRef<Map<string, Partial<PlanningItem>>>(new Map())
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const historyRef = useRef<{ past: HistoryOp[]; future: HistoryOp[] }>({ past: [], future: [] })

  const flushNow = useCallback(async () => {
    const entries = [...pendingRef.current.entries()]
    pendingRef.current.clear()
    timerRef.current = null
    if (entries.length === 0) return
    try {
      await Promise.all(entries.map(([rowId, patch]) => updatePlanningItem(rowId, patch)))
      setSaveState('saved')
    } catch {
      setSaveState('error')
    }
  }, [])

  // Flush pending saves on unmount
  useEffect(() => {
    const pending = pendingRef.current
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
      if (pending.size > 0) {
        const entries = [...pending.entries()]
        entries.forEach(([rowId, patch]) => updatePlanningItem(rowId, patch).catch(() => {}))
      }
    }
  }, [])

  const scheduleFlush = useCallback(() => {
    setSaveState('saving')
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(flushNow, 1200)
  }, [flushNow])

  // Apply a cell change: optimistic local update + history + queued server save
  const applyChange = useCallback(
    (rowId: string, key: ColumnKey, next: string) => {
      const current = items.find((i) => i.id === rowId)
      if (!current) return
      const prev = rawValue(current, key)
      if (prev === next) return

      const patch: Partial<PlanningItem> = { [key]: next as never }
      if (key === 'campaign' || key === 'cta' || key === 'notes') {
        patch[key] = (next === '' ? null : next) as never
      }
      if (key === 'planned_date') {
        patch.planned_date = next ? new Date(next).toISOString() : null
        patch.week = next ? getWeekNumber(new Date(next)) : ''
      }

      setItems((prevItems) =>
        prevItems.map((i) => {
          if (i.id !== rowId) return i
          const merged: PlanningItem = { ...i }
          if (key === 'campaign' || key === 'cta' || key === 'notes') {
            merged[key] = next === '' ? null : next
          } else if (key === 'planned_date') {
            merged.planned_date = next ? new Date(next).toISOString() : null
            merged.week = next ? getWeekNumber(new Date(next)) : merged.week
          } else {
            merged[key] = next as never
          }
          merged.updated_at = new Date().toISOString()
          return merged
        }),
      )

      historyRef.current.past.push({ rowId, key, prev, next })
      historyRef.current.future = []

      const pending = pendingRef.current.get(rowId) ?? {}
      ;(pending as Record<string, unknown>)[key] = patch[key]
      pendingRef.current.set(rowId, pending)
      scheduleFlush()
    },
    [items, scheduleFlush],
  )

  const undo = useCallback(() => {
    const op = historyRef.current.past.pop()
    if (!op) return
    historyRef.current.future.push(op)
    setItems((prevItems) =>
      prevItems.map((i) => {
        if (i.id !== op.rowId) return i
        const merged: PlanningItem = { ...i }
        if (op.key === 'campaign' || op.key === 'cta' || op.key === 'notes') {
          merged[op.key] = op.prev === '' ? null : op.prev
        } else if (op.key === 'planned_date') {
          merged.planned_date = op.prev ? new Date(op.prev).toISOString() : null
          merged.week = op.prev ? getWeekNumber(new Date(op.prev)) : merged.week
        } else {
          merged[op.key] = op.prev as never
        }
        return merged
      }),
    )
    const pending = pendingRef.current.get(op.rowId) ?? {}
    pending[op.key] = (op.prev === '' ? null : op.prev) as never
    pendingRef.current.set(op.rowId, pending)
    scheduleFlush()
  }, [scheduleFlush])

  const redo = useCallback(() => {
    const op = historyRef.current.future.pop()
    if (!op) return
    historyRef.current.past.push(op)
    setItems((prevItems) =>
      prevItems.map((i) => {
        if (i.id !== op.rowId) return i
        const merged: PlanningItem = { ...i }
        if (op.key === 'campaign' || op.key === 'cta' || op.key === 'notes') {
          merged[op.key] = op.next === '' ? null : op.next
        } else if (op.key === 'planned_date') {
          merged.planned_date = op.next ? new Date(op.next).toISOString() : null
          merged.week = op.next ? getWeekNumber(new Date(op.next)) : merged.week
        } else {
          merged[op.key] = op.next as never
        }
        return merged
      }),
    )
    const pending = pendingRef.current.get(op.rowId) ?? {}
    pending[op.key] = (op.next === '' ? null : op.next) as never
    pendingRef.current.set(op.rowId, pending)
    scheduleFlush()
  }, [scheduleFlush])

  const rows = useMemo(() => {
    let list = items
    if (search.trim()) {
      const q = search.trim().toLowerCase()
      list = list.filter((i) =>
        i.topic.toLowerCase().includes(q) ||
        i.goal.toLowerCase().includes(q) ||
        i.content_pillar.toLowerCase().includes(q) ||
        i.notes?.toLowerCase().includes(q) ||
        i.campaign?.toLowerCase().includes(q) ||
        i.cta?.toLowerCase().includes(q),
      )
    }
    if (platformFilter !== 'all') list = list.filter((i) => i.platform === platformFilter)
    if (statusFilter !== 'all') list = list.filter((i) => i.status === statusFilter)
    return list
  }, [items, search, platformFilter, statusFilter])

  // Header statistics — computed from real rows, no fake analytics
  const stats = useMemo(() => {
    const total = items.length
    const byStatus = (statuses: PlanningStatus[]) =>
      items.filter((i) => statuses.includes(i.status)).length
    const progressed = items.filter((i) => i.status !== 'planning').length
    const platformsUsed = new Set(items.map((i) => i.platform)).size
    const goalsCovered = new Set(items.map((i) => i.goal.trim()).filter(Boolean)).size
    return {
      total,
      ready: byStatus(['approved', 'scheduled']),
      drafts: byStatus(['draft', 'writing', 'review']),
      scheduled: byStatus(['scheduled']),
      completion: total === 0 ? 0 : Math.round((progressed / total) * 100),
      platformsUsed,
      goalsCovered,
    }
  }, [items])

  // Editing lifecycle
  const startEditing = useCallback((rowId: string, colIdx: number) => {
    const item = items.find((i) => i.id === rowId)
    if (!item) return
    setEditing({ rowId, colIdx })
    setEditValue(rawValue(item, COLUMNS[colIdx].key))
  }, [items])

  const commitEditing = useCallback(
    (move: { dRow?: number; dCol?: number } = {}) => {
      if (!editing) return
      const col = COLUMNS[editing.colIdx]
      applyChange(editing.rowId, col.key, editValue)
      setEditing(null)
      const rowIdx = rows.findIndex((r) => r.id === editing.rowId)
      const targetRow = rows[rowIdx + (move.dRow ?? 0)]
      const targetCol = editing.colIdx + (move.dCol ?? 0)
      if (targetRow && targetCol >= 0 && targetCol < COLUMNS.length) {
        setSelected({ rowId: targetRow.id, colIdx: targetCol })
      } else {
        setSelected(null)
      }
    },
    [editing, editValue, applyChange, rows],
  )

  const cancelEditing = useCallback(() => {
    setEditing(null)
  }, [])

  // Selection navigation
  const moveSelection = useCallback((dRow: number, dCol: number) => {
    setSelected((prev) => {
      if (!prev) return prev
      const rowIdx = rows.findIndex((r) => r.id === prev.rowId)
      const nextRow = rows[rowIdx + dRow]
      const nextCol = prev.colIdx + dCol
      if (nextRow && nextCol >= 0 && nextCol < COLUMNS.length) {
        return { rowId: nextRow.id, colIdx: nextCol }
      }
      if (nextRow && dCol === 0 && nextCol >= 0 && nextCol < COLUMNS.length) {
        return { rowId: nextRow.id, colIdx: nextCol }
      }
      return prev
    })
  }, [rows])

  // Copy/paste
  const handleCopy = useCallback(
    (e: ClipboardEvent) => {
      if (editing || !selected) return
      const item = items.find((i) => i.id === selected.rowId)
      const col = COLUMNS[selected.colIdx]
      if (!item || !col || !e.clipboardData) return
      e.preventDefault()
      e.clipboardData.setData('text/plain', rawValue(item, col.key))
    },
    [editing, selected, items],
  )

  const handlePaste = useCallback(
    (e: ClipboardEvent) => {
      if (editing || !selected || !e.clipboardData) return
      const text = e.clipboardData.getData('text')
      if (!text) return
      e.preventDefault()
      const lines = text.split(/\r?\n/)
      const startRowIdx = rows.findIndex((r) => r.id === selected.rowId)
      lines.forEach((line, di) => {
        const row = rows[startRowIdx + di]
        if (!row) return
        const cells = line.split('\t')
        cells.forEach((value, dj) => {
          const col = COLUMNS[selected.colIdx + dj]
          if (!col) return
          applyChange(row.id, col.key, value)
        })
      })
    },
    [editing, selected, rows, applyChange],
  )

  useEffect(() => {
    window.document.addEventListener('copy', handleCopy)
    window.document.addEventListener('paste', handlePaste)
    return () => {
      window.document.removeEventListener('copy', handleCopy)
      window.document.removeEventListener('paste', handlePaste)
    }
  }, [handleCopy, handlePaste])

  // Grid keyboard navigation (when not editing)
  const handleGridKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (editing) return
      const mod = e.ctrlKey || e.metaKey

      if (e.key === 'Escape') {
        setSelected(null)
        return
      }
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        if (e.shiftKey) redo()
        else undo()
        return
      }
      if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault()
        redo()
        return
      }
      if (mod) return // ctrl+c/v handled by clipboard events

      if (!selected) return
      const rowIdx = rows.findIndex((r) => r.id === selected.rowId)

      switch (e.key) {
        case 'ArrowUp':
          e.preventDefault()
          moveSelection(-1, 0)
          break
        case 'ArrowDown':
          e.preventDefault()
          moveSelection(1, 0)
          break
        case 'ArrowLeft':
          e.preventDefault()
          moveSelection(0, -1)
          break
        case 'ArrowRight':
          e.preventDefault()
          moveSelection(0, 1)
          break
        case 'Enter':
          e.preventDefault()
          moveSelection(1, 0)
          break
        case 'Tab':
          e.preventDefault()
          moveSelection(0, 1)
          break
        case 'Delete':
        case 'Backspace': {
          e.preventDefault()
          const item = items.find((i) => i.id === selected.rowId)
          if (!item) return
          const key = COLUMNS[selected.colIdx].key
          applyChange(selected.rowId, key, '')
          break
        }
        case 'F2': {
          e.preventDefault()
          if (rowIdx >= 0) startEditing(selected.rowId, selected.colIdx)
          break
        }
        default:
          // Start typing replaces cell
          if (e.key.length === 1 && !mod) {
            const item = items.find((i) => i.id === selected.rowId)
            if (!item) return
            startEditing(selected.rowId, selected.colIdx)
            setEditValue('')
          }
      }
    },
    [editing, selected, rows, items, moveSelection, startEditing, undo, redo, applyChange],
  )

  // Editing keyboard handling (inputs/textareas)
  const handleEditKeyDown = useCallback(
    (e: React.KeyboardEvent<Element>) => {
      if (!editing) return
      const col = COLUMNS[editing.colIdx]
      if (e.key === 'Escape') {
        e.preventDefault()
        cancelEditing()
        return
      }
      if (col.multiline) {
        if (e.key === 'Tab') {
          e.preventDefault()
          commitEditing({ dCol: 1 })
        } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
          e.preventDefault()
          commitEditing({ dRow: 1 })
        }
      } else {
        if (e.key === 'Enter') {
          e.preventDefault()
          commitEditing({ dRow: 1 })
        } else if (e.key === 'Tab') {
          e.preventDefault()
          commitEditing({ dCol: 1 })
        }
      }
    },
    [editing, commitEditing, cancelEditing],
  )

  const addRow = useCallback(async () => {
    try {
      const item = must(await createPlanningItem(document.id, {}))
      setItems((prev) => [...prev, item])
      setSelected({ rowId: item.id, colIdx: COLUMNS.findIndex((c) => c.key === 'topic') })
      startEditing(item.id, COLUMNS.findIndex((c) => c.key === 'topic'))
      toast('success', t('New row added'))
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('Failed to add row'))
    }
  }, [document.id, startEditing, toast, t])

  const handleDeleteRow = useCallback(async () => {
    if (!deleteFor) return
    setDeleting(true)
    try {
      await deletePlanningItem(deleteFor.id)
      setItems((prev) => prev.filter((i) => i.id !== deleteFor.id))
      setDeleteFor(null)
      toast('success', t('Row removed'))
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('Failed to remove row'))
    } finally {
      setDeleting(false)
    }
  }, [deleteFor, toast, t])

  const createContentFromRow = useCallback(
    async (item: PlanningItem) => {
      setCreatingContent(true)
      try {
        if (item.content_id) {
          router.push(wsContentPath(workspaceId, item.content_id))
          return
        }
        // Save any pending edits first so the post gets the latest row data
        await flushNow()
        const contentPlatforms: Content['platform'][] = ['instagram', 'facebook', 'linkedin', 'tiktok', 'x', 'threads']
        const platform = contentPlatforms.includes(item.platform as Content['platform'])
          ? (item.platform as Content['platform'])
          : 'instagram'

        const content = must(await createContent(workspaceId, {
          platform,
          title: item.topic || '',
          caption: [item.notes, item.cta ? `CTA: ${item.cta}` : '', item.goal ? `Goal: ${item.goal}` : '']
            .filter(Boolean)
            .join('\n\n'),
          campaign_id: null,
          status: 'draft',
        }))
        await updatePlanningItem(item.id, { content_id: content.id, status: 'draft' })
        setItems((prev) =>
          prev.map((i) => (i.id === item.id ? { ...i, content_id: content.id, status: 'draft' } : i)),
        )
        router.push(wsContentPath(workspaceId, content.id))
        toast('success', t('Post Studio opened — pre-filled from this row'))
      } catch (err) {
        toast('error', err instanceof Error ? err.message : t('Failed to create content'))
      } finally {
        setCreatingContent(false)
      }
    },
    [workspaceId, router, toast, flushNow, t],
  )

  const handleAddToCalendar = useCallback(
    async (item: PlanningItem) => {
      setAddingToCalendar(true)
      try {
        const date = item.planned_date ?? new Date().toISOString()
        if (!item.planned_date) {
          const patch: Partial<PlanningItem> = { planned_date: date, week: getWeekNumber(new Date()) }
          await updatePlanningItem(item.id, patch)
          setItems((prev) =>
            prev.map((i) => (i.id === item.id ? { ...i, ...patch, updated_at: new Date().toISOString() } : i)),
          )
          toast('success', t('Added to calendar as Planned'))
        } else {
          toast('success', t('Already on the calendar — open /calendar to see it'), {
            label: t('Open'),
            onClick: () => router.push(wsPath(workspaceId, 'calendar')),
          })
        }
      } catch (err) {
        toast('error', err instanceof Error ? err.message : t('Failed to add to calendar'))
      } finally {
        setAddingToCalendar(false)
      }
    },
    [router, toast, workspaceId, t],
  )

  const handleDuplicateRow = useCallback(
    async (item: PlanningItem) => {
      try {
        const copy = must(await duplicatePlanningItem(item.id))
        setItems((prev) => [...prev, copy])
      toast('success', t('Row duplicated'))
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('Failed to duplicate row'))
      }
    },
    [toast, t],
  )

  const clearFilters = useCallback(() => {
    setSearch('')
    setPlatformFilter('all')
    setStatusFilter('all')
  }, [])

  const startColResize = useCallback(
    (e: React.MouseEvent, key: ColumnKey) => {
      e.preventDefault()
      e.stopPropagation()
      const startX = e.clientX
      const startW = colWidths[key]
      const onMove = (ev: PointerEvent) => {
        const next = Math.min(COL_MAX, Math.max(COL_MIN, startW + (ev.clientX - startX)))
        setColWidths((prev) => ({ ...prev, [key]: next }))
      }
      const onUp = () => {
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerup', onUp)
        window.document.body.style.cursor = ''
        window.document.body.style.userSelect = ''
      }
      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', onUp)
      window.document.body.style.cursor = 'col-resize'
      window.document.body.style.userSelect = 'none'
    },
    [colWidths, setColWidths],
  )

  const autoFitColumn = useCallback(
    (key: ColumnKey) => {
      const col = COLUMNS.find((c) => c.key === key)
      if (!col) return
      let widest = col.label.length * 9
      items.forEach((item) => {
        const text = displayValue(item, key, t)
        if (!text) return
        const longestLine = col.multiline
          ? text.split(/\r?\n/).reduce((max, line) => (line.length > max.length ? line : max), '')
          : text
        widest = Math.max(widest, Math.ceil(measureTextWidth(longestLine)))
      })
      const pad = key === 'status' ? 72 : key === 'platform' ? 64 : 48
      const next = Math.min(COL_MAX, Math.max(80, widest + pad))
      setColWidths((prev) => ({ ...prev, [key]: next }))
    },
    [items, setColWidths, t],
  )

  const documentSubtitle = [
    document.brand || null,
    document.month && document.year ? `${t(MONTH_NAMES[document.month - 1])} ${document.year}` : document.month ? t(MONTH_NAMES[document.month - 1]) : document.year ? String(document.year) : null,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <div className="flex h-full min-h-0 w-full min-w-0 max-w-full flex-col bg-[var(--color-surface)]">
      <style>{`
        .scrollable-table {
          --muted: var(--color-surface-secondary, #f5f5f7);
          --border: var(--color-border, #e0e0e0);
          --primary: var(--color-primary, #0066cc);
        }
        .scrollable-table::-webkit-scrollbar { height: 12px; }
        .scrollable-table::-webkit-scrollbar-track { background: var(--muted); border-radius: 6px; }
        .scrollable-table::-webkit-scrollbar-thumb { background: var(--border); border-radius: 6px; }
        .scrollable-table::-webkit-scrollbar-thumb:hover { background: var(--primary); }
      `}</style>
      {/* Document toolbar */}
      <header className="z-30 flex h-14 shrink-0 items-center gap-2 border-b border-[var(--color-border)] bg-[var(--color-surface)] px-3 sm:gap-3 sm:px-4">
        <button
          onClick={() => router.push(wsPath(workspaceId, 'planning'))}
          className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-secondary)]"
          aria-label={t('Back to planning')}
        >
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
        </button>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="block h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: document.color }} />
            <h1 className="truncate text-[15px] font-semibold text-[var(--color-text-primary)]">
              {document.name}
            </h1>
            {saveState === 'saving' && <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[var(--color-text-muted)]" />}
            {saveState === 'saved' && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--color-success)]" />}
            {saveState === 'error' && <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[var(--color-danger)]" />}
          </div>
          <p className="hidden truncate text-xs text-[var(--color-text-muted)] sm:block">
            {documentSubtitle || t('Planning document')}
            {strategyTitle ? (
              <span className="ms-2 rounded-full bg-[var(--color-primary)]/10 px-2 py-0.5 text-[10px] font-semibold text-[var(--color-primary)]">
                {t('Linked:')} {strategyTitle}
              </span>
            ) : null}
          </p>
        </div>

        <div className="ml-auto flex min-w-0 items-center gap-2">
          <Button
            variant="secondary"
            onClick={flushNow}
            loading={saveState === 'saving'}
            className="h-9 px-3"
            title={saveState === 'error' ? t('Failed to save — click to retry') : t('Save changes')}
          >
            <Save className="h-4 w-4" />
            {saveState === 'saved' ? t('Saved') : t('Save')}
          </Button>
          <div className="relative hidden md:block">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]" />
            <input
              type="text"
              placeholder={t('Search rows...')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-40 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] py-2 pl-9 pr-3 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-primary)] focus:outline-none"
            />
          </div>
          <select
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
            className="hidden h-9 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 text-xs text-[var(--color-text-primary)] focus:border-[var(--color-primary)] focus:outline-none lg:block"
            aria-label={t('Filter by platform')}
          >
            <option value="all">{t('All platforms')}</option>
            {PLATFORMS.map((p) => (
                                  <option key={p} value={p}>{t(platformLabels[p])}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="hidden h-9 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 text-xs text-[var(--color-text-primary)] focus:border-[var(--color-primary)] focus:outline-none lg:block"
            aria-label={t('Filter by status')}
          >
            <option value="all">{t('All statuses')}</option>
            {STATUSES.map((s) => (
                                  <option key={s} value={s}>{t(statusLabels[s])}</option>
            ))}
          </select>
          <Button variant="ghost" onClick={() => setShareOpen(true)} className="h-9 px-3">
            <Share className="h-4 w-4" />
            {t('Share')}
          </Button>
        </div>
      </header>

      {/* Header statistics */}
      <div className="shrink-0 border-b border-[var(--color-border)] px-3 pb-3 pt-3 sm:px-4">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
          <StatCard label={t('Planned posts')} value={stats.total} hint={t('rows in this plan')} />
          <StatCard label={t('Posts ready')} value={stats.ready} hint={t('approved + scheduled')} />
          <StatCard label={t('Draft posts')} value={stats.drafts} hint={t('draft + writing + review')} />
          <StatCard label={t('Scheduled')} value={stats.scheduled} hint={t('on the calendar')} />
        </div>
        <div className="mt-3 flex items-center gap-3">
          <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-[var(--color-surface-secondary)]">
            <div
              className="h-full rounded-full bg-[var(--color-primary)] transition-all duration-300"
              style={{ width: `${stats.completion}%` }}
            />
          </div>
          <span className="shrink-0 text-[11px] font-medium text-[var(--color-text-secondary)]">
            {stats.completion}{t('% complete')}
          </span>
          <span className="hidden shrink-0 text-[11px] text-[var(--color-text-muted)] md:inline">
            {stats.platformsUsed} {t('platforms ·')} {stats.goalsCovered} {t('goals covered')}
          </span>
        </div>
      </div>

      {/* Spreadsheet */}
      <div className="flex min-h-0 min-w-0 w-full flex-1 flex-col">
        <div
          ref={gridRef}
          tabIndex={0}
          onKeyDown={handleGridKeyDown}
          className="scrollable-table min-h-0 min-w-0 flex-1 overflow-x-auto overflow-y-auto focus:outline-none"
          style={{ overflowX: 'auto' }}
        >
          {items.length === 0 ? (
            <div className="flex h-full min-h-[50vh] flex-col items-center justify-center gap-5 p-10">
              <div className="flex h-24 w-24 items-center justify-center rounded-3xl bg-[var(--color-primary)]/10">
                <PenLine className="h-10 w-10 text-[var(--color-primary)]" />
              </div>
              <div className="text-center">
                <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
                  {t('No planning rows yet')}
                </h2>
                <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-[var(--color-text-muted)]">
                  {t('Start building your content plan. Create a row and fill in topics, goals and notes.')}
                </p>
              </div>
              <Button variant="primary" onClick={addRow} className="h-10 px-5">
                <Plus className="h-4 w-4" />
                {t('Create First Row')}
              </Button>
            </div>
          ) : rows.length === 0 ? (
            <div className="flex h-full min-h-[45vh] flex-col items-center justify-center gap-4 p-10">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--color-surface-secondary)]">
                <Search className="h-7 w-7 text-[var(--color-text-muted)]" />
              </div>
              <div className="text-center">
                <p className="text-sm font-medium text-[var(--color-text-primary)]">
                  {t('No rows match your filters')}
                </p>
                <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                  {t('Try adjusting your search or filter selections.')}
                </p>
              </div>
              <Button variant="ghost" onClick={clearFilters} className="h-9 px-4">
                {t('Clear filters')}
              </Button>
            </div>
          ) : (
            <table className="w-max border-collapse">
              {/* Column headers (sticky) */}
              <thead>
                <tr className="bg-[var(--color-surface)]">
                  <th className="sticky left-0 top-0 z-40 h-10 w-12 border-b border-r border-[var(--color-border)] bg-[var(--color-surface)] px-2 text-center text-[10px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                    #
                  </th>
                  {COLUMNS.map((col) => {
                    const width = colWidths[col.key]
                    const frozen = col.key === 'week' || col.key === 'planned_date' || col.key === 'topic'
                    const left = frozen ? ROW_NUM_WIDTH + (col.key === 'week' ? 0 : col.key === 'planned_date' ? colWidths.week : colWidths.week + colWidths.planned_date) : 0
                    return (
                      <th
                        key={col.key}
                        style={{
                          width,
                          minWidth: width,
                          maxWidth: width,
                          ...(frozen ? { left } : {}),
                        }}
                        className={`sticky top-0 h-10 border-b border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-start text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-secondary)] ${
                          frozen ? 'z-40' : 'z-30'
                        }`}
                      >
                        {t(col.label)}
                        <div
                          onMouseDown={(e) => startColResize(e, col.key)}
                          onDoubleClick={(e) => {
                            e.preventDefault()
                            e.stopPropagation()
                            autoFitColumn(col.key)
                          }}
                          className="absolute -right-[4px] top-0 z-10 h-full w-2 cursor-col-resize opacity-0 transition-opacity hover:opacity-100"
                          title={t('Drag to resize · Double-click to auto-fit')}
                        />
                      </th>
                    )
                  })}
                  <th
                    style={{ width: ACTIONS_WIDTH, minWidth: ACTIONS_WIDTH, maxWidth: ACTIONS_WIDTH }}
                    className="sticky top-0 z-30 h-10 border-b border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-start text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]"
                  >
                    {t('Actions')}
                  </th>
                </tr>
              </thead>

              <tbody>
                {rows.map((item, rowIdx) => (
                  <tr key={item.id} className="group">
                    {/* Row number */}
                    <td
                      onClick={() => {
                        if (editing) return
                        setSelected({ rowId: item.id, colIdx: COLUMNS.findIndex((c) => c.key === 'topic') })
                      }}
                      className={`sticky left-0 z-20 h-[4.5rem] w-12 cursor-pointer border-b border-r border-[var(--color-border)] text-center align-middle text-xs font-medium transition-colors ${
                        selected?.rowId === item.id
                          ? 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
                          : 'bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)]'
                      }`}
                    >
                      {rowIdx + 1}
                    </td>

                    {COLUMNS.map((col, colIdx) => {
                      const isSelected = selected?.rowId === item.id && selected.colIdx === colIdx
                      const isEditing = editing?.rowId === item.id && editing.colIdx === colIdx
                      const width = colWidths[col.key]
                      const value = rawValue(item, col.key)
                      const frozen = col.key === 'week' || col.key === 'planned_date' || col.key === 'topic'
                      const left = frozen
                        ? ROW_NUM_WIDTH + (col.key === 'week' ? 0 : col.key === 'planned_date' ? colWidths.week : colWidths.week + colWidths.planned_date)
                        : 0

                      return (
                        <td
                          key={col.key}
                          style={{
                            width,
                            minWidth: width,
                            maxWidth: width,
                            ...(frozen ? { left } : {}),
                          }}
                          className={`h-[4.5rem] border-b border-[var(--color-border)] align-middle transition-colors ${
                            frozen ? 'sticky z-20 bg-[var(--color-surface)]' : ''
                          } ${
                            col.key === 'topic' ? 'shadow-[12px_0_12px_-12px_rgba(0,0,0,0.25)]' : ''
                          } ${
                            isEditing
                              ? 'bg-[var(--color-surface)]'
                              : isSelected
                                ? 'bg-[var(--color-primary)]/10'
                                : 'hover:bg-[var(--color-surface-secondary)]/70'
                          }`}
                          onClick={() => {
                            if (editing) return
                            setSelected({ rowId: item.id, colIdx })
                            startEditing(item.id, colIdx)
                          }}
                        >
                          {isEditing ? (
                            col.multiline ? (
                              <div className="p-2">
                                <AutoGrowTextarea
                                  value={editValue}
                                  onChange={(e) => setEditValue(e.target.value)}
                                  onKeyDown={handleEditKeyDown}
                                  onBlur={() => commitEditing()}
                                   placeholder={`${t(col.label)}…`}
                                  className="min-h-[110px] w-full resize-none rounded-[var(--radius-sm)] border border-[var(--color-primary)] bg-[var(--color-surface)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none"
                                />
                              </div>
                            ) : col.key === 'platform' ? (
                              <select
                                autoFocus
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                                onKeyDown={handleEditKeyDown}
                                onBlur={() => commitEditing()}
                                className="m-2 w-[calc(100%-16px)] rounded-[var(--radius-sm)] border border-[var(--color-primary)] bg-[var(--color-surface)] px-2.5 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none"
                              >
                                {PLATFORMS.map((p) => (
              <option key={p} value={p}>{t(platformLabels[p])}</option>
                                ))}
                              </select>
                            ) : col.key === 'content_type' ? (
                              <select
                                autoFocus
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                                onKeyDown={handleEditKeyDown}
                                onBlur={() => commitEditing()}
                                className="m-2 w-[calc(100%-16px)] rounded-[var(--radius-sm)] border border-[var(--color-primary)] bg-[var(--color-surface)] px-2.5 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none"
                              >
                                {CONTENT_TYPES.map((c) => (
                                  <option key={c} value={c}>{t(contentTypeLabels[c])}</option>
                                ))}
                              </select>
                            ) : col.key === 'status' ? (
                              <select
                                autoFocus
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                                onKeyDown={handleEditKeyDown}
                                onBlur={() => commitEditing()}
                                className="m-2 w-[calc(100%-16px)] rounded-[var(--radius-sm)] border border-[var(--color-primary)] bg-[var(--color-surface)] px-2.5 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none"
                              >
                                {STATUSES.map((s) => (
              <option key={s} value={s}>{t(statusLabels[s])}</option>
                                ))}
                              </select>
                            ) : col.key === 'planned_date' ? (
                              <input
                                type="date"
                                autoFocus
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                                onKeyDown={handleEditKeyDown}
                                onBlur={() => commitEditing()}
                                className="m-2 w-[calc(100%-16px)] rounded-[var(--radius-sm)] border border-[var(--color-primary)] bg-[var(--color-surface)] px-2.5 py-2 text-sm text-[var(--color-text-primary)] focus:outline-none"
                              />
                            ) : (
                              <input
                                type="text"
                                autoFocus
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                                onKeyDown={handleEditKeyDown}
                                onBlur={() => commitEditing()}
                                 placeholder={`${t(col.label)}…`}
                                className="m-2 w-[calc(100%-16px)] rounded-[var(--radius-sm)] border border-[var(--color-primary)] bg-[var(--color-surface)] px-2.5 py-2 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none"
                              />
                            )
                          ) : col.multiline ? (
                            <div className={`px-4 py-3 whitespace-pre-wrap break-words leading-relaxed text-[var(--color-text-primary)] ${col.key === 'topic' ? 'text-[15px] font-medium' : 'text-sm'}`}>
                              {value ? (
                                displayValue(item, col.key, t)
                              ) : (
                                <span className="italic text-[var(--color-text-muted)]/60">{t('Write here…')}</span>
                              )}
                            </div>
                          ) : col.key === 'status' ? (
                            <div className={`flex h-full w-full items-center px-3 ${isSelected ? 'ring-2 ring-inset ring-[var(--color-primary)]/40' : ''}`}>
                              <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusColors[item.status as PlanningStatus] || statusColors.planning}`}>
                                {displayValue(item, col.key, t)}
                              </span>
                            </div>
                          ) : col.key === 'platform' ? (
                            <div className={`flex h-full w-full items-center gap-2 px-3 ${isSelected ? 'ring-2 ring-inset ring-[var(--color-primary)]/40' : ''}`}>
                              <PlatformIcon platform={item.platform} className="h-4 w-4 shrink-0 text-[var(--color-text-muted)]" />
                              <span className="truncate">                                {displayValue(item, col.key, t)}</span>
                            </div>
                          ) : (
                            <div className={`flex h-full w-full items-center px-3 ${isSelected ? 'ring-2 ring-inset ring-[var(--color-primary)]/40' : ''}`}>
                              <span className={`truncate ${value ? '' : 'text-[var(--color-text-muted)]/60 italic'}`}>
                                {displayValue(item, col.key, t) || '—'}
                              </span>
                            </div>
                          )}
                        </td>
                      )
                    })}

                    {/* Workflow actions */}
                    <td
                      style={{ width: ACTIONS_WIDTH, minWidth: ACTIONS_WIDTH, maxWidth: ACTIONS_WIDTH }}
                      className="h-[4.5rem] border-b border-[var(--color-border)] align-middle"
                    >
                      <div className="flex items-center justify-center gap-0.5 px-2">
                        <button
                          onClick={() => createContentFromRow(item)}
                          disabled={creatingContent}
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-primary)]/10 hover:text-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-50"
                          title={item.content_id ? t('Open in Post Studio') : t('Create post in Post Studio (pre-filled)')}
                        >
                          <FileText className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleAddToCalendar(item)}
                          disabled={addingToCalendar}
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-primary)]/10 hover:text-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-50"
                           title={item.planned_date ? t('On calendar — open /calendar') : t('Add to calendar as Planned')}
                        >
                          <CalendarPlus className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDuplicateRow(item)}
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]"
                          title={t('Duplicate row')}
                        >
                          <Copy className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setDeleteFor(item)}
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-danger)]/10 hover:text-[var(--color-danger)]"
                          title={t('Delete row')}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {/* Add row (Notion style) */}
                <tr>
                  <td className="sticky left-0 z-20 h-12 w-12 border-b border-[var(--color-border)] bg-[var(--color-surface)]" />
                  <td colSpan={COLUMNS.length + 1} className="h-12 border-b border-[var(--color-border)]">
                    <button
                      onClick={addRow}
                      className="ml-3 flex cursor-pointer items-center gap-1.5 rounded-[var(--radius-sm)] px-2 py-1.5 text-sm text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-primary)]"
                    >
                      <Plus className="h-4 w-4" />
                      {t('Add row')}
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          )}
        </div>

        {/* Footer hints */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-[11px] text-[var(--color-text-muted)]">
          <span>
            {rows.length} {rows.length === 1 ? t('row') : t('rows')}
            {platformFilter !== 'all' || statusFilter !== 'all' ? t('(filtered from {n})', { n: items.length }) : ''}
          </span>
          <span className="hidden md:block">
            {t('Click a cell to edit · Enter moves down · Tab moves right · Ctrl/⌘+Z undo')}
          </span>
        </div>
      </div>

      <ConfirmDialog
        open={!!deleteFor}
        onClose={() => setDeleteFor(null)}
        onConfirm={handleDeleteRow}
        loading={deleting}
        title={t('Delete row')}
        message={`Remove "${deleteFor?.topic || 'this row'}" from the plan? This can't be undone.`}
        confirmLabel={t('Delete')}
      />

      <SharePlanningModal
        documentId={document.id}
        documentName={document.name}
        open={shareOpen}
        onClose={() => setShareOpen(false)}
      />
    </div>
  )
}

function StatCard({ label, value, hint }: { label: string; value: number; hint: string }) {
  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2.5">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">{label}</p>
      <p className="mt-0.5 text-xl font-bold leading-none text-[var(--color-text-primary)]">{value}</p>
      <p className="mt-1 hidden truncate text-[10px] text-[var(--color-text-muted)] sm:block">{hint}</p>
    </div>
  )
}
