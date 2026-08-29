import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { getOrCreateProfile, listWorkspaceContent } from '@/lib/portfolio'
import { getCurrentPlanInfo } from '@/lib/actions/billing'
import { ProfileEditor, type ProfileFormState } from '@/components/profile/ProfileEditor'

interface PageProps {
  params: Promise<{ id: string }>
}

function toFormState(profile: Awaited<ReturnType<typeof getOrCreateProfile>>): ProfileFormState {
  return {
    displayName: profile.displayName ?? '',
    username: profile.username,
    bio: profile.bio ?? '',
    avatarUrl: profile.avatarUrl ?? '',
    skills: profile.skills,
    contactLinks: profile.contactLinks,
    appearance: profile.appearance ?? { theme: 'minimal', accent: '#6d5efc', font: 'inter', layout: 'stack', hideBadge: false },
    portfolioItemIds: profile.portfolioItems.map((p) => p.contentId),
    testimonials: profile.testimonials.map((t) => ({ author: t.author, role: t.role ?? '', body: t.body })),
    services: profile.services.map((s) => ({ title: s.title, description: s.description ?? '', price: s.price ?? '' })),
  }
}

export default async function ProfilePage({ params }: PageProps) {
  const { id } = await params
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  const [profile, content] = await Promise.all([
    getOrCreateProfile(user),
    listWorkspaceContent(id),
  ])
  const planInfo = await getCurrentPlanInfo().catch(() => null)
  const isPro = planInfo?.plan?.name?.toLowerCase() === 'pro'

  const initial: ProfileFormState = toFormState(profile)

  return (
    <ProfileEditor
      workspaceId={id}
      initial={initial}
      isPro={isPro}
      contentItems={content}
    />
  )
}
