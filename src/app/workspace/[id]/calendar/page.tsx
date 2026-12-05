import { CalendarView } from '@/components/CalendarView'
import { CalendarShareButton } from '@/components/CalendarShareButton'
import { getServerLang, makeServerT } from '@/lib/i18n/server'
import { CalendarDays, ChevronRight } from 'lucide-react'
import '@/styles/calendar.css'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function WorkspaceCalendarPage({ params }: PageProps) {
  const t = makeServerT(await getServerLang())
  const { id } = await params

  return (
    <div className="flex h-full min-h-[640px] flex-col">
      <div className="shrink-0 px-4 pt-3 sm:px-6">
        <nav className="flex items-center gap-1 text-xs text-[var(--color-text-muted)]" aria-label={t('Breadcrumb')}>
          <span>{t('Home')}</span>
          <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
          <span className="font-medium text-[var(--color-text-primary)]">{t('Marketing Calendar')}</span>
        </nav>
        <div className="mt-2 flex items-center gap-3.5 pb-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] bg-[var(--color-primary)] text-white">
            <CalendarDays className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-[var(--color-text-primary)]">{t('Marketing Calendar')}</h1>
            <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">{t('Plan, schedule and manage your content across all channels.')}</p>
          </div>
        </div>
      </div>
      <div className="min-h-0 flex-1">
        <CalendarView
          workspaceId={id}
          headerActions={<CalendarShareButton workspaceId={id} />}
        />
      </div>
    </div>
  )
}
