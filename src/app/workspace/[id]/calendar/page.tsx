import { CalendarView } from '@/components/CalendarView'
import { CalendarShareButton } from '@/components/CalendarShareButton'
import '@/styles/calendar.css'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function WorkspaceCalendarPage({ params }: PageProps) {
  const { id } = await params

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-[var(--color-text-primary)]">
          Marketing Calendar
        </h1>
        <CalendarShareButton workspaceId={id} />
      </div>
      <CalendarView workspaceId={id} />
    </div>
  )
}
