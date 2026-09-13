'use client'

import { useState, useCallback, useRef, useMemo } from 'react'
import Link from 'next/link'
import {
  ChevronLeft, ChevronRight, CalendarDays, Calendar as CalendarIcon, Sun, Moon, Sparkles,
  Clock, Image as ImageIcon, ChevronRight as ChevronRightIcon, RefreshCw, AlertTriangle,
  Search, X, Link2, Check, ExternalLink, Layers, Globe, TrendingUp, ListFilter,
  ArrowRight, Eye, CheckCircle2,
} from 'lucide-react'
import { useTheme } from 'next-themes'
import { useMounted } from '@/lib/hooks/useMounted'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import interactionPlugin from '@fullcalendar/interaction'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { PlatformIcon } from '@/components/PlatformIcon'
import { CalendarEventContent } from '@/components/CalendarEventContent'
import { CalendarPostDrawer } from '@/components/CalendarPostDrawer'
import { usePlatformName } from '@/components/PlatformProvider'
import { getPlatformLabel, getPlatformColor } from '@/components/PlatformSelector'
import { useI18n } from '@/components/I18nProvider'
import { contentToEvent, formatTime, isSameDay } from '@/lib/calendar-utils'
import type { Content, Platform } from '@/types'
import type { DatesSetArg } from '@fullcalendar/core'

const VIEWS = ['month', 'week', 'agenda', 'day'] as const
type ViewType = typeof VIEWS[number]

const viewConfig: Record<'month' | 'week', string> = {
  month: 'dayGridMonth',
  week: 'timeGridWeek',
}

/** Merge fetches by id so navigating back/forward never drops already-loaded events. */
function mergeById(prev: Content[], next: Content[]): Content[] {
  const map = new Map<string, Content>()
  for (const c of prev) map.set(c.id, c)
  for (const c of next) map.set(c.id, c)
  return [...map.values()].sort((a, b) => (a.planned_at || '').localeCompare(b.planned_at || ''))
}

const statusMeta: Record<string, { label: string; bg: string; text: string }> = {
  draft: { label: 'Draft', bg: 'bg-[var(--color-warning)]/10', text: 'text-[var(--color-warning)]' },
  in_review: { label: 'In Review', bg: 'bg-[var(--color-info)]/10', text: 'text-[var(--color-info)]' },
  changes_requested: { label: 'Changes Requested', bg: 'bg-[var(--color-danger)]/10', text: 'text-[var(--color-danger)]' },
  approved: { label: 'Approved', bg: 'bg-emerald-500/10', text: 'text-emerald-500' },
  ready: { label: 'Ready', bg: 'bg-[var(--color-primary)]/10', text: 'text-[var(--color-primary)]' },
  scheduled: { label: 'Scheduled', bg: 'bg-[var(--color-primary)]/10', text: 'text-[var(--color-primary)]' },
  published: { label: 'Published', bg: 'bg-emerald-500/10', text: 'text-emerald-500' },
}

interface PublicCalendarClientProps {
  slug: string
  initialContent: Content[]
  /** Date range already covered by the server-rendered initialContent. The client
   *  skips refetching until the user navigates outside this window. */
  initialStart: string
  initialEnd: string
  workspaceName: string
  brandLogoUrl?: string | null
  industry?: string | null
  registerUrl: string
}

export function PublicCalendarClient({
  slug,
  initialContent,
  initialStart,
  initialEnd,
  workspaceName,
  brandLogoUrl,
  industry,
  registerUrl,
}: PublicCalendarClientProps) {
  const { t, lang, setLang, dir } = useI18n()
  const { resolvedTheme, setTheme } = useTheme()
  const mounted = useMounted()
  const platformName = usePlatformName()
  const { toast } = useToast()
  const calendarRef = useRef<FullCalendar>(null)

  const [contents, setContents] = useState<Content[]>(initialContent)
  const [selectedContent, setSelectedContent] = useState<Content | null>(null)
  const [view, setView] = useState<ViewType>('month')
  const [viewDate, setViewDate] = useState<Date>(new Date())
  const [viewTitle, setViewTitle] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [search, setSearch] = useState('')
  const [selectedPlatform, setSelectedPlatform] = useState<string>('all')
  const [selectedStatus, setSelectedStatus] = useState<string>('all')
  const [copied, setCopied] = useState(false)
  const [dockDismissed, setDockDismissed] = useState(false)

  const lastFetchedRange = useRef<{ start: string; end: string } | null>(null)

  const fetchRange = useCallback(async (start: string, end: string) => {
    lastFetchedRange.current = { start, end }
    setLoading(true)
    setLoadError(false)
    try {
      const res = await fetch('/api/public-content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, start, end }),
      })
      if (!res.ok) throw new Error('Failed to load calendar events')
      const data = (await res.json()) as Content[]
      setContents((prev) => mergeById(prev, data))
    } catch {
      setLoadError(true)
    } finally {
      setLoading(false)
    }
  }, [slug])

  const handleDatesSet = useCallback(
    async (arg: DatesSetArg) => {
      setViewDate(arg.start)
      setViewTitle(arg.view.title)
      const start = arg.start.toISOString()
      const end = arg.end.toISOString()
      // Server already provided this range on load — never re-request it.
      if (start >= initialStart && end <= initialEnd) return
      await fetchRange(start, end)
    },
    [initialStart, initialEnd, fetchRange],
  )

  const handleRetry = useCallback(() => {
    const range = lastFetchedRange.current
    if (range) fetchRange(range.start, range.end)
  }, [fetchRange])

  const goPrev = () => {
    if (view === 'day') {
      const d = new Date(viewDate)
      d.setDate(d.getDate() - 1)
      setViewDate(d)
    } else {
      calendarRef.current?.getApi()?.prev()
    }
  }

  const goNext = () => {
    if (view === 'day') {
      const d = new Date(viewDate)
      d.setDate(d.getDate() + 1)
      setViewDate(d)
    } else {
      calendarRef.current?.getApi()?.next()
    }
  }

  const goToday = () => {
    const today = new Date()
    setViewDate(today)
    if (view === 'month' || view === 'week') {
      calendarRef.current?.getApi()?.today()
    }
  }

  const switchView = useCallback((v: ViewType) => {
    setView(v)
    if (v === 'month' || v === 'week') {
      const api = calendarRef.current?.getApi()
      if (api) {
        api.changeView(viewConfig[v])
        requestAnimationFrame(() => api.updateSize())
      }
    }
  }, [])

  const handleCopyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      toast('success', t('Link copied!'))
      setTimeout(() => setCopied(false), 2500)
    } catch {
      toast('error', t('Failed to copy share link'))
    }
  }, [t, toast])

  const isDark = resolvedTheme === 'dark'

  // Platform list and counts
  const platformCounts = useMemo(() => {
    const counts: Record<string, number> = { all: contents.length }
    contents.forEach((c) => {
      const list = c.platforms?.length ? c.platforms : c.platform ? [c.platform] : []
      list.forEach((p) => {
        counts[p] = (counts[p] || 0) + 1
      })
    })
    return counts
  }, [contents])

  const activePlatforms = useMemo(() => {
    const set = new Set<string>()
    contents.forEach((c) => {
      if (c.platform) set.add(c.platform)
      c.platforms?.forEach((p) => set.add(p))
    })
    return Array.from(set) as Platform[]
  }, [contents])

  // Status counts
  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { all: contents.length }
    contents.forEach((c) => {
      const s = (c as unknown as { status?: string }).status || 'draft'
      counts[s] = (counts[s] || 0) + 1
    })
    return counts
  }, [contents])

  // Key stats
  const stats = useMemo(() => {
    const now = new Date()
    const sevenDaysLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
    const upcomingThisWeek = contents.filter((c) => {
      if (!c.planned_at) return false
      const d = new Date(c.planned_at)
      return d >= now && d <= sevenDaysLater
    }).length

    return {
      total: contents.length,
      platformCount: activePlatforms.length,
      upcomingThisWeek,
    }
  }, [contents, activePlatforms])

  // Filtered items
  const filteredContents = useMemo(() => {
    return contents.filter((c) => {
      if (selectedPlatform !== 'all') {
        const match =
          c.platform === selectedPlatform ||
          (c.platforms as string[] | undefined)?.includes(selectedPlatform)
        if (!match) return false
      }
      if (selectedStatus !== 'all') {
        const rawStatus = (c as unknown as { status?: string }).status || ''
        if (selectedStatus === 'ready' && rawStatus !== 'ready') return false
        if (selectedStatus === 'approved' && rawStatus !== 'approved') return false
        if (selectedStatus === 'in_review' && rawStatus !== 'in_review') return false
        if (selectedStatus === 'draft' && rawStatus !== 'draft') return false
        if (selectedStatus === 'scheduled' && rawStatus !== 'ready' && rawStatus !== 'scheduled') return false
      }
      if (search.trim()) {
        const q = search.toLowerCase().trim()
        const titleMatch = (c.title || '').toLowerCase().includes(q)
        const captionMatch = (c.caption || '').toLowerCase().includes(q)
        const platMatch = (c.platform || '').toLowerCase().includes(q)
        if (!titleMatch && !captionMatch && !platMatch) return false
      }
      return true
    })
  }, [contents, selectedPlatform, selectedStatus, search])

  const events = useMemo(() => filteredContents.map(contentToEvent), [filteredContents])

  // Agenda groups
  const agendaGroups = useMemo(() => {
    const sorted = [...filteredContents].sort((a, b) =>
      (a.planned_at || '').localeCompare(b.planned_at || '')
    )
    const groups: { dateKey: string; date: Date; items: Content[] }[] = []
    sorted.forEach((item) => {
      const d = item.planned_at ? new Date(item.planned_at) : new Date()
      const dateKey = d.toISOString().slice(0, 10)
      let group = groups.find((g) => g.dateKey === dateKey)
      if (!group) {
        group = { dateKey, date: d, items: [] }
        groups.push(group)
      }
      group.items.push(item)
    })
    return groups
  }, [filteredContents])

  // Day view items
  const dayContents = useMemo(() => {
    return filteredContents
      .filter((c) => isSameDay(c.planned_at, viewDate))
      .sort((a, b) => (a.planned_at || '').localeCompare(b.planned_at || ''))
  }, [filteredContents, viewDate])

  const dayTitleFormatted = useMemo(() => {
    return viewDate.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    })
  }, [viewDate, lang])

  const hasActiveFilters = search.trim().length > 0 || selectedPlatform !== 'all' || selectedStatus !== 'all'
  const isCompletelyEmpty = contents.length === 0 && !loading && !loadError

  const resetFilters = () => {
    setSearch('')
    setSelectedPlatform('all')
    setSelectedStatus('all')
  }

  return (
    <div className="min-h-screen bg-[var(--color-page)] text-[var(--color-text-primary)] transition-colors pb-32">
      {/* Sticky Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-[var(--color-border)] bg-[var(--color-surface)]/85 backdrop-blur-md transition-colors">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex h-16 items-center justify-between gap-3">
            {/* Left: Platform & Workspace Brand */}
            <div className="flex items-center gap-3 min-w-0">
              <Link href={registerUrl} className="flex items-center gap-2.5 shrink-0 group">
                <div className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-primary)]/70 text-white shadow-sm group-hover:scale-105 transition-transform">
                  <Sparkles className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0 hidden sm:block">
                  <p className="text-sm font-bold text-[var(--color-text-primary)] leading-tight truncate">
                    {platformName}
                  </p>
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--color-primary)] uppercase tracking-wider">
                    {t('Public View')}
                  </span>
                </div>
              </Link>

              <span className="hidden sm:block h-4 w-px bg-[var(--color-border)]" />

              {/* Workspace Badge */}
              <div className="flex items-center gap-2 min-w-0 bg-[var(--color-surface-secondary)]/80 border border-[var(--color-border)] rounded-full py-1 px-3">
                {brandLogoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={brandLogoUrl}
                    alt={workspaceName}
                    className="h-5 w-5 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <div className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--color-primary)] text-white text-[10px] font-bold shrink-0">
                    {workspaceName.charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="text-xs font-medium text-[var(--color-text-primary)] truncate max-w-[140px] sm:max-w-[200px]">
                  {workspaceName}
                </span>
              </div>
            </div>

            {/* Right: Actions */}
            <div className="flex items-center gap-2 shrink-0">
              {/* Copy Share Link */}
              <button
                onClick={handleCopyLink}
                aria-label={t('Copy share link')}
                title={t('Copy share link')}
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
                    <span className="hidden md:inline">{t('Copy link')}</span>
                  </>
                )}
              </button>

              {/* Language Switcher */}
              <button
                onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
                aria-label={lang === 'ar' ? 'Switch to English' : 'التحويل للعربية'}
                title={lang === 'ar' ? 'Switch to English' : 'التحويل للعربية'}
                className="flex h-9 items-center justify-center px-2.5 rounded-[var(--radius-md)] border border-[var(--color-border)] text-xs font-semibold text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-colors cursor-pointer"
              >
                {lang === 'ar' ? 'English' : 'عربي'}
              </button>

              {/* Theme Toggle */}
              <button
                onClick={() => setTheme(isDark ? 'light' : 'dark')}
                aria-label={t('Toggle dark mode')}
                className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-colors cursor-pointer"
              >
                {mounted && isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              {/* CTA */}
              <Link
                href={registerUrl}
                className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-3.5 text-xs sm:text-sm font-medium text-white shadow-sm hover:opacity-90 transition-opacity"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span className="hidden xs:inline">{t('Create your workspace')}</span>
                <span className="xs:hidden">{t('Start Free')}</span>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 pt-6 sm:pt-8">
        {/* Hero & Workspace Identity Showcase */}
        <div className="relative overflow-hidden rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-8 shadow-sm mb-6">
          {/* Subtle Ambient Radial Glow */}
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[var(--color-primary)]/8 blur-3xl" />
          <div className="pointer-events-none absolute -left-24 -bottom-24 h-72 w-72 rounded-full bg-indigo-500/5 blur-3xl" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            {/* Brand Intro */}
            <div className="flex items-start gap-4 sm:gap-5 min-w-0">
              {brandLogoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={brandLogoUrl}
                  alt={workspaceName}
                  className="h-16 w-16 sm:h-18 sm:w-18 rounded-2xl ring-2 ring-[var(--color-border)] object-cover shadow-sm shrink-0 bg-[var(--color-surface-secondary)]"
                />
              ) : (
                <div className="flex h-16 w-16 sm:h-18 sm:w-18 items-center justify-center rounded-2xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-primary)]/70 text-white text-2xl font-bold shadow-sm shrink-0">
                  {workspaceName.charAt(0).toUpperCase()}
                </div>
              )}

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    {t('Live Calendar')}
                  </span>
                  {industry && (
                    <span className="rounded-full bg-[var(--color-surface-secondary)] px-2.5 py-0.5 text-xs font-medium text-[var(--color-text-secondary)] border border-[var(--color-border)]">
                      {industry}
                    </span>
                  )}
                </div>

                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--color-text-primary)] truncate">
                  {workspaceName}
                </h1>
                <p className="mt-1 text-xs sm:text-sm text-[var(--color-text-secondary)] max-w-xl line-clamp-2">
                  {t('See what {workspaceName} has planned — schedule, manage, and publish social media content with {platformName}.', {
                    workspaceName,
                    platformName,
                  })}
                </p>
              </div>
            </div>

            {/* Quick Actions / Status Pills */}
            <div className="flex items-center gap-2 self-start md:self-auto shrink-0">
              <span className="text-xs text-[var(--color-text-muted)] flex items-center gap-1.5">
                <Globe className="h-3.5 w-3.5" />
                {t('Shared publicly via link')}
              </span>
            </div>
          </div>

          {/* Quick Stats Bento Row */}
          <div className="mt-6 pt-6 border-t border-[var(--color-border)] grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {/* Stat 1: Total Posts */}
            <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/50 p-3.5 sm:p-4 transition-all">
              <div className="flex items-center gap-2 text-xs font-medium text-[var(--color-text-muted)] mb-1">
                <CalendarDays className="h-4 w-4 text-[var(--color-primary)]" />
                <span>{t('Total Scheduled')}</span>
              </div>
              <p className="text-xl sm:text-2xl font-bold text-[var(--color-text-primary)]">
                {stats.total} <span className="text-xs font-normal text-[var(--color-text-muted)]">{t('posts')}</span>
              </p>
            </div>

            {/* Stat 2: Active Channels */}
            <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/50 p-3.5 sm:p-4 transition-all">
              <div className="flex items-center gap-2 text-xs font-medium text-[var(--color-text-muted)] mb-1">
                <Layers className="h-4 w-4 text-purple-500" />
                <span>{t('Active Channels')}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <p className="text-xl sm:text-2xl font-bold text-[var(--color-text-primary)]">
                  {stats.platformCount}
                </p>
                <div className="flex items-center -space-x-1 rtl:space-x-reverse ms-2 overflow-hidden">
                  {activePlatforms.slice(0, 4).map((plat) => (
                    <span
                      key={plat}
                      className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xs"
                      title={getPlatformLabel(plat)}
                    >
                      <PlatformIcon platform={plat} className="h-3.5 w-3.5" />
                    </span>
                  ))}
                  {activePlatforms.length > 4 && (
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] text-[9px] font-semibold text-[var(--color-text-muted)]">
                      +{activePlatforms.length - 4}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Stat 3: Viewing Horizon */}
            <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/50 p-3.5 sm:p-4 transition-all">
              <div className="flex items-center gap-2 text-xs font-medium text-[var(--color-text-muted)] mb-1">
                <Clock className="h-4 w-4 text-amber-500" />
                <span>{t('Viewing Period')}</span>
              </div>
              <p className="text-sm sm:text-base font-bold text-[var(--color-text-primary)] truncate">
                {viewTitle || new Date().toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', { month: 'long', year: 'numeric' })}
              </p>
            </div>

            {/* Stat 4: Upcoming in 7 Days */}
            <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/50 p-3.5 sm:p-4 transition-all">
              <div className="flex items-center gap-2 text-xs font-medium text-[var(--color-text-muted)] mb-1">
                <TrendingUp className="h-4 w-4 text-emerald-500" />
                <span>{t('Upcoming (7 Days)')}</span>
              </div>
              <p className="text-xl sm:text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                {stats.upcomingThisWeek} <span className="text-xs font-normal text-[var(--color-text-muted)]">{t('posts')}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Toolbar: Navigation, Views, Search & Filter Controls */}
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm p-4 sm:p-5 mb-6 space-y-4">
          {/* Top Row: Date Navigation & View Segmented Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Left: Date controls */}
            <div className="flex items-center gap-2">
              <button
                onClick={goPrev}
                aria-label={t('Previous')}
                className="cursor-pointer p-2 rounded-[var(--radius-md)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
              >
                <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
              </button>
              <button
                onClick={goNext}
                aria-label={t('Next')}
                className="cursor-pointer p-2 rounded-[var(--radius-md)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
              >
                <ChevronRight className="h-4 w-4 rtl:rotate-180" />
              </button>
              <Button variant="ghost" onClick={goToday} aria-label={t('Go to today')} className="text-xs sm:text-sm gap-1.5">
                <CalendarDays className="h-3.5 w-3.5" />
                {t('Today')}
              </Button>

              <h2 className="ms-2 text-base sm:text-lg font-bold text-[var(--color-text-primary)]">
                {view === 'day' ? dayTitleFormatted : viewTitle}
              </h2>
            </div>

            {/* Right: View Switcher (Month / Week / Agenda / Day) */}
            <div className="inline-flex items-center p-1 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/50 gap-0.5">
              <button
                onClick={() => switchView('month')}
                className={`cursor-pointer px-3 py-1.5 rounded-[var(--radius-md)] text-xs font-semibold flex items-center gap-1.5 transition-all ${
                  view === 'month'
                    ? 'bg-[var(--color-surface)] text-[var(--color-text-primary)] shadow-xs border border-[var(--color-border)]'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                }`}
                aria-pressed={view === 'month'}
              >
                <CalendarIcon className="h-3.5 w-3.5" />
                <span>{t('Monthly')}</span>
              </button>

              <button
                onClick={() => switchView('week')}
                className={`cursor-pointer px-3 py-1.5 rounded-[var(--radius-md)] text-xs font-semibold flex items-center gap-1.5 transition-all ${
                  view === 'week'
                    ? 'bg-[var(--color-surface)] text-[var(--color-text-primary)] shadow-xs border border-[var(--color-border)]'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                }`}
                aria-pressed={view === 'week'}
              >
                <Layers className="h-3.5 w-3.5" />
                <span>{t('Weekly')}</span>
              </button>

              <button
                onClick={() => switchView('agenda')}
                className={`cursor-pointer px-3 py-1.5 rounded-[var(--radius-md)] text-xs font-semibold flex items-center gap-1.5 transition-all ${
                  view === 'agenda'
                    ? 'bg-[var(--color-surface)] text-[var(--color-text-primary)] shadow-xs border border-[var(--color-border)]'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                }`}
                aria-pressed={view === 'agenda'}
              >
                <Clock className="h-3.5 w-3.5" />
                <span>{t('Agenda')}</span>
              </button>

              <button
                onClick={() => switchView('day')}
                className={`cursor-pointer px-3 py-1.5 rounded-[var(--radius-md)] text-xs font-semibold flex items-center gap-1.5 transition-all ${
                  view === 'day'
                    ? 'bg-[var(--color-surface)] text-[var(--color-text-primary)] shadow-xs border border-[var(--color-border)]'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'
                }`}
                aria-pressed={view === 'day'}
              >
                <CalendarDays className="h-3.5 w-3.5" />
                <span>{t('Daily')}</span>
              </button>
            </div>
          </div>

          {/* Second Row: Search & Platform / Status Filters */}
          <div className="pt-3 border-t border-[var(--color-border)] flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3">
            {/* Search input */}
            <div className="relative min-w-[220px] max-w-sm flex-1">
              <Search className="absolute left-3 rtl:left-auto rtl:right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--color-text-muted)]" />
              <input
                type="text"
                placeholder={t('Search posts...')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-9 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] ps-9 pe-8 text-xs sm:text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:border-[var(--color-primary)] transition-colors"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  aria-label={t('Clear filters')}
                  className="absolute right-2.5 rtl:right-auto rtl:left-2.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Filter Pills Groups */}
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              {/* Platform Filter Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 xl:pb-0 scrollbar-none">
                <button
                  onClick={() => setSelectedPlatform('all')}
                  className={`cursor-pointer px-3 py-1 rounded-full text-xs font-medium shrink-0 transition-all ${
                    selectedPlatform === 'all'
                      ? 'bg-[var(--color-primary)] text-white shadow-xs'
                      : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] border border-[var(--color-border)]'
                  }`}
                >
                  {t('All platforms')} ({platformCounts.all || 0})
                </button>

                {activePlatforms.map((plat) => (
                  <button
                    key={plat}
                    onClick={() => setSelectedPlatform(selectedPlatform === plat ? 'all' : plat)}
                    className={`cursor-pointer inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium shrink-0 transition-all ${
                      selectedPlatform === plat
                        ? 'bg-[var(--color-primary)] text-white shadow-xs'
                        : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] border border-[var(--color-border)]'
                    }`}
                  >
                    <PlatformIcon platform={plat} className="h-3.5 w-3.5 shrink-0" />
                    <span>{getPlatformLabel(plat)}</span>
                    <span className="text-[10px] opacity-75">({platformCounts[plat] || 0})</span>
                  </button>
                ))}
              </div>

              <span className="hidden sm:inline-block h-4 w-px bg-[var(--color-border)] shrink-0" />

              {/* Status Filter Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 xl:pb-0 scrollbar-none">
                {[
                  { id: 'all', label: t('All statuses') },
                  { id: 'ready', label: t('Ready / Scheduled') },
                  { id: 'approved', label: t('Approved') },
                  { id: 'in_review', label: t('In Review') },
                  { id: 'draft', label: t('Draft') },
                ].map((st) => (
                  <button
                    key={st.id}
                    onClick={() => setSelectedStatus(selectedStatus === st.id ? 'all' : st.id)}
                    className={`cursor-pointer px-2.5 py-1 rounded-full text-[11px] font-medium shrink-0 transition-all ${
                      selectedStatus === st.id
                        ? 'bg-[var(--color-text-primary)] text-[var(--color-surface)] shadow-xs'
                        : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] border border-[var(--color-border)]'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              {/* Reset Filter Button if active */}
              {hasActiveFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={resetFilters}
                  className="text-xs text-[var(--color-danger)] hover:text-[var(--color-danger)]/80 shrink-0"
                >
                  <X className="h-3.5 w-3.5 me-1" />
                  {t('Clear filters')}
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Status Alerts & Loaders */}
        {loadError && (
          <div className="mb-6 flex flex-col sm:flex-row items-center justify-between gap-3 rounded-2xl border border-[var(--color-danger)]/30 bg-[var(--color-danger)]/5 p-4 sm:p-5 text-center sm:text-left">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--color-danger)]/10 text-[var(--color-danger)]">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[var(--color-text-primary)]">
                  {t('Unable to load this calendar')}
                </p>
                <p className="text-xs text-[var(--color-text-muted)]">
                  {t('Events could not be refreshed for this period. Your previously loaded events are still shown.')}
                </p>
              </div>
            </div>
            <Button variant="secondary" size="sm" onClick={handleRetry} className="gap-1.5 shrink-0">
              <RefreshCw className="h-3.5 w-3.5" />
              {t('Retry')}
            </Button>
          </div>
        )}

        {loading && (
          <div className="mb-4 flex items-center justify-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2.5 text-xs text-[var(--color-text-secondary)] shadow-xs animate-pulse">
            <RefreshCw className="h-3.5 w-3.5 animate-spin text-[var(--color-primary)]" />
            {t('Loading events')}…
          </div>
        )}

        {/* Active Filter Result Count Notice */}
        {hasActiveFilters && (
          <div className="mb-4 flex items-center justify-between text-xs text-[var(--color-text-muted)] px-1">
            <span>
              {t('Showing {n} of {total} posts', { n: filteredContents.length, total: contents.length })}
            </span>
          </div>
        )}

        {/* View Section 1 & 2: Month / Week View with FullCalendar */}
        <div className={`rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm p-4 sm:p-6 ${view === 'day' || view === 'agenda' ? 'hidden' : ''}`}>
          {isCompletelyEmpty ? (
            <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
                <CalendarDays className="h-8 w-8" />
              </div>
              <h3 className="text-lg font-bold text-[var(--color-text-primary)] mb-1">
                {t('Nothing scheduled yet')}
              </h3>
              <p className="text-sm text-[var(--color-text-muted)] max-w-sm">
                {t("{workspaceName} hasn't published any posts for this period.", { workspaceName })}
              </p>
            </div>
          ) : filteredContents.length === 0 && hasActiveFilters ? (
            <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)]">
                <Search className="h-6 w-6" />
              </div>
              <h3 className="text-base font-bold text-[var(--color-text-primary)] mb-1">
                {t('No matching posts')}
              </h3>
              <p className="text-xs sm:text-sm text-[var(--color-text-muted)] max-w-sm mb-4">
                {t('No posts match your search or filter criteria.')}
              </p>
              <Button variant="secondary" size="sm" onClick={resetFilters}>
                {t('Clear filters')}
              </Button>
            </div>
          ) : (
            <FullCalendar
              ref={calendarRef}
              plugins={[dayGridPlugin as any, timeGridPlugin as any, interactionPlugin as any]}
              initialView="dayGridMonth"
              direction={dir}
              headerToolbar={false}
              events={events as any}
              datesSet={handleDatesSet as any}
              eventClick={(arg) => {
                const content = arg.event.extendedProps?.content as Content | undefined
                if (content) setSelectedContent(content)
              }}
              eventContent={(arg) => (
                <CalendarEventContent
                  content={arg.event.extendedProps?.content}
                  viewType={arg.view.type}
                />
              )}
              editable={false}
              height="auto"
              dayMaxEventRows={3}
              moreLinkText={(n) => t('+{n} more', { n })}
              moreLinkClick="popover"
              eventDisplay="block"
              displayEventTime={false}
              displayEventEnd={false}
              slotDuration="01:00:00"
              scrollTime="08:00:00"
              fixedWeekCount={false}
              firstDay={0}
              locale={lang === 'ar' ? 'ar' : 'en'}
              dayHeaderFormat={{ weekday: 'short' }}
              noEventsText={t('Nothing scheduled')}
            />
          )}
        </div>

        {/* View Section 3: Agenda / Timeline Feed View */}
        {view === 'agenda' && (
          <div className="space-y-6">
            {agendaGroups.length === 0 ? (
              <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] py-16 px-6 text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)] mx-auto">
                  <CalendarDays className="h-6 w-6" />
                </div>
                <h3 className="text-base font-bold text-[var(--color-text-primary)] mb-1">
                  {hasActiveFilters ? t('No matching posts') : t('Nothing scheduled yet')}
                </h3>
                <p className="text-xs sm:text-sm text-[var(--color-text-muted)] max-w-sm mx-auto mb-4">
                  {hasActiveFilters
                    ? t('No posts match your search or filter criteria.')
                    : t("{workspaceName} hasn't published any posts for this period.", { workspaceName })}
                </p>
                {hasActiveFilters && (
                  <Button variant="secondary" size="sm" onClick={resetFilters}>
                    {t('Clear filters')}
                  </Button>
                )}
              </div>
            ) : (
              agendaGroups.map((group) => {
                const isToday = isSameDay(group.date.toISOString(), new Date())
                const dateHeader = group.date.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', {
                  weekday: 'long',
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric',
                })

                return (
                  <div key={group.dateKey} className="space-y-3">
                    {/* Date Divider Header */}
                    <div className="sticky top-20 z-20 flex items-center justify-between gap-3 bg-[var(--color-page)]/90 backdrop-blur-xs py-2">
                      <div className="flex items-center gap-2">
                        {isToday ? (
                          <span className="rounded-full bg-[var(--color-primary)] px-3 py-1 text-xs font-bold text-white shadow-xs">
                            {t('Today')}
                          </span>
                        ) : null}
                        <h3 className="text-sm sm:text-base font-bold text-[var(--color-text-primary)]">
                          {dateHeader}
                        </h3>
                      </div>
                      <span className="text-xs font-medium text-[var(--color-text-muted)]">
                        {t('{n} post scheduled', { n: group.items.length })}
                      </span>
                    </div>

                    {/* Post Cards in Group */}
                    <div className="grid grid-cols-1 gap-3">
                      {group.items.map((item) => {
                        const statusObj = statusMeta[item.status] || {
                          label: item.status,
                          bg: 'bg-zinc-500/10',
                          text: 'text-zinc-500',
                        }
                        const timeStr = formatTime(item.planned_at)
                        const cover = item.media_urls?.[0]
                        const itemPlatforms = item.platforms?.length ? item.platforms : item.platform ? [item.platform] : []

                        return (
                          <div
                            key={item.id}
                            onClick={() => setSelectedContent(item)}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault()
                                setSelectedContent(item)
                              }
                            }}
                            className="group flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-primary)]/40 hover:shadow-md transition-all duration-200 cursor-pointer text-left rtl:text-right focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/40"
                          >
                            {/* Left: Thumbnail & Details */}
                            <div className="flex items-start gap-4 min-w-0 flex-1">
                              {cover ? (
                                <div className="relative h-20 w-20 sm:h-24 sm:w-24 rounded-xl overflow-hidden shrink-0 bg-[var(--color-surface-secondary)] border border-[var(--color-border)]">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={cover}
                                    alt=""
                                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                                  />
                                </div>
                              ) : (
                                <div className="flex h-20 w-20 sm:h-24 sm:w-24 rounded-xl items-center justify-center shrink-0 bg-gradient-to-br from-[var(--color-surface-secondary)] to-[var(--color-surface)] border border-[var(--color-border)]">
                                  <PlatformIcon platform={item.platform} className="h-8 w-8 text-[var(--color-text-muted)]" />
                                </div>
                              )}

                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                                  <div className="flex items-center gap-1">
                                    {itemPlatforms.map((p) => (
                                      <span
                                        key={p}
                                        className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-text-secondary)] bg-[var(--color-surface-secondary)] px-2 py-0.5 rounded-md"
                                      >
                                        <PlatformIcon platform={p} className="h-3.5 w-3.5" />
                                        <span>{getPlatformLabel(p)}</span>
                                      </span>
                                    ))}
                                  </div>
                                  {timeStr && (
                                    <span className="inline-flex items-center gap-1 text-xs text-[var(--color-text-muted)] bg-[var(--color-surface-secondary)] px-2 py-0.5 rounded-md">
                                      <Clock className="h-3 w-3" />
                                      {timeStr}
                                    </span>
                                  )}
                                  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusObj.bg} ${statusObj.text}`}>
                                    {t(statusObj.label)}
                                  </span>
                                </div>

                                <h4 className="font-bold text-sm sm:text-base text-[var(--color-text-primary)] group-hover:text-[var(--color-primary)] transition-colors line-clamp-1">
                                  {item.title || item.caption || t('Untitled')}
                                </h4>

                                {item.caption && (
                                  <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] line-clamp-2 mt-1 leading-relaxed">
                                    {item.caption}
                                  </p>
                                )}
                              </div>
                            </div>

                            {/* Right: View Button */}
                            <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                              <span className="hidden sm:inline-flex text-xs font-medium text-[var(--color-text-muted)] group-hover:text-[var(--color-primary)] transition-colors">
                                {t('View details')}
                              </span>
                              <div className="h-8 w-8 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/50 group-hover:bg-[var(--color-primary)] group-hover:border-[var(--color-primary)] flex items-center justify-center transition-colors">
                                <ChevronRightIcon className="h-4 w-4 text-[var(--color-text-muted)] group-hover:text-white transition-colors rtl:rotate-180" />
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              })
            )}
          </div>
        )}

        {/* View Section 4: Day Schedule View */}
        {view === 'day' && (
          <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm p-4 sm:p-6 space-y-6">
            {/* Day Header with Quick Nav */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--color-border)]">
              <div>
                <h3 className="text-xl font-bold text-[var(--color-text-primary)]">
                  {dayTitleFormatted}
                </h3>
                <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                  {t('{n} post scheduled', { n: dayContents.length })}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button variant="secondary" size="sm" onClick={goPrev} className="gap-1">
                  <ChevronLeft className="h-3.5 w-3.5 rtl:rotate-180" />
                  <span>{t('Previous day')}</span>
                </Button>
                <Button variant="secondary" size="sm" onClick={goToday}>
                  {t('Today')}
                </Button>
                <Button variant="secondary" size="sm" onClick={goNext} className="gap-1">
                  <span>{t('Next day')}</span>
                  <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" />
                </Button>
              </div>
            </div>

            {/* List of Day Items */}
            <div className="space-y-3">
              {dayContents.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 px-6 text-center border-2 border-dashed border-[var(--color-border)] rounded-2xl">
                  <CalendarDays className="h-10 w-10 text-[var(--color-text-muted)] mb-3" />
                  <h4 className="text-base font-bold text-[var(--color-text-primary)] mb-1">
                    {t('Nothing scheduled for this day')}
                  </h4>
                  <p className="text-xs sm:text-sm text-[var(--color-text-muted)] max-w-sm mb-4">
                    {t('No posts planned for this date. Check neighboring days or switch to the monthly overview.')}
                  </p>
                  <Button variant="secondary" size="sm" onClick={() => switchView('month')}>
                    {t('Switch to Monthly view')}
                  </Button>
                </div>
              ) : (
                dayContents.map((c) => {
                  const statusObj = statusMeta[c.status] || {
                    label: c.status,
                    bg: 'bg-zinc-500/10',
                    text: 'text-zinc-500',
                  }
                  const cover = c.media_urls?.[0]
                  const timeStr = formatTime(c.planned_at)
                  const itemPlatforms = c.platforms?.length ? c.platforms : c.platform ? [c.platform] : []

                  return (
                    <div
                      key={c.id}
                      onClick={() => setSelectedContent(c)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          setSelectedContent(c)
                        }
                      }}
                      className="group flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/30 hover:bg-[var(--color-surface)] hover:border-[var(--color-primary)]/40 hover:shadow-md transition-all duration-200 cursor-pointer text-left rtl:text-right focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/40"
                    >
                      <div className="flex items-start gap-4 min-w-0 flex-1">
                        {cover ? (
                          <div className="relative h-20 w-20 rounded-xl overflow-hidden shrink-0 bg-[var(--color-surface-secondary)] border border-[var(--color-border)]">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={cover} alt="" className="h-full w-full object-cover group-hover:scale-105 transition-transform" />
                          </div>
                        ) : (
                          <div className="flex h-20 w-20 rounded-xl items-center justify-center shrink-0 bg-[var(--color-surface-secondary)] border border-[var(--color-border)]">
                            <PlatformIcon platform={c.platform} className="h-8 w-8 text-[var(--color-text-muted)]" />
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 mb-1.5">
                            <div className="flex items-center gap-1">
                              {itemPlatforms.map((p) => (
                                <span
                                  key={p}
                                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-text-secondary)] bg-[var(--color-surface)] px-2 py-0.5 rounded-md border border-[var(--color-border)]"
                                >
                                  <PlatformIcon platform={p} className="h-3.5 w-3.5" />
                                  <span>{getPlatformLabel(p)}</span>
                                </span>
                              ))}
                            </div>
                            {timeStr && (
                              <span className="inline-flex items-center gap-1 text-xs text-[var(--color-text-muted)] bg-[var(--color-surface-secondary)] px-2 py-0.5 rounded-md">
                                <Clock className="h-3 w-3" />
                                {timeStr}
                              </span>
                            )}
                            <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusObj.bg} ${statusObj.text}`}>
                              {t(statusObj.label)}
                            </span>
                          </div>

                          <h4 className="font-bold text-sm sm:text-base text-[var(--color-text-primary)] group-hover:text-[var(--color-primary)] transition-colors truncate">
                            {c.title || c.caption || t('Untitled')}
                          </h4>

                          {c.caption && (
                            <p className="text-xs sm:text-sm text-[var(--color-text-secondary)] line-clamp-2 mt-1 leading-relaxed">
                              {c.caption}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                        <span className="text-xs font-medium text-[var(--color-text-muted)] group-hover:text-[var(--color-primary)] transition-colors">
                          {t('View details')}
                        </span>
                        <ChevronRightIcon className="h-4 w-4 text-[var(--color-text-muted)] group-hover:text-[var(--color-primary)] transition-colors rtl:rotate-180" />
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        )}
      </main>

      {/* Floating Bottom Conversion Dock (Dismissible) */}
      {!dockDismissed && (
        <div className="fixed inset-x-4 bottom-6 z-40 mx-auto max-w-2xl">
          <div className="relative overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/90 backdrop-blur-xl p-3.5 sm:px-5 sm:py-3.5 shadow-xl flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-primary)]/70 text-white shadow-xs">
                <Sparkles className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-semibold text-[var(--color-text-primary)] truncate">
                  {t('Powered by {platformName}', { platformName })}
                </p>
                <p className="text-[11px] text-[var(--color-text-muted)] truncate hidden sm:block">
                  {t('Want a calendar like this for your team?')}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Link
                href={registerUrl}
                className="inline-flex h-9 items-center gap-1 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-3.5 text-xs font-semibold text-white shadow-xs hover:opacity-90 transition-opacity"
              >
                <span>{t('Get Started Free')}</span>
                <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
              </Link>
              <button
                onClick={() => setDockDismissed(true)}
                aria-label={t('Close')}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Detail Post Drawer */}
      {selectedContent && (
        <CalendarPostDrawer
          content={selectedContent}
          onClose={() => setSelectedContent(null)}
          readOnly
          workspaceName={workspaceName}
        />
      )}
    </div>
  )
}
