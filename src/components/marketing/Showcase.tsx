import { Check } from 'lucide-react'
import { Reveal } from './Reveal'
import { StrategyMock, PlanningMock, StudioMock, CalendarMock, WorkspaceMock } from './mockups'

interface ShowcaseItem {
  id: string
  eyebrow: string
  title: string
  description: string
  points: string[]
  mock: React.ReactNode
  reverse?: boolean
}

const ITEMS: ShowcaseItem[] = [
  {
    id: 'strategy-showcase',
    eyebrow: 'Strategy',
    title: 'A professional strategy editor',
    description:
      'Turn brand voice, audience and goals into a living document your whole team works from. Ask the AI assistant to draft sections, then edit with comments and version history.',
    points: ['Structured templates & brand pillars', 'Inline AI drafting and summaries', 'Comments, versions and share links'],
    mock: <StrategyMock tall />,
  },
  {
    id: 'planning-showcase',
    eyebrow: 'Planning',
    title: 'Monthly content planning that survives Monday',
    description:
      'Set themes, hooks and campaign beats for the month. Every idea flows into the calendar when it is ready — no spreadsheets, no copy-pasting.',
    points: ['Weekly theme boards', 'Hooks from ideas to scheduled posts', 'Owners, due dates and status'],
    mock: <PlanningMock />,
    reverse: true,
  },
  {
    id: 'content-showcase',
    eyebrow: 'Content Studio',
    title: 'The post editor that writes with you',
    description:
      'A rich editor with AI captions, hashtags and hooks, multi-platform previews and a simple review flow. Write once, publish everywhere.',
    points: ['Captions, hashtags and hooks with AI', 'Live previews for every platform', 'Send for review, or schedule'],
    mock: <StudioMock tall />,
  },
  {
    id: 'calendar-showcase',
    eyebrow: 'Calendar',
    title: 'Visual scheduling, drag-and-drop done right',
    description:
      'See every post, campaign and deadline in one timeline. Drag to reschedule, click to open the editor, and never miss a publish window again.',
    points: ['Month, week and day views', 'Drag, drop, duplicate and reschedule', 'Team workload at a glance'],
    mock: <CalendarMock />,
    reverse: true,
  },
  {
    id: 'workspace-showcase',
    eyebrow: 'Workspace',
    title: 'Client management without the spreadsheet',
    description:
      'Each client or brand gets its own workspace — content, media, calendar and publishing kept clean and separate. Invite whoever you need.',
    points: ['Separate workspaces per client', 'Role-based access for team and clients', 'One login for all your studios'],
    mock: <WorkspaceMock />,
  },
]

export function Showcase() {
  return (
    <section id="showcase" className="border-y border-[var(--color-border)] bg-[var(--color-surface)]">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28">
        <Reveal className="text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-primary)]">Product tour</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-4xl">
            See the workflow come together
          </h2>
        </Reveal>

        <div className="mt-16 space-y-20 sm:space-y-28">
          {ITEMS.map((item) => (
            <Reveal key={item.id}>
              <div
                id={item.id}
                className={`grid scroll-mt-24 grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-16 ${
                  item.reverse ? 'lg:[&>*:first-child]:order-2' : ''
                }`}
              >
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-primary)]/20 bg-[var(--color-primary)]/5 px-3 py-1 text-xs font-medium text-[var(--color-primary)]">
                    {item.eyebrow}
                  </span>
                  <h3 className="mt-4 text-2xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-3xl">
                    {item.title}
                  </h3>
                  <p className="mt-4 text-base leading-relaxed text-[var(--color-text-secondary)]">
                    {item.description}
                  </p>
                  <ul className="mt-6 space-y-3">
                    {item.points.map((point) => (
                      <li key={point} className="flex items-start gap-3">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)]/10">
                          <Check className="h-3 w-3 text-[var(--color-primary)]" />
                        </span>
                        <span className="text-sm text-[var(--color-text-secondary)]">{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="relative min-w-0">
                  <div
                    aria-hidden
                    className="absolute -inset-4 -z-10 rounded-[var(--radius-xl)] border border-[var(--color-primary)]/10 bg-gradient-to-br from-[var(--color-primary)]/[0.07] via-transparent to-transparent"
                  />
                  {item.mock}
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}