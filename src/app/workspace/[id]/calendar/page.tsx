import { CalendarView } from '@/components/CalendarView'
import { CalendarShareButton } from '@/components/CalendarShareButton'
import '@/styles/calendar.css'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function WorkspaceCalendarPage({ params }: PageProps) {
  const { id } = await params

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="mb-4 flex shrink-0 items-center justify-between">
        <h1 className="text-xl font-bold text-[var(--color-text-primary)]">
          Marketing Calendar
        </h1>
        <CalendarShareButton workspaceId={id} />
      </div>
      <div className="min-h-0 flex-1">
        <CalendarView workspaceId={id} />
      </div>
    </div>
  )
}
