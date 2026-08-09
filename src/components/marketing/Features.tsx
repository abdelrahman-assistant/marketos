import {
  Target,
  ClipboardList,
  PenSquare,
  CalendarDays,
  Image,
  LayoutGrid,
  CalendarClock,
  Users,
  Sparkles,
  Settings,
  CheckCircle2,
  Clock,
  MessageSquare,
} from 'lucide-react'
import { Reveal } from './Reveal'
import { StatusPill, PlatformDot } from './mockups'

function PreviewShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mt-5 flex aspect-[16/9] items-center justify-center overflow-hidden rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/50 p-3">
      {children}
    </div>
  )
}

function StrategyPreview() {
  return (
    <div className="w-full">
      <div className="mb-1.5 flex items-center justify-between">
        <span className="flex items-center gap-1 rounded-full bg-[var(--color-primary-light)] px-1.5 py-0.5 text-[8px] font-semibold text-[var(--color-primary)]">
          🎯 Brand Playbook
        </span>
        <StatusPill label="Live" tone="published" />
      </div>
      <div className="h-1.5 w-3/4 rounded-[2px] bg-[var(--color-text-primary)]/70" />
      <div className="mt-1 h-1.5 w-full rounded-[2px] bg-[var(--color-border)]" />
      <div className="mt-1 h-1.5 w-5/6 rounded-[2px] bg-[var(--color-border)]" />
      <div className="mt-2 flex flex-wrap gap-1">
        {['Audience', 'Pillars', 'Goals'].map((t) => (
          <span key={t} className="rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-1.5 py-0.5 text-[7px] text-[var(--color-text-muted)]">
            {t}
          </span>
        ))}
      </div>
    </div>
  )
}

function PlanningPreview() {
  return (
    <div className="grid w-full grid-cols-2 gap-1.5">
      {[
        { label: 'Themes', pill: 'Plan' },
        { label: 'Hooks', pill: 'Draft' },
        { label: 'Campaigns', pill: 'Sched' },
        { label: 'Stories', pill: 'Done' },
      ].map((c) => (
        <div key={c.label} className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] p-1.5">
          <div className="mb-1 flex items-center justify-between">
            <span className="text-[8px] font-semibold text-[var(--color-text-secondary)]">{c.label}</span>
            <StatusPill label={c.pill} tone={c.pill === 'Done' ? 'published' : 'scheduled'} />
          </div>
          <div className="h-1 rounded-[2px] bg-[var(--color-surface-hover)]" />
          <div className="mt-0.5 h-1 w-2/3 rounded-[2px] bg-[var(--color-surface-hover)]" />
        </div>
      ))}
    </div>
  )
}

function StudioPreview() {
  return (
    <div className="w-full">
      <div className="mb-1.5 flex items-center gap-1.5">
        <PlatformDot platform="instagram" />
        <span className="text-[8px] font-medium text-[var(--color-text-secondary)]">Caption · Reel</span>
      </div>
      <div className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] p-2">
        <p className="text-[8px] leading-relaxed text-[var(--color-text-muted)]">
          The drop you have been waiting for is finally here 🖤
        </p>
      </div>
      <div className="mt-1.5 flex items-center gap-1.5">
        <span className="flex items-center gap-1 rounded-full bg-[var(--color-primary-light)] px-1.5 py-0.5 text-[7px] font-medium text-[var(--color-primary)]">
          <Sparkles className="h-2 w-2" /> Improve
        </span>
        <span className="rounded-full border border-[var(--color-border)] px-1.5 py-0.5 text-[7px] text-[var(--color-text-muted)]">#launch</span>
        <span className="ml-auto flex items-center gap-1 rounded-full bg-[var(--color-primary)]/90 px-1.5 py-0.5 text-[7px] font-medium text-white">
          <CheckCircle2 className="h-2 w-2" /> Review
        </span>
      </div>
    </div>
  )
}

function CalendarPreview() {
  return (
    <div className="w-full">
      <div className="grid grid-cols-7 gap-0.5">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="rounded-[2px] bg-[var(--color-surface-hover)] px-0.5 py-1">
            <div className="h-1 rounded-[1px] bg-[var(--color-border)]" />
          </div>
        ))}
        {['Day', 'Day', 'Day', 'Day', 'Day', 'Day', 'Day'].map((d, i) => (
          <div
            key={`b-${i}`}
            className={`rounded-[2px] px-0.5 py-1 ${i === 2 ? 'bg-[var(--color-surface-hover)]' : ''}`}
          >
            <div className="mb-0.5 h-1 rounded-[1px] bg-[var(--color-border)]" />
            <div className="h-1.5 rounded-[1px] bg-[var(--color-primary)]/70" />
          </div>
        ))}
      </div>
    </div>
  )
}

function MediaPreview() {
  return (
    <div className="grid w-full grid-cols-4 gap-1">
      {['bg-[var(--color-primary-light)]', 'bg-[var(--color-accent)]/20', 'bg-[var(--color-surface-hover)]', 'bg-[var(--color-primary)]/20'].map((t, i) => (
        <div key={i} className={`flex aspect-square items-center justify-center rounded-[var(--radius-sm)] ${t}`}>
          <span className="rounded-full bg-[var(--color-surface)] px-1 py-0.5 text-[6px] font-semibold text-[var(--color-text-muted)]">
            {['IG', 'FB', 'IG', 'LI'][i]}
          </span>
        </div>
      ))}
    </div>
  )
}

function WorkspacePreview() {
  return (
    <div className="grid w-full grid-cols-3 gap-1.5">
      {[
        { name: 'Attiva', active: true },
        { name: 'Sora', active: false },
        { name: 'Nova', active: false },
      ].map((c) => (
        <div key={c.name} className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] p-1.5">
          <div className="flex h-4 w-4 items-center justify-center rounded-[4px] bg-[var(--color-primary)] text-[6px] font-bold text-white">
            {c.name[0]}
          </div>
          <p className="mt-1 truncate text-[7px] font-medium text-[var(--color-text-secondary)]">{c.name}</p>
          <div className={`mt-0.5 h-0.5 w-1/2 rounded-full ${c.active ? 'bg-[var(--color-success)]' : 'bg-[var(--color-border)]'}`} />
        </div>
      ))}
    </div>
  )
}

function SchedulingPreview() {
  return (
    <div className="w-full space-y-1">
      {[
        { label: 'Mar 19 · 10:00 AM', tone: 'scheduled', p: 'instagram' },
        { label: 'Mar 21 · 02:00 PM', tone: 'review', p: 'facebook' },
        { label: 'Mar 23 · 06:30 PM', tone: 'scheduled', p: 'linkedin' },
      ].map((row) => (
        <div key={row.label} className="flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1">
          <Clock className="h-2.5 w-2.5 shrink-0 text-[var(--color-text-muted)]" />
          <span className="text-[8px] font-medium text-[var(--color-text-secondary)]">{row.label}</span>
          <span className="ml-auto flex items-center gap-1">
            <PlatformDot platform={row.p} />
            <StatusPill label={row.tone} tone={row.tone} />
          </span>
        </div>
      ))}
    </div>
  )
}

function TeamPreview() {
  return (
    <div className="flex w-full items-start justify-between gap-2">
      <div className="flex -space-x-1.5">
        {['SD', 'AK', 'MJ'].map((a) => (
          <div
            key={a}
            className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-[var(--color-surface)] bg-[var(--color-primary-light)] text-[7px] font-semibold text-[var(--color-primary)]"
          >
            {a}
          </div>
        ))}
      </div>
      <div className="flex-1 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] p-1.5">
        <div className="flex items-center gap-1">
          <MessageSquare className="h-2 w-2 text-[var(--color-accent)]" />
          <span className="text-[8px] font-medium text-[var(--color-text-secondary)]">Sara · Editor</span>
        </div>
        <p className="mt-0.5 text-[7px] leading-snug text-[var(--color-text-muted)]">Approved the new campaign 👌</p>
      </div>
    </div>
  )
}

function AiPreview() {
  return (
    <div className="w-full space-y-1">
      <div className="ml-auto w-2/3 rounded-[var(--radius-sm)] bg-[var(--color-primary)] px-2 py-1 text-[7px] font-medium text-white">
        Write 3 hooks for the launch
      </div>
      <div className="flex w-4/5 items-start gap-1 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] p-1.5">
        <Sparkles className="mt-0.5 h-2.5 w-2.5 shrink-0 text-[var(--color-primary)]" />
        <div className="space-y-0.5">
          <div className="h-1 w-full rounded-[2px] bg-[var(--color-border)]" />
          <div className="h-1 w-4/5 rounded-[2px] bg-[var(--color-border)]" />
          <span className="mt-1 inline-flex rounded-full bg-[var(--color-primary-light)] px-1.5 py-0.5 text-[7px] font-medium text-[var(--color-primary)]">
            Insert
          </span>
        </div>
      </div>
    </div>
  )
}

function SettingsPreview() {
  return (
    <div className="w-full space-y-1">
      {[
        { label: 'Default platform', on: true },
        { label: 'Auto-schedule', on: false },
        { label: 'Team approvals', on: true },
      ].map((row) => (
        <div key={row.label} className="flex items-center justify-between rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1">
          <span className="text-[8px] font-medium text-[var(--color-text-secondary)]">{row.label}</span>
          <span
            className={`relative h-2.5 w-4.5 rounded-full transition-colors ${row.on ? 'bg-[var(--color-primary)]' : 'bg-[var(--color-surface-hover)]'}`}
          >
            <span
              className={`absolute top-0.5 h-1.5 w-1.5 rounded-full bg-white transition-all ${row.on ? 'left-2.5' : 'left-0.5'}`}
            />
          </span>
        </div>
      ))}
    </div>
  )
}

const MODULES = [
  {
    id: 'strategy',
    icon: Target,
    title: 'Strategy',
    description: 'A professional content strategy editor with AI assistance, brand pillars, audience profiles and version history.',
    preview: <StrategyPreview />,
  },
  {
    id: 'planning',
    icon: ClipboardList,
    title: 'Planning',
    description: 'Map out weekly themes, hooks and campaigns across the entire month. Move ideas into the calendar in one click.',
    preview: <PlanningPreview />,
  },
  {
    id: 'content',
    icon: PenSquare,
    title: 'Content Studio',
    description: 'A powerful post editor with AI writing, hashtag suggestions, live previews and review workflows.',
    preview: <StudioPreview />,
  },
  {
    id: 'calendar',
    icon: CalendarDays,
    title: 'Calendar',
    description: 'Visual scheduling across every platform. Drag, drop, duplicate and reschedule in seconds.',
    preview: <CalendarPreview />,
  },
  {
    id: 'media',
    icon: Image,
    title: 'Media Library',
    description: 'Every image, video and asset in one searchable library, ready to drop into any post.',
    preview: <MediaPreview />,
  },
  {
    id: 'workspace',
    icon: LayoutGrid,
    title: 'Workspace Management',
    description: 'Separate clients and brands into clean workspaces with their own content, team and publishing.',
    preview: <WorkspacePreview />,
  },
  {
    id: 'publishing',
    icon: CalendarClock,
    title: 'Scheduling & Publishing',
    description: 'Schedule once, publish to Facebook, Instagram and more. Auto-publishing that respects your plan.',
    preview: <SchedulingPreview />,
  },
  {
    id: 'team',
    icon: Users,
    title: 'Team Collaboration',
    description: 'Invite managers and employees with role-based access. Comments, approvals and permissions — all inside the workflow.',
    preview: <TeamPreview />,
  },
  {
    id: 'ai',
    icon: Sparkles,
    title: 'AI',
    description: 'Captions, hooks, hashtags and full drafts generated on your brand voice. Edit, insert, done.',
    preview: <AiPreview />,
  },
  {
    id: 'settings',
    icon: Settings,
    title: 'Settings',
    description: 'Brand defaults, platforms, notifications and team rules. Configure once, use everywhere.',
    preview: <SettingsPreview />,
  },
]

export function Features() {
  return (
    <section id="features" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28">
      <Reveal className="text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-primary)]">Modules</p>
        <h2 className="mt-3 text-3xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-4xl">
          Everything your team needs. Nothing it doesn&apos;t.
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-base text-[var(--color-text-secondary)]">
          Ten connected modules that replace a dozen disconnected tools.
        </p>
      </Reveal>

      <div className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {MODULES.map((mod, i) => (
          <Reveal key={mod.id} delay={(i % 3) * 80}>
            <article
              id={`module-${mod.id}`}
              className="group flex h-full scroll-mt-24 flex-col rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 transition-all duration-200 hover:-translate-y-1 hover:border-[var(--color-primary)]/30 hover:shadow-[var(--shadow-md)]"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-primary)]/10 text-[var(--color-primary)] transition-colors group-hover:bg-[var(--color-primary)] group-hover:text-white">
                  <mod.icon className="h-5 w-5" />
                </span>
                <h3 className="text-base font-semibold text-[var(--color-text-primary)]">{mod.title}</h3>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[var(--color-text-secondary)]">{mod.description}</p>
              <div className="mt-auto">
                <PreviewShell>{mod.preview}</PreviewShell>
              </div>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  )
}