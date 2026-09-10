import { CalendarView } from '@/components/CalendarView'
import { CalendarShareButton } from '@/components/CalendarShareButton'
import '@/styles/calendar.css'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function WorkspaceCalendarPage({ params }: PageProps) {
  const { id } = await params

  return (
    <div className="flex h-full min-h-[640px] flex-col">
      <div className="min-h-0 flex-1">
        <CalendarView
          workspaceId={id}
          headerActions={<CalendarShareButton workspaceId={id} />}
        />
      </div>
    </div>
  )
}
