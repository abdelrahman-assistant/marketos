'use client'

import {
  LayoutDashboard,
  PenSquare,
  CalendarDays,
  Target,
  ClipboardList,
  Image as ImageIcon,
  CreditCard,
  Settings,
  Sparkles,
  Search,
  Bell,
  Plus,
  MoreHorizontal,
  CheckCircle2,
  Clock,
  Layers,
  Lock,
  ChevronDown,
  Play,
} from 'lucide-react'
import NextImage from 'next/image'
import { useI18n } from '@/components/I18nProvider'
import { usePlatformName } from '@/components/PlatformProvider'

const PLATFORM_COLORS: Record<string, string> = {
  instagram: '#E4405F',
  facebook: '#1877F2',
  linkedin: '#0A66C2',
  tiktok: '#000000',
  x: '#000000',
}

const NAV_ITEMS = [
  { key: 'workspace', label: 'Workspaces', icon: LayoutDashboard },
  { key: 'content', label: 'Content', icon: PenSquare },
  { key: 'calendar', label: 'Calendar', icon: CalendarDays },
  { key: 'strategy', label: 'Strategy', icon: Target },
  { key: 'planning', label: 'Planning', icon: ClipboardList },
  { key: 'media', label: 'Media', icon: ImageIcon },
  { key: 'plans', label: 'Plans', icon: CreditCard },
  { key: 'settings', label: 'Settings', icon: Settings },
]

const STATUS_TONES: Record<string, string> = {
  draft: 'bg-[var(--color-warning)]/10 text-[var(--color-warning)]',
  scheduled: 'bg-[var(--color-info)]/10 text-[var(--color-info)]',
  published: 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]',
  review: 'bg-[var(--color-accent)]/10 text-[var(--color-accent)]',
}

export function StatusPill({ label, tone = 'draft' }: { label: string; tone?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[8px] font-medium ${STATUS_TONES[tone] || STATUS_TONES.draft}`}
    >
      <span className="h-1 w-1 rounded-full bg-current" />
      {label}
    </span>
  )
}

export function PlatformDot({ platform }: { platform: string }) {
  return (
    <span
      className="h-1.5 w-1.5 rounded-full shrink-0"
      style={{ backgroundColor: PLATFORM_COLORS[platform] || '#7a7a7a' }}
    />
  )
}

export function Avatar({ initials, size = 'md' }: { initials: string; size?: 'sm' | 'md' | 'lg' }) {
  const sizes = { sm: 'h-5 w-5 text-[8px]', md: 'h-7 w-7 text-[10px]', lg: 'h-9 w-9 text-xs' }
  return (
    <div
      className={`${sizes[size]} shrink-0 rounded-full bg-[var(--color-primary-light)] text-[var(--color-primary)] flex items-center justify-center font-semibold border border-[var(--color-primary)]/20`}
    >
      {initials}
    </div>
  )
}

export function Chrome({
  url,
  children,
  className = '',
}: {
  url: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={`overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-lg)] ${className}`}
    >
      <div className="flex items-center gap-3 border-b border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--color-border)]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--color-border)]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--color-border)]" />
        </div>
        <div className="flex-1 flex items-center justify-center">
          <span className="flex items-center gap-1.5 rounded-[var(--radius-sm)] bg-[var(--color-surface)] px-3 py-1 text-[10px] text-[var(--color-text-muted)] border border-[var(--color-border)]">
            <Lock className="h-2.5 w-2.5" />
            {url}
          </span>
        </div>
        <MoreHorizontal className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
      </div>
      {children}
    </div>
  )
}

export function SidebarMock({ active = 'workspace', collapsed = false }: { active?: string; collapsed?: boolean }) {
  const { t } = useI18n()
  const platformName = usePlatformName()
  return (
    <div className={`flex h-full shrink-0 flex-col border-e border-[var(--color-border)] bg-[var(--color-surface-secondary)] ${collapsed ? 'w-11 items-center' : 'w-[168px]'}`}>
      <div className={`flex items-center gap-2 py-4 ${collapsed ? 'justify-center px-0' : 'px-4'}`}>
        <NextImage
          src="/logo-mark.png"
          alt=""
          aria-hidden
          width={24}
          height={24}
          className="h-6 w-6 shrink-0 rounded-[var(--radius-sm)]"
        />
        {!collapsed && <span className="truncate text-[11px] font-semibold text-[var(--color-text-primary)]">{platformName}</span>}
      </div>
      <nav className="mt-2 flex-1 space-y-0.5 px-2">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const isActive = item.key === active
          return (
            <div
              key={item.key}
              className={`flex items-center gap-2 rounded-[var(--radius-sm)] px-2 py-1.5 text-[10px] font-medium ${
                collapsed ? 'justify-center px-1.5' : ''
              } ${                isActive
                  ? 'bg-[var(--color-primary)] text-white'
                  : 'text-[var(--color-text-secondary)]'
              }`}
            >
               <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className={collapsed ? 'hidden' : 'truncate'}>{t(item.label)}</span>
            </div>
          )
        })}
      </nav>
      <div className={`border-t border-[var(--color-border)] py-2.5 ${collapsed ? 'px-0 text-center' : 'px-3'}`}>
        <div className="flex items-center gap-2">
          <Avatar initials="SD" size="sm" />
          <div className={`leading-none ${collapsed ? 'hidden' : ''}`}>
            <p className="text-[9px] font-semibold text-[var(--color-text-primary)]">Sara Studio</p>
            <p className="text-[8px] text-[var(--color-text-muted)]">{t('Owner')}</p>
          </div>
        </div>
      </div>
    </div>
  )
}

function TopbarMock({ title, subtitle }: { title: string; subtitle?: string }) {
  const { t } = useI18n()
  return (
    <div className="flex items-center justify-between border-b border-[var(--color-border)] px-4 py-2.5">
      <div className="flex items-center gap-3">
        <div>
          <p className="text-[11px] font-semibold text-[var(--color-text-primary)]">{t(title)}</p>
          {subtitle && <p className="text-[9px] text-[var(--color-text-muted)]">{t(subtitle)}</p>}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <div className="hidden sm:flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1 text-[9px] text-[var(--color-text-muted)]">
          <Search className="h-2.5 w-2.5" />
          {t('Search')}…
        </div>
        <div className="relative">
          <Bell className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
          <span className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-[var(--color-accent)]" />
        </div>
        <Avatar initials="AK" size="sm" />
      </div>
    </div>
  )
}

function CalendarGridMock() {
  const { t } = useI18n()
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const events = [
    { day: 2, platform: 'instagram', label: 'Product launch', tone: 'scheduled', time: '10:00' },
    { day: 5, platform: 'facebook', label: 'Tips carousel', tone: 'review', time: '14:00' },
    { day: 5, platform: 'instagram', label: 'Stories batch', tone: 'scheduled', time: '17:30' },
    { day: 9, platform: 'linkedin', label: 'Case study', tone: 'draft', time: '09:00' },
    { day: 12, platform: 'facebook', label: 'Live Q&A', tone: 'scheduled', time: '19:00' },
    { day: 15, platform: 'instagram', label: 'Campaign hero', tone: 'published', time: '12:00' },
    { day: 19, platform: 'linkedin', label: 'Company news', tone: 'draft', time: '11:00' },
  ]
  const startOffset = 3

  return (
    <div className="flex flex-1 flex-col p-3 gap-2 overflow-hidden">
      <div className="grid grid-cols-7 gap-1.5">
        {weekdays.map((d) => (
          <div key={d} className="text-center text-[8px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
            {t(d)}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {Array.from({ length: startOffset }).map((_, i) => (
          <div key={`blank-${i}`} />
        ))}
        {Array.from({ length: 28 }).map((_, i) => {
          const day = i + 1
          const shownEvents = events.filter((e) => e.day === day)
          return (
            <div
              key={day}
              className="flex h-12 flex-col items-stretch rounded-[var(--radius-sm)] border border-[var(--color-border)]/60 bg-[var(--color-surface-secondary)]/40 px-1 py-0.5"
            >
              <span className={`text-[8px] font-medium ${day === 15 ? 'text-white' : 'text-[var(--color-text-muted)]'}`}>
                {day}
              </span>
              <div className="mt-auto space-y-0.5 overflow-hidden">
                {shownEvents.slice(0, 1).map((e) => (
                  <div
                    key={e.label}
                    className="flex items-center gap-1 rounded-[3px] bg-[var(--color-primary)]/90 px-1 py-0.5 text-[7px] font-medium text-white"
                  >
                    <span className="h-1 w-1 rounded-full bg-white/80" />
                    <span className="truncate leading-none">{t(e.label)}</span>
                  </div>
                ))}
                 {shownEvents.length > 1 && (
                  <div className="text-[7px] text-[var(--color-text-muted)] text-center leading-none">
                    {t('+{n} more', { n: shownEvents.length - 1 })}
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
      <div className="mt-auto flex items-center justify-between rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5">
        <div className="flex items-center gap-2">
          <div className="flex -space-x-1.5">
            <Avatar initials="SD" size="sm" />
            <Avatar initials="AK" size="sm" />
            <Avatar initials="MJ" size="sm" />
          </div>
          <span className="text-[9px] text-[var(--color-text-muted)]">{t('{n} team members editing', { n: 3 })}</span>
        </div>
        <div className="flex items-center gap-1.5 rounded-[var(--radius-sm)] bg-[var(--color-primary)] px-2 py-1 text-[8px] font-medium text-white">
          <Plus className="h-2.5 w-2.5" />
          {t('New post')}
        </div>
      </div>
    </div>
  )
}

export function CalendarMock() {
  return (
    <div className="flex overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-lg)]">
      <SidebarMock active="calendar" />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopbarMock title="Content Calendar" subtitle="Q3 · Campaigns" />
        <CalendarGridMock />
      </div>
    </div>
  )
}

function EditorLines() {
  return (
    <div className="space-y-2">
      <div className="h-3 w-3/4 rounded-[3px] bg-[var(--color-text-primary)]/80" />
      <div className="h-2 w-full rounded-[2px] bg-[var(--color-border)]" />
      <div className="h-2 w-full rounded-[2px] bg-[var(--color-border)]" />
      <div className="h-2 w-5/6 rounded-[2px] bg-[var(--color-border)]" />
      <div className="h-2 w-2/3 rounded-[2px] bg-[var(--color-border)]" />
    </div>
  )
}

export function StrategyMock({ tall = false }: { tall?: boolean }) {
  const { t } = useI18n()
  return (
    <div className={`flex overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-lg)] ${tall ? 'h-full min-h-64' : ''}`}>
      <SidebarMock active="strategy" />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopbarMock title="Q3 Content Strategy" subtitle="Last edited 2h ago" />
        <div className="flex flex-1 gap-3 p-4">
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <div className="flex items-center gap-1.5">
              <span className="rounded-[var(--radius-sm)] bg-[var(--color-surface-secondary)] px-1.5 py-0.5 text-[8px] font-medium text-[var(--color-text-secondary)] border border-[var(--color-border)]">🎯</span>
              <span className="truncate text-[11px] font-semibold text-[var(--color-text-primary)]">{t('2026 Growth Playbook')}</span>
            </div>
            <div className="flex flex-wrap gap-1">
              {['Brand', 'Audience', 'Pillars', 'Goals'].map((label) => (
                <span key={label} className="rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-0.5 text-[8px] font-medium text-[var(--color-text-secondary)]">
                  {t(label)}
                </span>
              ))}
            </div>
            <div className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/50 p-3">
              <p className="text-[9px] font-semibold text-[var(--color-primary)]">{t('Executive Summary')}</p>
              <EditorLines />
            </div>
            <div className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3">
              <p className="text-[9px] font-semibold text-[var(--color-primary)]">{t('02 · Pillars')}</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {['Education', 'Stories', 'Social proof', 'Product'].map((p, i) => (
                  <div key={p} className="flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--color-border)] px-2 py-1.5">
                    <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[var(--color-primary-light)] text-[7px] font-bold text-[var(--color-primary)]">
                      {i + 1}
                    </span>
                    <span className="text-[8px] font-medium text-[var(--color-text-secondary)]">{t(p)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="hidden w-40 shrink-0 flex-col gap-2 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-primary-light)]/30 p-2.5 md:flex">
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-3 w-3 text-[var(--color-primary)]" />
              <span className="text-[9px] font-semibold text-[var(--color-primary)]">{t('AI Assistant')}</span>
            </div>
            <div className="rounded-[var(--radius-sm)] bg-[var(--color-surface)] p-2 text-[8px] leading-snug text-[var(--color-text-secondary)]">
              {t('Based on your brand tone, suggest 3 hooks for the launch post in two weeks.')}
            </div>
            <div className="rounded-[var(--radius-sm)] bg-[var(--color-primary)] px-2 py-1 text-center text-[8px] font-medium text-white">
              {t('Generate 3 hooks')}
            </div>
            <div className="mt-auto rounded-[var(--radius-sm)] bg-[var(--color-surface)] p-2 text-[8px] leading-snug text-[var(--color-text-muted)]">
              {t('Word count 1,240 · Meets SEO target')}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export function StudioMock({ tall = false }: { tall?: boolean }) {
  const { t } = useI18n()
  return (
    <div className={`flex overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-lg)] ${tall ? 'h-[420px]' : ''}`}>
      <SidebarMock active="content" />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopbarMock title="Summer Drop Teaser" subtitle="Caption · Reel 30s" />
        <div className="flex flex-1 gap-3 p-4">
          <div className="flex min-w-0 flex-1 flex-col gap-2.5">
            <div className="flex items-center gap-1.5">
              <PlatformDot platform="instagram" />
              <span className="text-[9px] font-medium text-[var(--color-text-secondary)]">{t('Instagram · Reel')}</span>
              <StatusPill label={t('Review')} tone="review" />
            </div>
            <div className="flex items-start gap-2 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/40 p-2.5">
              <div className="flex h-8 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2 text-[8px] text-[var(--color-text-muted)] [writing-mode:vertical-lr]">
                {t('DRAFT 1')}
               </div>
               <p className="text-[9px] leading-relaxed text-[var(--color-text-secondary)]">
                 {t('The drop you have been waiting for is finally here 🖤 Our new collection launches this Friday at 8 PM. Link in bio — you don\'t want to miss this one.')}
               </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="flex items-center gap-1 rounded-full bg-[var(--color-primary-light)] px-2 py-0.5 text-[8px] font-medium text-[var(--color-primary)]">
                 <Sparkles className="h-2.5 w-2.5" /> {t('Improve')}
              </span>
              <span className="rounded-full border border-[var(--color-border)] px-2 py-0.5 text-[8px] font-medium text-[var(--color-text-muted)]">#launch</span>
              <span className="rounded-full border border-[var(--color-border)] px-2 py-0.5 text-[8px] font-medium text-[var(--color-text-muted)]">#newdrop</span>
            </div>
            <div className="space-y-1.5">
              {['Schedule', 'Scheduled · Mar 21, 10:00', ''].filter(Boolean).map((label, i) => (
                <div key={i} className="flex items-center justify-between rounded-[var(--radius-sm)] border border-[var(--color-border)] px-2.5 py-1.5">
                  <span className="text-[8px] text-[var(--color-text-muted)]">{i === 0 ? t('Scheduling') : i === 1 ? t('Scheduled') : ''}</span>
                  {i === 1 ? (
                    <div className="flex items-center gap-1">
                      <PlatformDot platform="instagram" />
                      <PlatformDot platform="facebook" />
                      <PlatformDot platform="linkedin" />
                    </div>
                  ) : i === 0 ? (
                    <div className="flex items-center gap-1.5 text-[8px] font-medium text-[var(--color-text-secondary)]">
                      <Clock className="h-2.5 w-2.5" /> {t('Mar 21 · 10:00 AM')}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
            <div className="mt-auto flex items-center gap-2">
              <div className="flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-[8px] font-medium text-[var(--color-text-secondary)]">
                <Layers className="h-2.5 w-2.5" /> {t('Save draft')}
              </div>
              <div className="rounded-[var(--radius-sm)] bg-[var(--color-primary)] px-2.5 py-1.5 text-[8px] font-medium text-white">
                {t('Send for review')}
              </div>
            </div>
          </div>
          <div className="hidden w-32 shrink-0 flex-col rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/60 p-2 sm:flex">
            <div className="mx-auto flex h-40 w-24 flex-col items-center justify-center rounded-[8px] border border-[var(--color-border)] bg-[var(--color-surface)]">
              <div className="flex h-24 w-full items-center justify-center bg-[var(--color-surface-hover)]">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--color-primary)] text-white">
                  <Play className="h-3 w-3 fill-current" />
                </div>
              </div>
               <div className="w-full px-1.5 py-1 text-center text-[6px] leading-tight text-[var(--color-text-muted)]">
                 {t('The drop is finally here 🖤')}
               </div>
            </div>
            <p className="mt-2 text-center text-[7px] text-[var(--color-text-muted)]">{t('Live phone preview')}</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export function PlanningMock() {
  const { t } = useI18n()
  const weeks = [
    { label: 'Wk 1 · Theme', color: '#F97316', tone: 'Plan' },
    { label: 'Wk 2 · Hooks', color: '#0066cc', tone: 'Draft', secondary: true },
    { label: 'Wk 3 · Launch', color: '#7a7a7a', tone: 'Plan', secondary: true },
    { label: 'Wk 4 · Stories', color: '#0066cc', tone: 'Sched', secondary: true },
  ]
  return (
    <div className="flex overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-lg)]">
      <SidebarMock active="planning" />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopbarMock title="Monthly Planning" subtitle="July 2026" />
        <div className="flex flex-1 gap-3 p-4">
          {weeks.map((w) => (
            <div key={w.label} className="flex min-w-0 flex-1 flex-col gap-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-[9px] font-semibold text-[var(--color-text-primary)]">{t(w.label.split(' · ')[0])}</span>
                <span className="flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[8px] font-medium" style={{ backgroundColor: `${w.color}1A`, color: w.color }}>
                  {t(w.label.split(' · ')[1])}
                </span>
              </div>
              <div className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/40 p-2" style={{ opacity: w.secondary ? 0.92 : 1 }}>
                <div className="mb-1.5 h-1.5 rounded-full" style={{ backgroundColor: `${w.color}33` }} />
                <div className="mb-1.5 h-1.5 w-3/4 rounded-full" style={{ backgroundColor: `${w.color}22` }} />
                <p className="text-[8px] leading-tight text-[var(--color-text-secondary)]">{t('Post ideas, captions and notes')}</p>
              </div>
              <div className="flex items-center gap-1 px-1">
                <Avatar initials="SD" size="sm" />
                <Avatar initials="AK" size="sm" />
                <ChevronDown className="h-2.5 w-2.5 text-[var(--color-text-muted)]" />
              </div>
                <div className="rounded-[var(--radius-sm)] border border-dashed border-[var(--color-border)] px-2 py-1 text-center text-[8px] text-[var(--color-text-muted)]">
                {t('+ Add slot')}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function WorkspaceMock() {
  const { t } = useI18n()
  const clients = [
    { name: 'Attiva Cafe', members: 3, role: 'Client', active: true },
    { name: 'Sora Wellness', members: 2, role: 'Client', active: false },
    { name: 'Nova Fitness', members: 4, role: 'Agency', active: false },
  ]
  return (
    <div className="flex overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-lg)]">
      <SidebarMock active="workspace" />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopbarMock title="Workspaces" subtitle="3 active" />
        <div className="grid grid-cols-3 gap-3 p-4">
          {clients.map((c) => (
            <div key={c.name} className="flex flex-col rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3">
              <div className="flex items-start justify-between">
                <span className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-primary)] text-[10px] font-bold text-white">
                  {c.name[0]}
                </span>
                <StatusPill label={c.active ? t('Active') : t('On hold')} tone={c.active ? 'published' : 'review'} />
              </div>
              <p className="mt-2 truncate text-[10px] font-semibold text-[var(--color-text-primary)]">{c.name}</p>
              <p className="text-[8px] text-[var(--color-text-muted)]">{t(c.role)}</p>
              <div className="mt-2 flex items-center">
                <div className="flex -space-x-1">
                  {Array.from({ length: Math.min(c.members, 3) }).map((_, i) => (
                    <Avatar key={i} initials={['SD', 'AK', 'MJ'][i]} size="sm" />
                  ))}
                </div>
                <span className="ml-1.5 text-[8px] text-[var(--color-text-muted)]">{t('{n} members', { n: c.members })}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function HeroPreview() {
  const { t } = useI18n()
  return (
    <div className="relative">
      <Chrome url="app.marktos.online/calendar" className="w-full">
        <div className="flex h-[380px] sm:h-[420px]">
          <SidebarMock active="calendar" collapsed />
          <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
            <TopbarMock title="Content Calendar" subtitle="Q3 · 4 campaigns" />
            <CalendarGridMock />
          </div>
        </div>
      </Chrome>

      <div className="absolute -left-4 -top-6 hidden w-52 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3 shadow-[var(--shadow-lg)] md:block">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-primary-light)] text-[var(--color-primary)]">
            <Sparkles className="h-3 w-3" />
          </span>
          <div className="leading-none">
            <p className="text-[9px] font-semibold text-[var(--color-text-primary)]">{t('AI suggested')}</p>
            <p className="mt-0.5 text-[8px] text-[var(--color-text-muted)]">{t('{n} hooks on brand', { n: 3 })}</p>
          </div>
        </div>
        <p className="mt-2 rounded-[var(--radius-sm)] bg-[var(--color-surface-secondary)] p-2 text-[8px] leading-snug text-[var(--color-text-secondary)]">
           {t('“Too good to scroll past. The collection drops Friday.”')}
         </p>
        <div className="mt-2 flex items-center justify-between">
          <StatusPill label={t('Market-ready')} tone="published" />
          <span className="flex items-center gap-1 text-[8px] font-medium text-[var(--color-primary)]">
            {t('Use')} <CheckCircle2 className="h-2.5 w-2.5" />
          </span>
        </div>
      </div>

      <div className="absolute -bottom-8 -right-3 hidden w-48 rotate-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3 shadow-[var(--shadow-lg)] md:block">
        <div className="flex items-center justify-between">
          <span className="text-[9px] font-semibold text-[var(--color-text-primary)]">{t('Summer Drop Teaser')}</span>
          <StatusPill label={t('Scheduled')} tone="scheduled" />
        </div>
        <div className="mt-2 flex items-center gap-1.5">
          <PlatformDot platform="facebook" />
          <PlatformDot platform="instagram" />
          <span className="text-[8px] text-[var(--color-text-muted)]">{t('Facebook · Instagram')}</span>
        </div>
        <div className="mt-2 flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--color-border)] px-2 py-1.5">
          <Clock className="h-2.5 w-2.5 text-[var(--color-text-muted)]" />
          <span className="text-[8px] text-[var(--color-text-secondary)]">{t('Mar 19 · 10:00 AM')}</span>
          <span className="ml-auto flex items-center gap-1 rounded-full bg-[var(--color-success)]/10 px-1.5 py-0.5 text-[7px] font-medium text-[var(--color-success)]">
            <CheckCircle2 className="h-2 w-2" /> {t('Synced')}
          </span>
        </div>
      </div>
    </div>
  )
}