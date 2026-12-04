'use client'

import { useRef, useState } from 'react'
import {
  User, CalendarDays, Clock, Tag, FileText, BookOpen,
  History, RotateCcw, Eye, GitCompare, MessageSquare, Check, Plus, X,
  Building2, Megaphone, Users, Radio, Volume2,
  Languages, Loader2, ImagePlus, Trash2, Send, ChevronDown, ChevronUp,
} from 'lucide-react'
import type { Strategy, StrategyComment, StrategyVersion } from '@/types'
import { useToast } from '@/components/ui/Toast'
import { uploadToCloudinary } from '@/lib/cloudinary'
import { useI18n } from '@/components/I18nProvider'
import { fmtDate } from '@/lib/format-localized'


export type StrategyMeta = {
  brand_name: string
  industry: string
  logo_url: string
  target_audience: string
  primary_persona: string
  pain_points: string
  goals_text: string
  campaign: string
  objective: string
  kpis: string
  duration: string
  channels: string[]
  tone_of_voice: string
  brand_personality: string
  writing_style: string
  language: string
}

export const DEFAULT_META: StrategyMeta = {
  brand_name: '',
  industry: '',
  logo_url: '',
  target_audience: '',
  primary_persona: '',
  pain_points: '',
  goals_text: '',
  campaign: '',
  objective: '',
  kpis: '',
  duration: '',
  channels: [],
  tone_of_voice: '',
  brand_personality: '',
  writing_style: '',
  language: 'mixed',
}

export function metaFromStrategy(s: Strategy | null): StrategyMeta {
  if (!s) return DEFAULT_META
  return {
    brand_name: s.brand_name ?? '',
    industry: s.industry ?? '',
    logo_url: s.logo_url ?? '',
    target_audience: s.target_audience ?? '',
    primary_persona: s.primary_persona ?? '',
    pain_points: s.pain_points ?? '',
    goals_text: s.goals_text ?? '',
    campaign: s.campaign ?? '',
    objective: s.objective ?? '',
    kpis: s.kpis ?? '',
    duration: s.duration ?? '',
    channels: s.channels ?? [],
    tone_of_voice: s.tone_of_voice ?? '',
    brand_personality: s.brand_personality ?? '',
    writing_style: s.writing_style ?? '',
    language: s.language ?? 'mixed',
  }
}

const CHANNEL_OPTIONS = ['Facebook', 'Instagram', 'LinkedIn', 'TikTok', 'Twitter', 'Website']
const LANGUAGE_OPTIONS = ['arabic', 'english', 'mixed']
const LANGUAGE_LABELS: Record<string, string> = { arabic: 'Arabic', english: 'English', mixed: 'Mixed' }

const statusPill: Record<string, string> = {
  draft: 'bg-[var(--color-warning)]/10 text-[var(--color-warning)]',
  published: 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]',
  archived: 'bg-[var(--color-text-muted)]/10 text-[var(--color-text-muted)]',
}

export function formatRelativeTime(iso: string | null, t: (s: string, vars?: Record<string, string | number>) => string): string {
  if (!iso) return '—'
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

function formatDateTime(iso: string | null) {
  if (!iso) return '—'
  return fmtDate(new Date(iso), { month: 'short', day: 'numeric', time: true })
}

export function BrandLogoUploader({
  value,
  onChange,
}: {
  value: string
  onChange: (url: string) => void
}) {
  const { t } = useI18n()
  const { toast } = useToast()
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [dragOver, setDragOver] = useState(false)

  const handleFile = async (file: File) => {
    if (!file) return
    const allowed = ['image/png', 'image/jpeg', 'image/svg+xml']
    if (!allowed.includes(file.type)) {
      toast('error', t('Unsupported file type. Allowed: PNG, JPG, SVG.'))
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      toast('error', t('Logo must be under 10MB.'))
      return
    }
    setUploading(true)
    try {
      const res = await uploadToCloudinary(file, 'strategy')
      onChange(res.url)
    } catch (err) {
      toast('error', err instanceof Error ? err.message : t('Upload failed'))
    } finally {
      setUploading(false)
    }
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/svg+xml"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) handleFile(file)
          e.target.value = ''
        }}
      />
      <div
        role="button"
        tabIndex={0}
        onClick={() => !uploading && inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            if (!uploading) inputRef.current?.click()
          }
        }}
        onDragOver={(e) => {
          e.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragOver(false)
          const file = e.dataTransfer.files?.[0]
          if (file) handleFile(file)
        }}
        className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[var(--radius-md)] border border-dashed px-3 py-5 text-center transition-colors ${
          dragOver
            ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/5'
            : 'border-[var(--color-border)] hover:border-[var(--color-primary)] hover:bg-[var(--color-surface-secondary)]'
        }`}
      >
        {uploading ? (
          <Loader2 className="h-8 w-8 animate-spin text-[var(--color-primary)]" />
        ) : value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt={t('Brand logo')} className="h-12 w-12 rounded-[var(--radius-md)] object-cover" />
        ) : (
          <ImagePlus className="h-8 w-8 text-[var(--color-text-muted)]" />
        )}
        <p className="text-xs font-medium text-[var(--color-text-secondary)]">
          {value ? t('Replace logo') : t('Upload logo')}
        </p>
        <p className="text-[10px] text-[var(--color-text-muted)]">{t('PNG, JPG or SVG · Drag & drop or click')}</p>
        {value && (
          <span
            role="button"
            tabIndex={0}
            onClick={(e) => {
              e.stopPropagation()
              onChange('')
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.stopPropagation()
                onChange('')
              }
            }}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--color-danger)] hover:underline"
          >
            <Trash2 className="h-3 w-3" />
            {t('Remove')}
          </span>
        )}
      </div>
    </div>
  )
}

interface MetaSidebarProps {
  meta: StrategyMeta
  onMetaChange: (patch: Partial<StrategyMeta>) => void
  status: string
  onStatusChange: (status: 'draft' | 'archived') => void
  statusSaving: boolean
  tags: string[]
  onAddTag: (tag: string) => void
  onRemoveTag: (tag: string) => void
  stats: { words: number; characters: number }
  versionNumber: number
  createdAt: string | null
  updatedAt: string | null
  ownerName: string
  versions: StrategyVersion[]
  onViewVersion: (v: StrategyVersion) => void
  onRestoreVersion: (v: StrategyVersion) => void
  onCompareVersion: (v: StrategyVersion) => void
  restoringId: string | null
  comments: StrategyComment[]
  onAddComment: (text: string, parentId?: string | null) => Promise<void>
  onResolveComment: (id: string, resolved: boolean) => Promise<void>
  onDeleteComment: (id: string) => Promise<void>
  commentingId: string | null
}

export function StrategyMetaSidebar({
  meta, onMetaChange, status, onStatusChange, statusSaving, tags, onAddTag, onRemoveTag,
  stats, versionNumber, createdAt, updatedAt, ownerName,
  versions, onViewVersion, onRestoreVersion, onCompareVersion, restoringId,
  comments, onAddComment, onResolveComment, onDeleteComment, commentingId,
}: MetaSidebarProps) {
  const { t } = useI18n()
  const [tagInput, setTagInput] = useState('')
  const [historyOpen, setHistoryOpen] = useState(true)
  const [commentsOpen, setCommentsOpen] = useState(true)
  const [replyTo, setReplyTo] = useState<string | null>(null)
  const [replyText, setReplyText] = useState('')

  const readingTime = Math.max(1, Math.round(stats.words / 200))

  const addTag = () => {
    const t = tagInput.trim()
    if (!t) return
    onAddTag(t)
    setTagInput('')
  }

  const topLevel = comments.filter((c) => !c.parent_id)
  const repliesOf = (id: string) => comments.filter((c) => c.parent_id === id)

  return (
    <div className="space-y-4">
      <div>
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">{t('Status')}</p>
        <div className="grid grid-cols-2 gap-1.5">
          {(['draft', 'archived'] as const).map((s) => (
            <button
              key={s}
              disabled={statusSaving}
              onClick={() => onStatusChange(s)}
              className={`cursor-pointer rounded-[var(--radius-md)] border px-2 py-1.5 text-xs font-medium capitalize transition-colors disabled:opacity-50 ${
                status === s
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
                  : 'border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]'
              }`}
            >
                {s === 'draft' ? t('Draft') : t('Archived')}
            </button>
          ))}
        </div>
      </div>

      <SectionCard icon={Building2} title={t('Brand')}>
        <BrandLogoUploader value={meta.logo_url} onChange={(url) => onMetaChange({ logo_url: url })} />
        <MetaInput label={t('Brand name')} value={meta.brand_name} onChange={(v) => onMetaChange({ brand_name: v })} placeholder={t('e.g. Nike')} />
        <MetaInput label={t('Industry')} value={meta.industry} onChange={(v) => onMetaChange({ industry: v })} placeholder={t('e.g. Sportswear')} />
      </SectionCard>

      <SectionCard icon={Users} title={t('Audience')}>
        <MetaInput label={t('Target audience')} value={meta.target_audience} onChange={(v) => onMetaChange({ target_audience: v })} placeholder={t('Who are they? Where do they live?')} />
        <MetaInput label={t('Persona')} value={meta.primary_persona} onChange={(v) => onMetaChange({ primary_persona: v })} placeholder={t('Describe the ideal customer')} />
        <MetaInput label={t('Pain points')} value={meta.pain_points} onChange={(v) => onMetaChange({ pain_points: v })} placeholder={t('What problems do they face?')} />
        <MetaInput label={t('Goals')} value={meta.goals_text} onChange={(v) => onMetaChange({ goals_text: v })} placeholder={t('What does the audience want?')} />
      </SectionCard>

      <SectionCard icon={Megaphone} title={t('Campaign')}>
        <MetaInput label={t('Campaign name')} value={meta.campaign} onChange={(v) => onMetaChange({ campaign: v })} placeholder={t('e.g. Q4 Launch')} />
        <MetaInput label={t('Objective')} value={meta.objective} onChange={(v) => onMetaChange({ objective: v })} placeholder={t('Main goal of this strategy')} />
        <MetaInput label={t('KPIs')} value={meta.kpis} onChange={(v) => onMetaChange({ kpis: v })} placeholder={t('e.g. Engagement rate, leads')} />
        <MetaInput label={t('Duration')} value={meta.duration} onChange={(v) => onMetaChange({ duration: v })} placeholder={t('e.g. 90 days')} />
      </SectionCard>

      <SectionCard icon={Radio} title={t('Channels')}>
        <div className="flex flex-wrap gap-1.5">
          {CHANNEL_OPTIONS.map((c) => {
            const on = meta.channels.includes(c)
            return (
              <button
                key={c}
                onClick={() =>
                  onMetaChange({ channels: on ? meta.channels.filter((x) => x !== c) : [...meta.channels, c] })
                }
                className={`cursor-pointer rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                  on
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
                    : 'border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]'
                }`}
              >
                {c}
              </button>
            )
          })}
        </div>
      </SectionCard>

      <SectionCard icon={Volume2} title={t('Tone')}>
        <MetaInput label={t('Voice')} value={meta.tone_of_voice} onChange={(v) => onMetaChange({ tone_of_voice: v })} placeholder={t('Friendly? Professional?')} />
        <MetaInput label={t('Personality')} value={meta.brand_personality} onChange={(v) => onMetaChange({ brand_personality: v })} placeholder={t('Describe it as a person')} />
        <MetaInput label={t('Writing style')} value={meta.writing_style} onChange={(v) => onMetaChange({ writing_style: v })} placeholder={t('e.g. Short sentences, no jargon')} />
      </SectionCard>

      <SectionCard icon={Languages} title={t('Document')}>
        <div className="grid grid-cols-3 gap-1.5">
          {LANGUAGE_OPTIONS.map((l) => (
            <button
              key={l}
              onClick={() => onMetaChange({ language: l })}
              className={`cursor-pointer rounded-[var(--radius-md)] border px-2 py-1.5 text-xs font-medium transition-colors ${
                meta.language === l
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
                  : 'border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]'
              }`}
            >
                 {t(LANGUAGE_LABELS[l])}
            </button>
          ))}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
              <Tag className="h-3.5 w-3.5" />
              {t('Tags')}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {tags.map((t) => (
              <span
                key={t}
                className="inline-flex items-center gap-1 rounded-full bg-[var(--color-primary)]/10 px-2.5 py-0.5 text-xs font-medium text-[var(--color-primary)]"
              >
                {t}
                <button onClick={() => onRemoveTag(t)} className="cursor-pointer hover:opacity-70" aria-label={`Remove tag ${t}`}>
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
                placeholder={t('Add tag')}
                className="w-16 bg-transparent text-xs text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none"
              />
              <button onClick={addTag} className="cursor-pointer text-[var(--color-text-muted)] hover:text-[var(--color-primary)]" aria-label={t('Add tag')}>
                <Plus className="h-3 w-3" />
              </button>
            </span>
          </div>
        </div>
      </SectionCard>

      <div className="flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-2.5">
        <span className="flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
          <FileText className="h-3.5 w-3.5" />
          {t('Words')}
        </span>
        <span className="text-[13px] font-medium text-[var(--color-text-primary)]">{stats.words}</span>
      </div>

      <div className="flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-2.5">
        <span className="flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
          <BookOpen className="h-3.5 w-3.5" />
          {t('Reading time')}
        </span>
        <span className="text-[13px] font-medium text-[var(--color-text-primary)]">{readingTime} {t('min')}</span>
      </div>

      <div className="space-y-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] p-3">
        <Row icon={User} label={t('Owner')}>
          <span className="text-[13px] font-medium text-[var(--color-text-primary)]">{ownerName || t('Owner')}</span>
        </Row>
        <Row icon={CalendarDays} label={t('Created')}>
          <span className="text-[13px] text-[var(--color-text-secondary)]">{formatDateTime(createdAt)}</span>
        </Row>
        <Row icon={Clock} label={t('Last edited')}>
          <span className="text-[13px] text-[var(--color-text-secondary)]">{formatRelativeTime(updatedAt, t)}</span>
        </Row>
        <Row icon={History} label={t('Version')}>
          <span className="text-[13px] font-semibold text-[var(--color-primary)]">v{versionNumber}</span>
        </Row>
      </div>

      <div>
        <button
          onClick={() => setHistoryOpen((v) => !v)}
          className="flex w-full cursor-pointer items-center justify-between py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)] hover:text-[var(--color-text-secondary)]"
        >
          <span className="flex items-center gap-1.5">
            <History className="h-3.5 w-3.5" />
            {t('Version history')}
          </span>
          {historyOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
        {historyOpen && (
          versions.length === 0 ? (
            <p className="text-xs text-[var(--color-text-muted)]">{t('Versions are created when you save or edit.')}</p>
          ) : (
            <div className="mt-2 space-y-2">
              {versions.slice(0, 20).map((v) => (
                <div key={v.id} className="rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-2.5">
                  <div className="flex items-center justify-between">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-text-primary)]">
                        {t('Version')} {v.version}
                        <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${statusPill[v.status] || statusPill.draft}`}>
                          {v.status === 'published' ? t('Published') : t('Draft')}
                        </span>
                      </p>
                      <p className="truncate text-[11px] text-[var(--color-text-muted)]">{formatDateTime(v.created_at)}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-0.5">
                      <IconButton title={t('View')} onClick={() => onViewVersion(v)}>
                        <Eye className="h-3.5 w-3.5" />
                      </IconButton>
                      <IconButton title={t('Compare')} onClick={() => onCompareVersion(v)}>
                        <GitCompare className="h-3.5 w-3.5" />
                      </IconButton>
                      <IconButton
                        title={t('Restore')}
                        loading={restoringId === v.id}
                        onClick={() => onRestoreVersion(v)}
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </IconButton>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        )}
      </div>

      <div>
        <button
          onClick={() => setCommentsOpen((v) => !v)}
          className="flex w-full cursor-pointer items-center justify-between py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)] hover:text-[var(--color-text-secondary)]"
        >
          <span className="flex items-center gap-1.5">
            <MessageSquare className="h-3.5 w-3.5" />
            {t('Comments (')}{comments.filter((c) => !c.parent_id).length})
          </span>
          {commentsOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
        {commentsOpen && (
          <div className="mt-2 space-y-3">
            <p className="rounded-[var(--radius-md)] border border-dashed border-[var(--color-border)] p-2.5 text-xs text-[var(--color-text-muted)]">
              {t('Select text in the document, then press the comment button to add it here.')}
            </p>
            {topLevel.length === 0 && <p className="text-xs text-[var(--color-text-muted)]">{t('No comments yet.')}</p>}
            {topLevel.map((c) => (
              <div key={c.id} className={`rounded-[var(--radius-md)] border border-[var(--color-border)] p-3 ${c.resolved_at ? 'opacity-55' : ''}`}>
                <div className="mb-1.5 flex items-center justify-between">
                  <p className="text-[13px] font-medium text-[var(--color-text-primary)]">
                    {ownerName || 'Owner'}
                    {c.resolved_at && <span className="ms-1.5 text-[10px] font-semibold text-[var(--color-success)]">{t('Resolved')}</span>}
                  </p>
                  <div className="flex items-center gap-0.5">
                    {!c.resolved_at && (
                      <IconButton title={t('Resolve comment')} onClick={() => onResolveComment(c.id, true)}>
                        <Check className="h-3.5 w-3.5" />
                      </IconButton>
                    )}
                    <IconButton title={t('Delete')} onClick={() => onDeleteComment(c.id)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </IconButton>
                  </div>
                </div>
                <p className="text-[13px] leading-relaxed text-[var(--color-text-secondary)]">{c.text}</p>
                {c.selection && (
                  <p className="mt-1.5 rounded-[var(--radius-sm)] bg-[var(--color-surface-secondary)] px-2 py-1 text-[11px] text-[var(--color-text-muted)] line-clamp-2">
                    «{String((c.selection as { text?: string }).text ?? '')}»
                  </p>
                )}
                <div className="mt-1.5 flex items-center gap-2">
                  <span className="text-[10px] text-[var(--color-text-muted)]">{formatRelativeTime(c.created_at, t)}</span>
                  <button
                    onClick={() => {
                      setReplyTo(replyTo === c.id ? null : c.id)
                      setReplyText('')
                    }}
                    className="cursor-pointer text-[11px] font-medium text-[var(--color-primary)] hover:underline"
                  >
                    {t('Reply')}
                  </button>
                </div>

                {repliesOf(c.id).map((r) => (
                  <div key={r.id} className="mt-2 rounded-[var(--radius-sm)] bg-[var(--color-surface-secondary)] p-2.5">
                    <p className="text-[12px] leading-relaxed text-[var(--color-text-secondary)]">{r.text}</p>
                    <div className="mt-1 flex items-center justify-between">
                      <span className="text-[10px] text-[var(--color-text-muted)]">{formatRelativeTime(r.created_at, t)}</span>
                      <IconButton title={t('Delete')} onClick={() => onDeleteComment(r.id)}>
                        <Trash2 className="h-3 w-3" />
                      </IconButton>
                    </div>
                  </div>
                ))}

                {replyTo === c.id && (
                  <div className="mt-2 flex items-center gap-2">
                    <input
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && replyText.trim()) {
                          onAddComment(replyText.trim(), c.id)
                          setReplyText('')
                          setReplyTo(null)
                        }
                      }}
                      placeholder={t('Write a reply…')}
                      autoFocus
                      className="h-8 min-w-0 flex-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 text-xs text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                    />
                    <button
                      onClick={() => {
                        if (replyText.trim()) {
                          onAddComment(replyText.trim(), c.id)
                          setReplyText('')
                          setReplyTo(null)
                        }
                      }}
                      className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-white hover:opacity-90 disabled:opacity-50"
                      disabled={!replyText.trim() || commentingId !== null}
                      aria-label={t('Send reply')}
                    >
                      {commentingId ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function SectionCard({
  icon: Icon, title, children,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5">
      <p className="mb-3 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
        <Icon className="h-3.5 w-3.5" />
        {title}
      </p>
      <div className="space-y-3">{children}</div>
    </div>
  )
}

function MetaInput({
  label, value, onChange, placeholder,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
}) {
  return (
    <div>
      <label className="mb-1 flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
        {label}
      </label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-9 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 text-[13px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20 transition-colors"
      />
    </div>
  )
}

function Row({
  icon: Icon, label, children,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="flex shrink-0 items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </span>
      <span className="min-w-0 truncate text-left">{children}</span>
    </div>
  )
}

function IconButton({
  title, onClick, children, loading,
}: {
  title: string
  onClick: () => void
  children: React.ReactNode
  loading?: boolean
}) {
  return (
    <button
      title={title}
      aria-label={title}
      onClick={onClick}
      disabled={loading}
      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] disabled:opacity-50 transition-colors"
    >
      {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : children}
    </button>
  )
}
