'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft, Save, AlertCircle, PanelRight, CheckCircle,
  RotateCcw, Tag, CalendarDays, User, Clock, Hash, Building2,
  FileText, BookOpen, History, Plus, X,
} from 'lucide-react'
import type { Editor } from '@tiptap/react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { useAutosave } from '@/hooks/useAutosave'
import { StrategyEditor } from './StrategyEditor'
import {
  updateStrategyContent, saveStrategyDraft, publishStrategy,
  listStrategyVersions, restoreStrategyVersion,
} from '@/lib/actions/strategy'
import type { Strategy, StrategyVersion } from '@/types'

const statusPill: Record<string, string> = {
  draft: 'bg-[var(--color-warning)]/10 text-[var(--color-warning)]',
  published: 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]',
  archived: 'bg-[var(--color-text-muted)]/10 text-[var(--color-text-muted)]',
}

function formatDate(iso: string | null) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  })
}

function formatDateTime(iso: string | null) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('en-US', {
    month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
  })
}

interface StrategyStudioProps {
  workspaceId: string | null
  strategyId: string
  initialStrategy: Strategy | null
}

export function StrategyStudio({ workspaceId, strategyId, initialStrategy }: StrategyStudioProps) {
  const router = useRouter()
  const { toast } = useToast()

  const [strategy, setStrategy] = useState<Strategy | null>(initialStrategy)
  const [title, setTitle] = useState(initialStrategy?.title ?? '')
  const [emoji, setEmoji] = useState(initialStrategy?.emoji ?? '🎯')
  const [doc, setDoc] = useState<Record<string, unknown> | null>(initialStrategy?.content ?? null)
  const [tags, setTags] = useState<string[]>(initialStrategy?.tags ?? [])
  const [lastEdited, setLastEdited] = useState<string | null>(initialStrategy?.updated_at ?? null)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [versions, setVersions] = useState<StrategyVersion[]>([])
  const [stats, setStats] = useState({ words: 0, characters: 0 })
  const [saving, setSaving] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [tagInput, setTagInput] = useState('')
  const [restoring, setRestoring] = useState<string | null>(null)
  const editorRef = useRef<Editor | null>(null)

  useEffect(() => {
    listStrategyVersions(strategyId).then(setVersions).catch(() => {})
  }, [strategyId])

  const currentData = useMemo(
    () => ({ title, doc: JSON.stringify(doc), emoji, tags: JSON.stringify(tags) }),
    [title, doc, emoji, tags],
  )

  const handleAutosave = useCallback(
    async (data: typeof currentData) => {
      await updateStrategyContent(strategyId, {
        title: data.title,
        content: data.doc ? (JSON.parse(data.doc) as Record<string, unknown>) : null,
        emoji: data.emoji,
        tags: JSON.parse(data.tags) as string[],
      })
      setLastEdited(new Date().toISOString())
    },
    [strategyId],
  )

  const { status: saveStatus } = useAutosave({ data: currentData, onSave: handleAutosave, delay: 2000 })

  const handleDocChange = useCallback((docJson: Record<string, unknown>) => {
    setDoc(docJson)
  }, [])

  const handleStatsChange = useCallback((s: { words: number; characters: number }) => {
    setStats(s)
  }, [])

  const handleEditorReady = useCallback((editor: Editor) => {
    editorRef.current = editor
  }, [])

  const handleSaveDraft = useCallback(async () => {
    setSaving(true)
    try {
      await saveStrategyDraft(strategyId)
      toast('success', 'Strategy saved as draft')
      router.push('/strategy')
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to save strategy')
      setSaving(false)
    }
  }, [strategyId, router, toast])

  const handlePublish = useCallback(async () => {
    setPublishing(true)
    try {
      await publishStrategy(strategyId)
      toast('success', 'Strategy published')
      router.push('/strategy')
    } catch (err) {
      toast('error', err instanceof Error ? err.message : 'Failed to publish strategy')
      setPublishing(false)
    }
  }, [strategyId, router, toast])

  const handleRestore = useCallback(
    async (version: StrategyVersion) => {
      setRestoring(version.id)
      try {
        await restoreStrategyVersion(strategyId, version.id)
        setTitle(version.title)
        setDoc(version.content)
        setStrategy((s) => s ? { ...s, title: version.title, content: version.content } : s)
        editorRef.current?.commands.setContent(version.content ?? {}, { emitUpdate: false })
        toast('success', `Restored version ${version.version}`)
      } catch (err) {
        toast('error', err instanceof Error ? err.message : 'Failed to restore version')
      } finally {
        setRestoring(null)
      }
    },
    [strategyId, toast],
  )

  const addTag = useCallback(() => {
    const t = tagInput.trim()
    if (!t) return
    setTags((prev) => (prev.includes(t) ? prev : [...prev, t]))
    setTagInput('')
  }, [tagInput])

  const removeTag = useCallback((t: string) => {
    setTags((prev) => prev.filter((x) => x !== t))
  }, [])

  if (!workspaceId || !strategy) {
    return (
      <div className="flex items-center justify-center py-16">
        <p className="text-sm text-[var(--color-text-muted)]">Strategy not found.</p>
      </div>
    )
  }

  const readingTime = Math.max(1, Math.round(stats.words / 200))

  return (
    <div className="flex h-[calc(100vh-7rem)] flex-col -mx-4 sm:-mx-6 lg:-mx-8">
      <header className="flex shrink-0 flex-wrap items-center gap-3 border-b border-[var(--color-border)] px-4 py-3 sm:px-6 lg:px-8">
        <button
          onClick={() => router.push('/strategy')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] cursor-pointer transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Strategies
        </button>

        <div className="mx-1 h-4 w-px bg-[var(--color-border)]" />

        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span className="text-lg">{emoji}</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Untitled strategy"
            className="min-w-0 flex-1 truncate rounded-[var(--radius-sm)] border border-transparent bg-transparent px-2 py-1 text-base font-semibold text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] hover:border-[var(--color-border)] focus:border-[var(--color-primary)] focus:outline-none transition-colors"
          />
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          {saveStatus === 'saving' && (
            <span className="flex items-center gap-1 text-[var(--color-text-muted)]">
              <Save className="h-3 w-3 animate-pulse" />
              Saving...
            </span>
          )}
          {saveStatus === 'saved' && (
            <span className="flex items-center gap-1 text-[var(--color-success)]">
              <CheckCircle className="h-3 w-3" />
              Saved
            </span>
          )}
          {saveStatus === 'error' && (
            <span className="flex items-center gap-1 text-[var(--color-danger)]">
              <AlertCircle className="h-3 w-3" />
              Save failed
            </span>
          )}
          <span className="hidden sm:inline text-[var(--color-text-muted)]">
            Last edited {formatDateTime(lastEdited)}
          </span>
        </div>

        <button
          onClick={() => setSidebarOpen((v) => !v)}
          aria-label="Toggle details panel"
          className={`cursor-pointer p-2 rounded-[var(--radius-sm)] transition-colors ${
            sidebarOpen
              ? 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
              : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]'
          }`}
        >
          <PanelRight className="h-4 w-4" />
        </button>

        <Button variant="secondary" className="h-10" loading={saving} onClick={handleSaveDraft}>
          <Save className="h-4 w-4" />
          Save Draft
        </Button>
        <Button variant="primary" className="h-10" loading={publishing} onClick={handlePublish}>
          Publish
        </Button>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <main className="flex-1 overflow-y-auto scrollbar-thin">
          <div className="mx-auto w-full max-w-[860px] px-6 sm:px-10 py-10">
            <StrategyEditor
              workspaceId={workspaceId}
              initialContent={strategy.content}
              emoji={emoji}
              onEmojiChange={setEmoji}
              onDocChange={handleDocChange}
              onStatsChange={handleStatsChange}
              onEditorReady={handleEditorReady}
            />
          </div>
        </main>

        {sidebarOpen && (
          <aside className="hidden w-[320px] shrink-0 overflow-y-auto border-l border-[var(--color-border)] p-5 scrollbar-thin md:block">
            <p className="mb-4 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
              Details
            </p>

            <div className="space-y-4">
              <MetaRow icon={CheckCircle} label="Status">
                <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${statusPill[strategy.status] || statusPill.draft}`}>
                  {strategy.status}
                </span>
              </MetaRow>

              <MetaRow icon={User} label="Owner">
                <span className="text-[13px] font-medium text-[var(--color-text-primary)]">Workspace owner</span>
              </MetaRow>

              <MetaRow icon={CalendarDays} label="Created">
                <span className="text-[13px] text-[var(--color-text-secondary)]">{formatDate(strategy.created_at)}</span>
              </MetaRow>

              <MetaRow icon={Clock} label="Last edited">
                <span className="text-[13px] text-[var(--color-text-secondary)]">{formatDateTime(lastEdited)}</span>
              </MetaRow>

              <MetaRow icon={Building2} label="Brand">
                <span className="text-[13px] text-[var(--color-text-secondary)]">{strategy.brand_name || '—'}</span>
              </MetaRow>

              <MetaRow icon={Hash} label="Campaign">
                <span className="text-[13px] text-[var(--color-text-secondary)]">—</span>
              </MetaRow>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
                    <Tag className="h-3.5 w-3.5" />
                    Tags
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {tags.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1 rounded-full bg-[var(--color-primary)]/10 px-2.5 py-0.5 text-xs font-medium text-[var(--color-primary)]"
                    >
                      {t}
                      <button onClick={() => removeTag(t)} className="cursor-pointer hover:opacity-70" aria-label={`Remove tag ${t}`}>
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                  <span className="inline-flex items-center gap-1 rounded-full border border-dashed border-[var(--color-border)] px-2 py-0.5">
                    <input
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') addTag()
                      }}
                      placeholder="Add tag"
                      className="w-16 bg-transparent text-xs text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none"
                    />
                    <button onClick={addTag} className="cursor-pointer text-[var(--color-text-muted)] hover:text-[var(--color-primary)]" aria-label="Add tag">
                      <Plus className="h-3 w-3" />
                    </button>
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-2.5">
                <span className="flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
                  <FileText className="h-3.5 w-3.5" />
                  Word count
                </span>
                <span className="text-[13px] font-medium text-[var(--color-text-primary)]">{stats.words}</span>
              </div>

              <div className="flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-2.5">
                <span className="flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
                  <BookOpen className="h-3.5 w-3.5" />
                  Reading time
                </span>
                <span className="text-[13px] font-medium text-[var(--color-text-primary)]">{readingTime} min</span>
              </div>
            </div>

            <div className="mt-6">
              <p className="mb-3 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                <History className="h-3.5 w-3.5" />
                Version history
              </p>
              {versions.length === 0 ? (
                <p className="text-xs text-[var(--color-text-muted)]">
                  Versions are created when you save a draft or publish.
                </p>
              ) : (
                <div className="space-y-2">
                  {versions.map((v) => (
                    <div
                      key={v.id}
                      className="flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="text-[13px] font-medium text-[var(--color-text-primary)]">
                          Version {v.version}
                        </p>
                        <p className="truncate text-[11px] text-[var(--color-text-muted)]">
                          {formatDateTime(v.created_at)}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        className="h-8 px-2.5 text-xs"
                        loading={restoring === v.id}
                        onClick={() => handleRestore(v)}
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Restore
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  )
}

function MetaRow({
  icon: Icon,
  label,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </span>
      {children}
    </div>
  )
}
