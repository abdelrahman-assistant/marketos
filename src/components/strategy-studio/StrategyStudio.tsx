'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft, Save, AlertCircle, PanelRight, CheckCircle, RotateCcw,
  MessageSquare, Sparkles, Link2, Copy, X, Eye, Loader2, FileDown,
  FileText, FileCode2, Printer, FileType2, Share2, ExternalLink,
  LayoutTemplate,
} from 'lucide-react'
import type { Editor } from '@tiptap/react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { useAutosave } from '@/hooks/useAutosave'
import { createClient } from '@/lib/supabase/client'
import {
  updateStrategyContent, updateStrategyMetadata, saveStrategyDraft,
  listStrategyVersions, restoreStrategyVersion,
  snapshotStrategyVersion,
} from '@/lib/actions/strategy'
import {
  createStrategyShare, revokeStrategyShare, getStrategyShare,
} from '@/lib/actions/strategy-shares'
import { createTemplate } from '@/lib/actions/strategy-templates'
import { wsPath } from '@/lib/workspace-paths'
import { TEMPLATE_CATEGORY_LABELS } from '@/lib/strategy-templates'
import {
  listStrategyComments, addStrategyComment, resolveStrategyComment,
  deleteStrategyComment,
} from '@/lib/actions/strategy-comments'
import type { Strategy, StrategyComment, StrategyVersion } from '@/types'
import {
  StrategyMetaSidebar, metaFromStrategy, formatRelativeTime,
  type StrategyMeta,
} from './StrategyMetaSidebar'
import { AiAssistantPanel } from './AiAssistantPanel'
import type { TextSelectionData } from './StrategyEditor'
import { useI18n, tStatic } from '@/components/I18nProvider'


const StrategyEditor = dynamic(() => import('./StrategyEditor').then((m) => m.StrategyEditor), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center py-24 text-sm text-[var(--color-text-muted)]">
      <Loader2 className="me-2 h-4 w-4 animate-spin" />
      {tStatic('Loading editor…')}
    </div>
  ),
})

interface StrategyStudioProps {
  workspaceId: string | null
  strategyId: string
  initialStrategy: Strategy | null
}

export function StrategyStudio({ workspaceId, strategyId, initialStrategy }: StrategyStudioProps) {
  const { t } = useI18n()
  const router = useRouter()
  const { toast } = useToast()

  const [strategy, setStrategy] = useState<Strategy | null>(initialStrategy)
  const [title, setTitle] = useState(initialStrategy?.title ?? '')
  const [emoji] = useState(initialStrategy?.emoji ?? '🎯')
  const [doc, setDoc] = useState<Record<string, unknown> | null>(initialStrategy?.content ?? null)
  const [tags, setTags] = useState<string[]>(initialStrategy?.tags ?? [])
  const [meta, setMeta] = useState<StrategyMeta>(() => metaFromStrategy(initialStrategy))
  const [lastEdited, setLastEdited] = useState<string | null>(initialStrategy?.updated_at ?? null)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [mobileSidebar, setMobileSidebar] = useState(false)
  const [versions, setVersions] = useState<StrategyVersion[]>([])
  const [comments, setComments] = useState<StrategyComment[]>([])
  const [stats, setStats] = useState({ words: 0, characters: 0 })
  const [saving, setSaving] = useState(false)
  const [savingNow, setSavingNow] = useState(false)
  const [statusSaving, setStatusSaving] = useState(false)
  const [restoringId, setRestoringId] = useState<string | null>(null)
  const [commentingId, setCommentingId] = useState<string | null>(null)
  const [versionView, setVersionView] = useState<StrategyVersion | null>(null)
  const [compare, setCompare] = useState<{ current: Record<string, unknown> | null; other: StrategyVersion } | null>(null)
  const [selection, setSelection] = useState<TextSelectionData | null>(null)
  const [commentDraft, setCommentDraft] = useState<{ text: string } | null>(null)
  const [shareUrl, setShareUrl] = useState<string | null>(null)
  const [shareLoading, setShareLoading] = useState(false)
  const [exportOpen, setExportOpen] = useState(false)
  const [aiOpen, setAiOpen] = useState(false)
  const [presenceNames, setPresenceNames] = useState<string[]>([])
  const [templateModal, setTemplateModal] = useState(false)
  const [templateName, setTemplateName] = useState('')
  const [templateCategory, setTemplateCategory] = useState('content')
  const [templateCreating, setTemplateCreating] = useState(false)

  const editorRef = useRef<Editor | null>(null)
  const lastVersionAtRef = useRef<number | null>(null)
  const dataRef = useRef<{ title: string; doc: Record<string, unknown> | null; emoji: string; tags: string[]; meta: StrategyMeta }>({
    title, doc, emoji, tags, meta,
  })
  const selectionRef = useRef<TextSelectionData | null>(null)

  const myName = strategy?.created_by_name || 'Owner'

  const statusPill: Record<string, string> = {
    draft: 'bg-[var(--color-warning)]/10 text-[var(--color-warning)]',
    published: 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]',
    archived: 'bg-[var(--color-text-muted)]/10 text-[var(--color-text-muted)]',
  }

  const refreshVersions = useCallback(async () => {
    try {
      setVersions(await listStrategyVersions(strategyId))
    } catch {
      // ignore
    }
  }, [strategyId])

  const refreshComments = useCallback(async () => {
    try {
      setComments(await listStrategyComments(strategyId))
    } catch {
      // ignore
    }
  }, [strategyId])

  useEffect(() => {
    listStrategyVersions(strategyId).then(setVersions).catch(() => {})
    listStrategyComments(strategyId).then(setComments).catch(() => {})
  }, [strategyId])

  useEffect(() => {
    const client = createClient()
    const channel = client.channel(`presence:strategy:${strategyId}`)
    channel.on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState()
      const names = Object.values(state)
        .flat()
        .map((p) => (p as { name?: string }).name)
        .filter((n): n is string => Boolean(n) && n !== myName)
      setPresenceNames(names)
    })
    channel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await channel.track({ name: myName })
      }
    })
    return () => {
      client.removeChannel(channel)
    }
  }, [strategyId, myName])

  const currentData = useMemo(
    () => ({ title, doc: JSON.stringify(doc), emoji, tags: JSON.stringify(tags), meta: JSON.stringify(meta) }),
    [title, doc, emoji, tags, meta],
  )

  useEffect(() => {
    dataRef.current = { title, doc, emoji, tags, meta }
  }, [title, doc, emoji, tags, meta])

  const persistData = useCallback(
    async (data: typeof dataRef.current) => {
      await updateStrategyContent(strategyId, {
        title: data.title,
        content: data.doc,
        emoji: data.emoji,
        tags: data.tags,
      })
      await updateStrategyMetadata(strategyId, data.meta)
      setLastEdited(new Date().toISOString())
      const now = Date.now()
      if (lastVersionAtRef.current === null || now - lastVersionAtRef.current > 60000) {
        lastVersionAtRef.current = now
        try {
          await snapshotStrategyVersion(strategyId)
          await refreshVersions()
        } catch {
          // version snapshot is best-effort
        }
      }
    },
    [strategyId, refreshVersions],
  )

  const handleAutosave = useCallback(
    async (data: (typeof currentData)) => {
      await persistData({
        title: data.title,
        doc: data.doc ? (JSON.parse(data.doc) as Record<string, unknown>) : null,
        emoji: data.emoji,
        tags: JSON.parse(data.tags) as string[],
        meta: JSON.parse(data.meta) as StrategyMeta,
      })
    },
    [persistData],
  )

  const { status: saveStatus } = useAutosave({ data: currentData, onSave: handleAutosave, delay: 2000 })

  const saveNow = useCallback(async () => {
    const data = dataRef.current
    try {
      await persistData(data)
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('Failed to save'))
    }
  }, [persistData, toast])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        saveNow()
      }
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [saveNow])

  const handleDocChange = useCallback((docJson: Record<string, unknown>) => {
    setDoc(docJson)
  }, [])

  const handleStatsChange = useCallback((s: { words: number; characters: number }) => {
    setStats(s)
  }, [])

  const handleEditorReady = useCallback((editor: Editor) => {
    editorRef.current = editor
  }, [])

  const handleSelectionChange = useCallback((sel: TextSelectionData | null) => {
    setSelection(sel)
    selectionRef.current = sel
  }, [])

  const handleMetaChange = useCallback((patch: Partial<StrategyMeta>) => {
    setMeta((m) => ({ ...m, ...patch }))
  }, [])

  const addTag = useCallback((t: string) => {
    setTags((prev) => (prev.includes(t) ? prev : [...prev, t]))
  }, [])

  const removeTag = useCallback((t: string) => {
    setTags((prev) => prev.filter((x) => x !== t))
  }, [])

  const handleStatusChange = useCallback(
    async (status: 'draft' | 'archived') => {
      setStatusSaving(true)
      try {
        await updateStrategyMetadata(strategyId, { status })
        await snapshotStrategyVersion(strategyId)
        setStrategy((s) => (s ? { ...s, status } : s))
        await refreshVersions()
        toast('success', status === 'archived' ? t('Strategy archived') : t('Saved as draft'))
      } catch (err) {
        toast('error', err instanceof Error ? err.message : t('Failed to update status'))
      } finally {
        setStatusSaving(false)
      }
    },
    [strategyId, refreshVersions, toast],
  )

  const handleSaveDraft = useCallback(async () => {
    setSaving(true)
    try {
      await saveNow()
      await saveStrategyDraft(strategyId)
      toast('success', t('Strategy saved as draft'))
      router.push(wsPath(workspaceId, 'strategy'))
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('Failed to save strategy'))
      setSaving(false)
    }
  }, [
    strategyId, router, toast, saveNow, workspaceId,
  ])

  const handleSave = useCallback(async () => {
    setSavingNow(true)
    try {
      await saveNow()
      toast('success', t('Saved'))
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('Failed to save strategy'))
    } finally {
      setSavingNow(false)
    }
  }, [saveNow, toast])

  const handleRestore = useCallback(
    async (version: StrategyVersion) => {
      setRestoringId(version.id)
      try {
        await restoreStrategyVersion(strategyId, version.id)
        setTitle(version.title)
        setDoc(version.content)
        setStrategy((s) => (s ? { ...s, title: version.title, content: version.content, updated_at: new Date().toISOString() } : s))
        setLastEdited(new Date().toISOString())
        editorRef.current?.commands.setContent(version.content ?? {}, { emitUpdate: false })
        setVersionView(null)
        await refreshVersions()
        toast('success', t('Version {n} restored', { n: version.version }))
      } catch (err) {
        toast('error', err instanceof Error ? err.message : t('Restore failed'))
      } finally {
        setRestoringId(null)
      }
    },
    [strategyId, refreshVersions, toast],
  )

  const handleViewVersion = useCallback((v: StrategyVersion) => {
    setVersionView(v)
  }, [])

  const handleCompare = useCallback((v: StrategyVersion) => {
    const current = editorRef.current?.getJSON() ?? doc
    setCompare({ current, other: v })
  }, [doc])

  const handleAddComment = useCallback(
    async (text: string, parentId?: string | null) => {
      setCommentingId(parentId ?? 'root')
      try {
        const sel = selectionRef.current
        await addStrategyComment(strategyId, {
          text,
          parent_id: parentId ?? null,
          selection: sel ? { text: sel.text, from: sel.from, to: sel.to } : null,
        })
        setCommentDraft(null)
        setSelection(null)
        selectionRef.current = null
        await refreshComments()
      } catch (err) {
        toast('error', err instanceof Error ? err.message : t('Failed to add comment'))
      } finally {
        setCommentingId(null)
      }
    },
    [strategyId, refreshComments, toast],
  )

  const handleResolveComment = useCallback(
    async (id: string, resolved: boolean) => {
      try {
        await resolveStrategyComment(id, resolved)
        await refreshComments()
      } catch (err) {
        toast('error', err instanceof Error ? err.message : t('Failed to update comment'))
      }
    },
    [refreshComments, toast],
  )

  const handleDeleteComment = useCallback(
    async (id: string) => {
      try {
        await deleteStrategyComment(id)
        await refreshComments()
      } catch (err) {
        toast('error', err instanceof Error ? err.message : t('Failed to delete comment'))
      }
    },
    [refreshComments, toast],
  )

  const handleShare = useCallback(async () => {
    setShareLoading(true)
    try {
      const existing = await getStrategyShare(strategyId)
      const share = existing ?? (await createStrategyShare(strategyId))
      setShareUrl(`${window.location.origin}/share/strategy/${share.public_id}`)
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('Failed to create share link'))
    } finally {
      setShareLoading(false)
    }
  }, [strategyId, toast])

  const handleRevokeShare = useCallback(async () => {
    if (!shareUrl) return
    setShareLoading(true)
    try {
      const existing = await getStrategyShare(strategyId)
      if (existing) await revokeStrategyShare(existing.id)
      setShareUrl(null)
      toast('success', t('Sharing revoked'))
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('Failed to revoke sharing'))
    } finally {
      setShareLoading(false)
    }
  }, [shareUrl, strategyId, toast])

  const exportMarkdown = useCallback(() => {
    const md = editorRef.current?.getMarkdown?.() ?? ''
    downloadFile(`${title || 'strategy'}.md`, md, 'text/markdown')
  }, [title])

  const exportHtml = useCallback(() => {
    const html = editorRef.current?.getHTML() ?? ''
    downloadFile(`${title || 'strategy'}.html`, html, 'text/html')
  }, [title])

  const exportWord = useCallback(() => {
    const html = editorRef.current?.getHTML() ?? ''
    const wordHtml = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${title}</title></head><body>${html}</body></html>`
    downloadFile(`${title || 'strategy'}.doc`, wordHtml, 'application/msword')
  }, [title])

  const exportPrint = useCallback(() => {
    const html = editorRef.current?.getHTML() ?? ''
    const win = window.open('', '_blank')
    if (!win) return
    win.document.write(`<!doctype html><html dir="auto"><head><title>${title}</title><style>
      body{font-family:'Inter','IBM Plex Sans Arabic',system-ui,sans-serif;line-height:1.8;color:#1a1a1a;max-width:720px;margin:40px auto;padding:0 24px}
      h1,h2,h3{line-height:1.4} blockquote{border-left:3px solid #0066cc;margin:1em 0;padding-left:1em;color:#444}
      pre{background:#f4f4f5;padding:12px;border-radius:8px;overflow-x:auto} code{font-family:monospace}
      table{border-collapse:collapse;width:100%} td,th{border:1px solid #ddd;padding:6px 10px}
      img{max-width:100%;border-radius:8px}</style></head><body>${html}</body></html>`)
    win.document.close()
    win.focus()
    setTimeout(() => {
      win.print()
    }, 300)
  }, [title])

  const handleSaveTemplate = async () => {
    if (!workspaceId) return
    if (!templateName.trim()) return
    setTemplateCreating(true)
    try {
      await createTemplate(workspaceId, {
        name: templateName.trim(),
        category: templateCategory,
        emoji: strategy?.emoji ?? '📋',
        description: `Template created from ${title}`,
        content: editorRef.current?.getJSON() ?? null,
      })
      toast('success', t('Template saved — find it in the templates page'))
      setTemplateModal(false)
      setTemplateName('')
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('Failed to save template'))
    } finally {
      setTemplateCreating(false)
    }
  }

  const aiText = useMemo(() => {
    if (selection) return selection.text
    const walk = (node: Record<string, unknown> | undefined | null): string[] => {
      if (!node) return []
      const out: string[] = []
      const walkNode = (n: Record<string, unknown>, depth: number) => {
        if (n.type === 'text') {
          out.push(String(n.text ?? ''))
          return
        }
        const children = (n.content as Record<string, unknown>[] | undefined) ?? []
        if (children.length > 0 && n.type !== 'text') {
          if (out.length > 0 && !out[out.length - 1].endsWith('\n')) out.push('')
          children.forEach((c) => walkNode(c, depth + 1))
        }
      }
      walkNode(node, 0)
      return out
    }
    return walk(doc).join(' ').trim().slice(0, 6000)
  }, [doc, selection])

  const handleAiInsert = useCallback(
    (text: string) => {
      const editor = editorRef.current
      if (!editor) return
      const sel = selectionRef.current
      if (sel) {
        editor.chain().focus().insertContentAt({ from: sel.from, to: sel.to }, text, { updateSelection: true }).run()
      } else {
        editor.chain().focus().insertContentAt(editor.state.doc.content.size, `\n\n${text}`).run()
      }
    },
    [],
  )

  if (!workspaceId || !strategy) {
    return (
      <div className="flex items-center justify-center py-16">
        <p className="text-sm text-[var(--color-text-muted)]">{t('Strategy not found.')}</p>
      </div>
    )
  }

  const versionNumber = versions[0]?.version ?? 1

  const sidebar = (
    <StrategyMetaSidebar
      meta={meta}
      onMetaChange={handleMetaChange}
      status={strategy.status}
      onStatusChange={handleStatusChange}
      statusSaving={statusSaving}
      tags={tags}
      onAddTag={addTag}
      onRemoveTag={removeTag}
      stats={stats}
      versionNumber={versionNumber}
      createdAt={strategy.created_at}
      updatedAt={lastEdited}
      ownerName={myName}
      versions={versions}
      onViewVersion={handleViewVersion}
      onRestoreVersion={handleRestore}
      onCompareVersion={handleCompare}
      restoringId={restoringId}
      comments={comments}
      onAddComment={handleAddComment}
      onResolveComment={handleResolveComment}
      onDeleteComment={handleDeleteComment}
      commentingId={commentingId}
    />
  )

  return (
    <div className="flex h-[calc(100vh-7rem)] flex-col -mx-4 sm:-mx-6 lg:-mx-8">
      <header className="relative z-30 flex shrink-0 flex-wrap items-center gap-3 border-b border-[var(--color-border)] bg-[var(--color-surface)]/80 px-4 py-2.5 backdrop-blur sm:px-6 lg:px-8">
        <button
          onClick={() => router.push(wsPath(workspaceId, 'strategy'))}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] cursor-pointer transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('Strategies')}
        </button>

        <div className="mx-1 hidden h-4 w-px bg-[var(--color-border)] sm:block" />

        <div className="flex min-w-0 flex-1 items-center gap-3">
          {meta.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={meta.logo_url}
              alt={t('Brand logo')}
              className="h-9 w-9 shrink-0 rounded-[var(--radius-md)] object-cover"
            />
          ) : (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-gradient-to-br from-[var(--color-surface-secondary)] to-[var(--color-primary)]/15 text-sm font-bold text-[var(--color-primary)]">
              {(meta.brand_name || title).charAt(0).toUpperCase() || 'S'}
            </span>
          )}

          <div className="min-w-0 flex-1">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('Untitled strategy')}
              className="w-full truncate rounded-[var(--radius-sm)] border border-transparent bg-transparent px-2 py-1 text-base font-semibold text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] hover:border-[var(--color-border)] focus:border-[var(--color-primary)] focus:outline-none transition-colors"
            />
            <div className="flex items-center gap-2 px-2 text-[11px] text-[var(--color-text-muted)]">
              {meta.campaign && (
                <span className="truncate font-medium text-[var(--color-text-secondary)]">{meta.campaign}</span>
              )}
              <span className={`inline-flex shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${statusPill[strategy.status] || statusPill.draft}`}>
                {strategy.status === 'published' ? 'draft' : strategy.status}
              </span>
              <span className="hidden shrink-0 sm:inline">
                {t('Last edited')} {formatRelativeTime(lastEdited)}
              </span>
            </div>
          </div>

          <span className="hidden shrink-0 rounded-full bg-[var(--color-surface-secondary)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-text-muted)] md:inline">
            v{versionNumber}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {presenceNames.length > 0 && (
            <div className="hidden items-center gap-1.5 md:flex" title={`${presenceNames.join(', ')} are editing now`}>
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--color-primary)] opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--color-primary)]" />
              </span>
              <span className="flex -space-x-1.5">
                {presenceNames.slice(0, 3).map((n, i) => (
                  <span
                    key={i}
                    className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-[var(--color-surface)] bg-[var(--color-primary)]/15 text-[10px] font-bold text-[var(--color-primary)]"
                    title={`${n} is editing now…`}
                  >
                    {n.charAt(0).toUpperCase()}
                  </span>
                ))}
              </span>
              <span className="text-[11px] text-[var(--color-text-muted)]">{t('Editing now…')}</span>
            </div>
          )}

          <div className="flex items-center gap-1.5 text-xs">
            {saveStatus === 'saving' && (
              <span className="flex items-center gap-1 text-[var(--color-text-muted)]">
                <Save className="h-3 w-3 animate-pulse" />
                {t('Saving…')}
              </span>
            )}
            {saveStatus === 'saved' && (
              <span className="flex items-center gap-1 text-[var(--color-success)]">
                <CheckCircle className="h-3 w-3" />
                {t('Saved')}
              </span>
            )}
            {saveStatus === 'error' && (
              <span className="flex items-center gap-1 text-[var(--color-danger)]">
                <AlertCircle className="h-3 w-3" />
                {t('Save failed')}
              </span>
            )}
          </div>

          <Button variant="ghost" className="h-9 px-2.5" onClick={() => setAiOpen((v) => !v)} title={t('AI Assistant')}>
            <Sparkles className={`h-4 w-4 ${aiOpen ? 'text-[var(--color-primary)]' : ''}`} />
          </Button>

          <Button variant="ghost" className="h-9 px-2.5" onClick={handleShare} loading={shareLoading} title={t('Share')}>
            <Link2 className="h-4 w-4" />
          </Button>

          <div className="relative">
            <Button variant="ghost" className="h-9 px-2.5" onClick={() => setExportOpen((v) => !v)} title={t('Export')}>
              <FileDown className="h-4 w-4" />
            </Button>
            {exportOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setExportOpen(false)} />
                <div className="absolute right-0 top-full z-40 mt-2 w-52 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-1.5 shadow-[var(--shadow-xl)]">
                  <ExportItem icon={FileText} label={t('Markdown')} onClick={() => { exportMarkdown(); setExportOpen(false) }} />
                  <ExportItem icon={FileCode2} label={t('HTML')} onClick={() => { exportHtml(); setExportOpen(false) }} />
                  <ExportItem icon={FileType2} label={t('Word (.doc)')} onClick={() => { exportWord(); setExportOpen(false) }} />
                  <ExportItem icon={Printer} label={t('Print / PDF')} onClick={() => { exportPrint(); setExportOpen(false) }} />
                  <div className="my-1 h-px bg-[var(--color-border)]" />
                  <ExportItem icon={LayoutTemplate} label={t('Save as template')} onClick={() => { setExportOpen(false); setTemplateModal(true) }} />
                </div>
              </>
            )}
          </div>

          <button
            onClick={() => {
              if (window.innerWidth < 768) setMobileSidebar(true)
              else setSidebarOpen((v) => !v)
            }}
            aria-label={t('Details panel')}
            className={`hidden cursor-pointer p-2 rounded-[var(--radius-sm)] transition-colors sm:block ${
              sidebarOpen
                ? 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
                : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]'
            }`}
          >
            <PanelRight className="h-4 w-4" />
          </button>

          <Button variant="secondary" className="h-9" loading={saving} onClick={handleSaveDraft}>
            <Save className="h-4 w-4" />
            {t('Save Draft')}
          </Button>
          <Button variant="primary" className="h-9" loading={savingNow} onClick={handleSave}>
            {t('Save')}
          </Button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <main className="relative flex-1 overflow-y-auto scrollbar-thin">
          {versionView && (
            <div className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-[var(--color-primary)]/30 bg-[var(--color-primary)]/10 px-4 py-2.5 backdrop-blur sm:px-6">
              <p className="flex items-center gap-2 text-[13px] font-medium text-[var(--color-primary)]">
                <Eye className="h-4 w-4" />
                {t('You are viewing version')} {versionView.version} — {formatRelativeTime(versionView.created_at)}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  className="h-8 px-3 text-xs"
                  onClick={() => setVersionView(null)}
                >
                  {t('Back to current version')}
                </Button>
                <Button
                  variant="primary"
                  className="h-8 px-3 text-xs"
                  loading={restoringId === versionView.id}
                  onClick={() => handleRestore(versionView)}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {t('Restore this version')}
                </Button>
              </div>
            </div>
          )}

          <div className="mx-auto w-full max-w-[860px] px-6 py-10 sm:px-10">
            <StrategyEditor
              key={versionView ? `v-${versionView.id}` : `live-${strategyId}`}
              workspaceId={workspaceId}
              initialContent={versionView ? versionView.content : strategy.content}
              readOnly={Boolean(versionView)}
              onDocChange={handleDocChange}
              onStatsChange={handleStatsChange}
              onEditorReady={handleEditorReady}
              onSelectionChange={handleSelectionChange}
            />
          </div>

          {selection && !commentDraft && !versionView && (
            <button
              onClick={() => setCommentDraft({ text: '' })}
              className="fixed z-40 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[var(--color-primary)] text-white shadow-[var(--shadow-lg)] transition-transform hover:scale-110"
              style={{ top: Math.max(8, selection.rect.top - 46), left: Math.min(selection.rect.left, window.innerWidth - 48) }}
              title={t('Add comment')}
            >
              <MessageSquare className="h-4 w-4" />
            </button>
          )}

          {commentDraft && selection && (
            <div
              className="fixed z-40 w-80 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3 shadow-[var(--shadow-xl)]"
              style={{
                top: Math.max(8, selection.rect.top - 130),
                left: Math.min(selection.rect.left, window.innerWidth - 330),
              }}
            >
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-semibold text-[var(--color-text-primary)]">{t('Add comment')}</p>
                <button onClick={() => setCommentDraft(null)} className="cursor-pointer text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]" aria-label={t('Close')}>
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="mb-2 max-h-16 overflow-y-auto rounded-[var(--radius-sm)] bg-[var(--color-surface-secondary)] px-2.5 py-2 text-xs leading-relaxed text-[var(--color-text-muted)]">
                «{selection.text.slice(0, 160)}{selection.text.length > 160 ? '…' : ''}»
              </p>
              <textarea
                value={commentDraft.text}
                onChange={(e) => setCommentDraft({ text: e.target.value })}
                placeholder={t('Write your comment…')}
                autoFocus
                rows={3}
                className="w-full resize-none rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
              />
              <div className="mt-2 flex justify-end">
                <Button
                  variant="primary"
                  className="h-8 px-3 text-xs"
                  loading={commentingId !== null}
                  disabled={!commentDraft.text.trim()}
                  onClick={() => handleAddComment(commentDraft.text.trim())}
                >
                  {t('Add')}
                </Button>
              </div>
            </div>
          )}

          {aiOpen && (
            <div className="fixed bottom-4 right-4 z-50 h-[520px] w-[340px] max-w-[calc(100vw-2rem)]">
              <AiAssistantPanel
                text={aiText}
                meta={meta}
                onClose={() => setAiOpen(false)}
                onInsert={handleAiInsert}
              />
            </div>
          )}
        </main>

        {sidebarOpen && (
          <aside className="hidden w-[330px] shrink-0 overflow-y-auto border-l border-[var(--color-border)] p-5 scrollbar-thin md:block">
            {sidebar}
          </aside>
        )}
      </div>

      {mobileSidebar && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setMobileSidebar(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-3xl border-t border-[var(--color-border)] bg-[var(--color-surface)] p-5 pb-8 scrollbar-thin">
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[var(--color-border)]" />
            {sidebar}
          </div>
        </div>
      )}

      {compare && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setCompare(null)} />
          <div className="relative flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-xl)]">
            <div className="flex shrink-0 items-center justify-between border-b border-[var(--color-border)] px-5 py-3.5">
              <p className="text-sm font-semibold text-[var(--color-text-primary)]">{t('Compare versions')}</p>
              <button onClick={() => setCompare(null)} className="cursor-pointer rounded-[var(--radius-sm)] p-1 text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)]" aria-label={t('Close')}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-2">
              <div className="min-h-0 overflow-y-auto border-b border-[var(--color-border)] p-5 scrollbar-thin md:border-b-0 md:border-r">
                <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">{t('Current version')}</p>
                <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-[var(--color-text-secondary)]">{extractText(compare.current) || 'No content'}</p>
              </div>
              <div className="min-h-0 overflow-y-auto p-5 scrollbar-thin">
                <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-primary)]">{t('Version')} {compare.other.version} — {formatRelativeTime(compare.other.created_at)}</p>
                <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-[var(--color-text-secondary)]">{extractText(compare.other.content) || 'No content'}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {shareUrl !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShareUrl(null)} />
          <div className="relative w-full max-w-md rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-xl)]">
            <div className="mb-4 flex items-center justify-between">
              <p className="flex items-center gap-2 text-sm font-semibold text-[var(--color-text-primary)]">
                <Share2 className="h-4 w-4 text-[var(--color-primary)]" />
                {t('Share strategy')}
              </p>
              <button onClick={() => setShareUrl(null)} className="cursor-pointer rounded-[var(--radius-sm)] p-1 text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)]" aria-label={t('Close')}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mb-3 text-[13px] leading-relaxed text-[var(--color-text-secondary)]">
              {t('Public read-only link — anyone with the link can view the strategy without signing in.')}
            </p>
            <div className="flex items-center gap-2">
              <input
                readOnly
                value={shareUrl}
                onFocus={(e) => e.target.select()}
                className="h-10 min-w-0 flex-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-xs text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
              />
              <Button
                variant="primary"
                className="h-10"
                onClick={async () => {
                  await navigator.clipboard.writeText(shareUrl)
                  toast('success', t('Link copied'))
                }}
              >
                <Copy className="h-4 w-4" />
                {t('Copy')}
              </Button>
            </div>
            <a
              href={shareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] px-4 py-2 text-sm font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]"
            >
              <ExternalLink className="h-4 w-4" />
              {t('Open preview')}
            </a>
            <button
              onClick={handleRevokeShare}
              disabled={shareLoading}
              className="mt-4 flex cursor-pointer items-center gap-1 text-xs font-medium text-[var(--color-danger)] hover:underline disabled:opacity-50"
            >
              <X className="h-3.5 w-3.5" />
              {t('Revoke sharing')}
            </button>
          </div>
        </div>
      )}

      {templateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setTemplateModal(false)} />
          <div className="relative w-full max-w-md rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-xl)]">
            <div className="mb-4 flex items-center justify-between">
              <p className="flex items-center gap-2 text-sm font-semibold text-[var(--color-text-primary)]">
                <LayoutTemplate className="h-4 w-4 text-[var(--color-primary)]" />
                {t('Save strategy as template')}
              </p>
              <button onClick={() => setTemplateModal(false)} className="cursor-pointer rounded-[var(--radius-sm)] p-1 text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)]" aria-label={t('Close')}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--color-text-secondary)]">{t('Template name')}</label>
            <input
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
              placeholder={title || 'Template name'}
              autoFocus
              className="mb-4 h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
            />
            <label className="mb-1.5 block text-sm font-medium text-[var(--color-text-secondary)]">{t('Category')}</label>
            <select
              value={templateCategory}
              onChange={(e) => setTemplateCategory(e.target.value)}
              className="mb-5 h-11 w-full cursor-pointer rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
            >
              {Object.entries(TEMPLATE_CATEGORY_LABELS).map(([key, label]) => (
                <option key={key} value={key}>{t(label)}</option>
              ))}
            </select>
            <Button variant="primary" className="w-full h-11" loading={templateCreating} onClick={handleSaveTemplate} disabled={!templateName.trim()}>
              <LayoutTemplate className="h-4 w-4" />
              {t('Save as template')}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

function extractText(doc: Record<string, unknown> | null): string {
  if (!doc) return ''
  const parts: string[] = []
  const walk = (node: Record<string, unknown>) => {
    if (node.type === 'text') {
      parts.push(String(node.text ?? ''))
      return
    }
    if (node.type === 'paragraph' || node.type === 'heading') parts.push('\n\n')
    const children = (node.content as Record<string, unknown>[] | undefined) ?? []
    children.forEach(walk)
  }
  walk(doc)
  return parts.join('').replace(/\n{3,}/g, '\n\n').trim()
}

function downloadFile(name: string, content: string, type: string) {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}

function ExportItem({
  icon: Icon, label, onClick,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className="flex w-full cursor-pointer items-center gap-2.5 rounded-[var(--radius-sm)] px-2.5 py-2 text-left text-[13px] font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
    >
      <Icon className="h-4 w-4 text-[var(--color-text-muted)]" />
      {label}
    </button>
  )
}
