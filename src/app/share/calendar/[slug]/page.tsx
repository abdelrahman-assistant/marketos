import type { Metadata } from 'next'
import { publicCalendarMetadata, PublicCalendarView } from '../../PublicCalendarView'
import { getServerLang, makeServerT } from '@/lib/i18n/server'

// Public page: cache the rendered route for 60s (ISR) instead of
// rendering on every hit; content edits reappear within a minute.
export const revalidate = 60

interface Props {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const lang = await getServerLang()
  const t = makeServerT(lang)
  return (
    (await publicCalendarMetadata(slug, '/share/calendar')) ?? {
      title: t('Calendar not found'),
    }
  )
}

export default async function ShareCalendarPage({ params }: Props) {
  const { slug } = await params
  return <PublicCalendarView slug={slug} basePath="/share/calendar" />
}