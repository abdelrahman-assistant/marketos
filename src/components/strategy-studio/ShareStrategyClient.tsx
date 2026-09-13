'use client'

import { useMemo, useState, useCallback } from 'react'
import { useTheme } from 'next-themes'
import dynamic from 'next/dynamic'
import {
  Sparkles, ArrowRight, Clock, FileText, BookOpen, History, CheckCircle,
  Users, Radio, LayoutTemplate, CalendarDays,
  Sparkle, Loader2, Moon, Sun, Link2, Check,
} from 'lucide-react'
import type { Strategy, StrategyVersion } from '@/types'
import { formatRelativeTime } from './StrategyMetaSidebar'
import { useI18n, tStatic } from '@/components/I18nProvider'
import { useToast } from '@/components/ui/Toast'


const StrategyEditor = dynamic(() => import('./StrategyEditor').then((m) => m.StrategyEditor), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center py-24 text-sm text-[var(--color-text-muted)]">
      <Loader2 className="me-2 h-4 w-4 animate-spin" />
      {tStatic('Loading document…')}
    </div>
  ),
})

interface ShareStrategyClientProps {
  slug: string
  strategy: Strategy
  workspace: { name: string; logo_url: string | null; brand_name: string | null }
  authorName: string | null
  versionCount: number
  versions: StrategyVersion[]
  platformName: string
  registerUrl: string
}

type Tab = 'overview' | 'document' | 'versions'

interface HeadingItem {
  level: number
  text: string
}

function collectHeadings(doc: Record<string, unknown> | null): HeadingItem[] {
  if (!doc) return []
  const out: HeadingItem[] = []
  const walk = (node: Record<string, unknown>) => {
    if (node.type === 'heading') {
      const text = (node.content as Record<string, unknown>[] | undefined)
        ?.filter((c) => c.type === 'text')
        .map((c) => String(c.text ?? ''))
        .join('')
        .trim()
      if (text) out.push({ level: Number((node.attrs as { level?: number })?.level ?? 2), text })
    }
    const children = (node.content as Record<string, unknown>[] | undefined) ?? []
    children.forEach(walk)
  }
  walk(doc)
  return out
}

function extractText(doc: Record<string, unknown> | null): string {
  if (!doc) return ''
  const parts: string[] = []
  const walk = (node: Record<string, unknown>) => {
    if (node.type === 'text') {
      parts.push(String(node.text ?? ''))
      return
    }
    if (node.type === 'paragraph' || node.type === 'heading') parts.push('\n')
    const children = (node.content as Record<string, unknown>[] | undefined) ?? []
    children.forEach(walk)
  }
  walk(doc)
  return parts.join(' ').replace(/\s+/g, ' ').trim()
}

export function ShareStrategyClient({
  strategy,
  workspace,
  authorName,
  versionCount,
  versions,
  platformName,
  registerUrl,
}: ShareStrategyClientProps) {
  const { t, lang, setLang } = useI18n()
  const { theme, setTheme } = useTheme()
  const { toast } = useToast()
  const [tab, setTab] = useState<Tab>('document')
  const [viewVersion, setViewVersion] = useState<StrategyVersion | null>(null)
  const [copied, setCopied] = useState(false)

  const handleCopyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      toast('success', t('Link copied!'))
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast('error', t('Failed to copy'))
    }
  }, [t, toast])

  const docText = useMemo(() => extractText(strategy.content), [strategy.content])
  const wordCount = docText ? docText.split(/\s+/).length : 0
  const readingTime = Math.max(1, Math.round(wordCount / 200))
  const headings = useMemo(() => collectHeadings(strategy.content), [strategy.content])
  const updatedAt = strategy.updated_at
  const brandName = workspace.brand_name || workspace.name
  const heroLogo = strategy.logo_url || workspace.logo_url

  const statusLabel =
    strategy.status === 'published' ? t('Published') : strategy.status === 'archived' ? t('Archived') : t('Draft')

  const scrollToHeading = (text: string) => {
    const container = document.querySelector('[data-share-doc]')
    if (!container) return
    const nodes = container.querySelectorAll('h1, h2, h3')
    for (const node of Array.from(nodes)) {
      const t = (node.textContent ?? '').trim()
      if (t === text || t.includes(text)) {
        node.scrollIntoView({ behavior: 'smooth', block: 'start' })
        return
      }
    }
  }

  return (
    <div className="min-h-screen pb-24">
      <header className="sticky top-0 z-40 border-b border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            {workspace.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={workspace.logo_url} alt={brandName} className="h-9 w-9 rounded-[var(--radius-md)] object-cover" />
            ) : (
              <span className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-primary)]/60 text-sm font-bold text-white">
                {brandName.charAt(0)}
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[var(--color-text-primary)]">{brandName}</p>
              <p className="truncate text-xs text-[var(--color-text-muted)]">{t('Marketing strategy')}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              onClick={handleCopyLink}
              aria-label={t('Copy share link')}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-surface-secondary)] transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{t('Link copied!')}</span>
                </>
              ) : (
                <>
                  <Link2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{t('Copy link')}</span>
                </>
              )}
            </button>

            <button
              onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
              className="flex h-9 items-center justify-center px-2.5 rounded-[var(--radius-md)] border border-[var(--color-border)] text-xs font-semibold text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] transition-colors cursor-pointer"
            >
              {lang === 'ar' ? 'English' : 'عربي'}
            </button>

            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-secondary)]"
              aria-label={theme === 'dark' ? t('Switch to light mode') : t('Switch to dark mode')}
              title={theme === 'dark' ? t('Switch to light mode') : t('Switch to dark mode')}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <a
              href={registerUrl}
              className="hidden items-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-white shadow-sm transition-all hover:shadow-md hover:opacity-90 sm:flex"
            >
              <Sparkles className="h-4 w-4" />
              {t('Start free')}
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <section className="mb-8 text-center">
          <span className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--color-text-secondary)]">
            <Sparkle className="h-3.5 w-3.5 text-[var(--color-primary)]" />
            {t('Made with')} {platformName}
          </span>
          {heroLogo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={heroLogo}
              alt={strategy.brand_name || brandName}
              className="mx-auto mb-4 h-20 w-20 rounded-[var(--radius-lg)] object-cover shadow-[var(--shadow-md)]"
            />
          ) : (
            <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-[var(--radius-lg)] bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-primary)]/60 text-3xl font-bold text-white shadow-[var(--shadow-md)]">
              {(strategy.brand_name || brandName).charAt(0)}
            </div>
          )}
          <h1 className="mx-auto mb-4 max-w-2xl text-3xl font-bold leading-tight text-[var(--color-text-primary)] sm:text-4xl">
            {strategy.title || t('Strategy')}
          </h1>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-[var(--color-text-muted)]">
            {authorName && (
              <span className="flex items-center gap-1.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--color-primary)]/15 text-[11px] font-bold text-[var(--color-primary)]">
                  {authorName.charAt(0).toUpperCase()}
                </span>
                {authorName}
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <Clock className="h-4 w-4" />
              {t('Updated')} {formatRelativeTime(updatedAt)}
            </span>
            <span className="flex items-center gap-1.5">
              <BookOpen className="h-4 w-4" />
              {readingTime} {t('min read')}
            </span>
            <span className="flex items-center gap-1.5">
              <History className="h-4 w-4" />
              {versionCount} {versionCount === 1 ? t('version') : t('versions')}
            </span>
          </div>
        </section>

        <div className="mb-6 flex justify-center">
          <div className="flex gap-1 rounded-[var(--radius-md)] bg-[var(--color-surface-secondary)] p-1">
            {([
              { id: 'overview', label: t('Overview'), icon: FileText },
              { id: 'document', label: t('Document'), icon: BookOpen },
              { id: 'versions', label: t('Versions'), icon: History },
            ] as const).map((t) => {
              const Icon = t.icon
              const active = tab === t.id
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`flex cursor-pointer items-center gap-1.5 rounded-[var(--radius-sm)] px-4 py-2 text-sm font-medium transition-colors ${
                    active ? 'bg-[var(--color-surface)] text-[var(--color-primary)] shadow-sm' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {t.label}
                </button>
              )
            })}
          </div>
        </div>

        {tab === 'overview' && (
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-sm)]">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">{t('Objective')}</p>
              <p className="text-sm leading-relaxed text-[var(--color-text-secondary)]">
                {strategy.objective || t('Not set')}
              </p>
            </div>
            <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-sm)]">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">{t('Target audience')}</p>
              <p className="text-sm leading-relaxed text-[var(--color-text-secondary)]">
                {strategy.target_audience || t('Not set')}
              </p>
            </div>
            <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-sm)]">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">{t('Tone of voice')}</p>
              <p className="text-sm leading-relaxed text-[var(--color-text-secondary)]">
                {strategy.tone_of_voice || t('Not set')}
              </p>
            </div>

            {strategy.channels.length > 0 && (
              <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-sm)] md:col-span-3">
                <p className="mb-3 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                  <Radio className="h-3.5 w-3.5" />
                  {t('Channels')}
                </p>
                <div className="flex flex-wrap gap-2">
                  {strategy.channels.map((c) => (
                    <span key={c} className="rounded-full bg-[var(--color-primary)]/10 px-3 py-1 text-xs font-medium text-[var(--color-primary)]">
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4 md:col-span-3">
              <StatCard icon={FileText} label={t('Word count')} value={String(wordCount)} />
              <StatCard icon={BookOpen} label={t('Reading time')} value={`${readingTime} min`} />
              <StatCard icon={CheckCircle} label={t('Status')} value={statusLabel} />
              <StatCard icon={History} label={t('Versions')} value={String(versionCount)} />
            </div>

            <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-gradient-to-br from-[var(--color-primary)]/5 to-transparent p-5 shadow-[var(--shadow-sm)] md:col-span-3">
              <p className="mb-3 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                <Users className="h-3.5 w-3.5" />
                {t('About this strategy')}
              </p>
              <div className="grid gap-4 text-sm text-[var(--color-text-secondary)] sm:grid-cols-2">
                <p><span className="font-medium text-[var(--color-text-primary)]">{t('Brand:')}</span> {strategy.brand_name || '—'}</p>
                <p><span className="font-medium text-[var(--color-text-primary)]">{t('Campaign:')}</span> {strategy.campaign || '—'}</p>
                <p><span className="font-medium text-[var(--color-text-primary)]">{t('Content language:')}</span>                   {strategy.language === 'arabic' ? t('Arabic') : strategy.language === 'english' ? t('English') : t('Mixed')}</p>
                <p><span className="font-medium text-[var(--color-text-primary)]">{t('Duration:')}</span> {strategy.duration || '—'}</p>
              </div>
            </div>
          </div>
        )}

        {tab === 'document' && (
          <div className="flex gap-6">
            {headings.length > 0 && (
              <nav className="sticky top-24 hidden w-56 shrink-0 self-start rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 lg:block">
                <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">{t('Document contents')}</p>
                <div className="space-y-1">
                  {headings.map((h, i) => (
                    <button
                      key={i}
                      onClick={() => scrollToHeading(h.text)}
                      style={{ paddingInlineStart: `${(h.level - 1) * 0.75}rem` }}
                      className="block w-full cursor-pointer truncate rounded-[var(--radius-sm)] px-2 py-1.5 text-start text-[13px] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
                    >
                      {h.text}
                    </button>
                  ))}
                </div>
              </nav>
            )}

            <div className="min-w-0 flex-1 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-sm)] sm:p-10">
              {viewVersion && (
                <div className="mb-6 flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/10 px-4 py-2.5">
                  <p className="flex items-center gap-2 text-[13px] font-medium text-[var(--color-primary)]">
                    <History className="h-4 w-4" />
                    {t('Viewing version')} {viewVersion.version} — {formatRelativeTime(viewVersion.created_at)}
                  </p>
                  <button
                    onClick={() => setViewVersion(null)}
                    className="cursor-pointer text-xs font-medium text-[var(--color-primary)] hover:underline"
                  >
                    {t('Back to latest')}
                  </button>
                </div>
              )}
              <div data-share-doc className="strategy-editor">
                <StrategyEditor
                  key={viewVersion ? `v-${viewVersion.id}` : 'live'}
                  initialContent={viewVersion ? viewVersion.content : strategy.content}
                  readOnly
                />
              </div>
            </div>
          </div>
        )}

        {tab === 'versions' && (
          <div className="mx-auto max-w-2xl space-y-2.5">
            {versions.length === 0 ? (
              <p className="py-10 text-center text-sm text-[var(--color-text-muted)]">{t('No versions yet.')}</p>
            ) : (
              versions.map((v) => (
                <button
                  key={v.id}
                  onClick={() => {
                    setViewVersion(v)
                    setTab('document')
                  }}
                  className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3.5 text-start shadow-[var(--shadow-sm)] transition-all hover:border-[var(--color-primary)]/40 hover:shadow-[var(--shadow-md)]"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--color-text-primary)]">
                      {t('Version')} {v.version}
                      <span className={`ms-2 rounded-full px-2 py-0.5 text-[10px] font-semibold ${v.status === 'published' ? 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]' : 'bg-[var(--color-warning)]/10 text-[var(--color-warning)]'}`}>
                        {v.status === 'published' ? t('Published') : t('Draft')}
                      </span>
                    </p>
                    <p className="mt-0.5 truncate text-xs text-[var(--color-text-muted)]">
                      <CalendarDays className="me-1 inline h-3 w-3" />
                      {formatRelativeTime(v.created_at)}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[var(--color-text-muted)]" />
                </button>
              ))
            )}
          </div>
        )}

        {tab === 'document' && headings.length > 0 && (
          <div className="mt-6 text-center lg:hidden">
            <button
              onClick={() => {
                const first = headings[0]
                if (first) scrollToHeading(first.text)
              }}
              className="cursor-pointer text-xs font-medium text-[var(--color-text-muted)] hover:text-[var(--color-primary)]"
            >
              {t('Show table of contents')}
            </button>
          </div>
        )}
      </main>

      <footer className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-[var(--color-text-primary)]">
              <Sparkles className="h-4 w-4 text-[var(--color-primary)]" />
              {t('Write your next strategy with')} {platformName}
            </p>
            <p className="hidden truncate text-xs text-[var(--color-text-muted)] sm:block">
              {t('Ready-made templates, an AI assistant, and one-click sharing.')}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <a
              href={registerUrl}
              className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-all hover:opacity-90"
            >
              {t('Create your own workspace')}
              <ArrowRight className="h-4 w-4" />
            </a>
            <a
              href={registerUrl}
              className="hidden items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] px-4 py-2.5 text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] transition-colors sm:inline-flex"
            >
              <LayoutTemplate className="h-4 w-4" />
              {t('Templates')}
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}

function StatCard({
  icon: Icon, label, value,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string
}) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-sm)]">
      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </p>
      <p className="mt-2 text-xl font-bold text-[var(--color-text-primary)]">{value}</p>
    </div>
  )
}
