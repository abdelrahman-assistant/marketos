import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { Metadata } from 'next'
import { ProjectPageView } from './ProjectPageView'
import { TrackBeacon } from '@/components/portfolio/TrackBeacon'

// Public page: cache the rendered route for 60s (ISR) instead of
// rendering on every hit; content edits reappear within a minute.
export const revalidate = 60

export async function generateMetadata({ params }: { params: Promise<{ username: string; slug: string }> }): Promise<Metadata> {
  const { username, slug } = await params
  const projectPage = await prisma.projectPage.findFirst({
    where: { slug, profile: { username } },
    include: { profile: true },
  })

  if (!projectPage) return { title: 'Not Found' }

  return {
    title: `${projectPage.title} | ${projectPage.profile.displayName || projectPage.profile.username}`,
    description: projectPage.description || `Check out ${projectPage.title} by ${projectPage.profile.displayName || projectPage.profile.username}`,
  }
}

export default async function ProjectPageDetail({ params }: { params: Promise<{ username: string; slug: string }> }) {
  const { username, slug } = await params

  const projectPage = await prisma.projectPage.findFirst({
    where: { slug, profile: { username } },
    include: {
      profile: {
        include: {
          pages: {
            where: { slug: 'home', isPublished: true },
            include: { sections: { orderBy: { sectionOrder: 'asc' } } },
            orderBy: { pageOrder: 'asc' },
          },
        },
      },
      items: { orderBy: { sortOrder: 'asc' } },
    },
  })

  if (!projectPage) {
    notFound()
  }

  const profile = projectPage.profile
  const appearance = (profile.appearance ?? {}) as { font?: string }
  const font = appearance.font || 'Inter'

  return (
    <div style={{ fontFamily: `"${font}", system-ui, sans-serif` }}>
      <TrackBeacon username={username} eventType="project_view" projectSlug={slug} />
      <ProjectPageView profile={profile} projectPage={projectPage} />
    </div>
  )
}
