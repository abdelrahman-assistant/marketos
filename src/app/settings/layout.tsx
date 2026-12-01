import { requireUser } from '@/lib/guards'
import { rpc } from '@/lib/api-client'
import { getUnreadCount } from '@/lib/actions/notifications'
import { WorkspaceTopBar, type WorkspaceUser } from '@/app/workspace/WorkspaceManager'

// Authenticated section: always render per-request (session + fresh data).
export const dynamic = 'force-dynamic'

const CONTENT_WIDTH = 'max-w-6xl'

export default async function SettingsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await requireUser()
  const [profile, unreadRes] = await Promise.all([
    rpc<{ displayName: string | null; avatarUrl: string | null } | null>('app', 'profileBasic'),
    getUnreadCount(),
  ])
  const unreadCount = unreadRes.ok ? unreadRes.data : 0

  const workspaceUser: WorkspaceUser = {
    name: profile?.displayName || user.displayName || user.email?.split('@')[0] || 'Admin',
    email: user.email || null,
    avatarUrl: profile?.avatarUrl || user.avatarUrl || null,
  }

  return (
    <div className="min-h-screen bg-[var(--color-page)]">
      <WorkspaceTopBar user={workspaceUser} unreadCount={unreadCount} maxWidth={CONTENT_WIDTH} />
      <main className={`mx-auto w-full px-4 py-8 sm:px-6 ${CONTENT_WIDTH}`}>
        {children}
      </main>
    </div>
  )
}
