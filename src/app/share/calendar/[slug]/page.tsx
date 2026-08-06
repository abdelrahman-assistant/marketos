import type { Metadata } from 'next'
import { publicCalendarMetadata, PublicCalendarView } from '../../PublicCalendarView'

interface Props {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  return (
    (await publicCalendarMetadata(slug, '/share/calendar')) ?? {
      title: 'Calendar not found',
    }
  )
}

export default async function ShareCalendarPage({ params }: Props) {
  const { slug } = await params
  return <PublicCalendarView slug={slug} basePath="/share/calendar" />
}