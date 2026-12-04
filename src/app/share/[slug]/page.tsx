import type { Metadata } from 'next'
import { publicCalendarMetadata, PublicCalendarView } from '../PublicCalendarView'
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
  const base = await publicCalendarMetadata(slug, '/share')
  return {
    ...(base ?? { title: t('Calendar not found') }),
    // Client share pages are link-only: never indexed.
    robots: { index: false, follow: false, nocache: true },
  }
}

export default async function PublicCalendarPage({ params }: Props) {
  const { slug } = await params
  return <PublicCalendarView slug={slug} basePath="/share" />
}