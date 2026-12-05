import { redirect } from 'next/navigation'
import { requireWorkspaceAccess } from '@/lib/actions/members'
import { ConnectAccounts } from '@/components/ConnectAccounts'
import { PublishingSettings } from '@/app/workspace/[id]/settings/PublishingSettings'
import { PublishSlotsCard } from '@/components/PublishSlotsCard'
import { isAdminUser } from '@/lib/actions/admin'
import { getServerLang, makeServerT } from '@/lib/i18n/server'
import { Share2, ChevronRight } from 'lucide-react'

interface PageProps {
  params: Promise<{ id: string }>
}

/** Brand marks for the header cluster: the networks this page connects. */
function BrandChip({ id }: { id: string }) {
  const common = 'h-8 w-8 rounded-[9px] shadow-sm'
  if (id === 'facebook') {
    return (
      <svg viewBox="0 0 24 24" className={`${common} bg-[#1877F2] p-1.5`} aria-hidden="true">
        <path fill="#fff" d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.69.24 2.69.24v2.97h-1.52c-1.49 0-1.96.93-1.96 1.88v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07z" />
      </svg>
    )
  }
  if (id === 'linkedin') {
    return (
      <svg viewBox="0 0 24 24" className={`${common} bg-[#0A66C2] p-1.5`} aria-hidden="true">
        <path fill="#fff" d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.47-.9 1.63-1.85 3.36-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45z" />
      </svg>
    )
  }
  if (id === 'instagram') {
    return (
      <svg viewBox="0 0 24 24" className={`${common} bg-[#E4405F] p-1.5`} aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="#fff" strokeWidth="2" />
        <circle cx="12" cy="12" r="4" fill="none" stroke="#fff" strokeWidth="2" />
        <circle cx="17.2" cy="6.8" r="1.2" fill="#fff" />
      </svg>
    )
  }
  if (id === 'tiktok') {
    return (
      <svg viewBox="0 0 24 24" className={`${common} bg-black p-1.5`} aria-hidden="true">
        <path fill="#fff" d="M16.6 5.8a5 5 0 0 1-1.2-3.3h-3v12.1a2.9 2.9 0 1 1-2.1-2.8V8.6a6 6 0 1 0 5.1 5.9V9.2a8 8 0 0 0 4.2 1.2V7.5a5 5 0 0 1-3-1.7z" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" className={`${common} bg-[#FF0000] p-1.5`} aria-hidden="true">
      <path fill="#fff" d="M23 12s0-3.2-.4-4.7a2.5 2.5 0 0 0-1.8-1.8C19.3 5 12 5 12 5s-7.3 0-8.8.5A2.5 2.5 0 0 0 1.4 7.3C1 8.8 1 12 1 12s0 3.2.4 4.7a2.5 2.5 0 0 0 1.8 1.8C4.7 19 12 19 12 19s7.3 0 8.8-.5a2.5 2.5 0 0 0 1.8-1.8C23 15.2 23 12 23 12zM9.8 15.1V8.9l5.4 3.1-5.4 3.1z" />
    </svg>
  )
}

export default async function ConnectAccountsPage({ params }: PageProps) {
  const t = makeServerT(await getServerLang())
  const { id } = await params
  const access = await requireWorkspaceAccess(id, 'viewer').catch(() => null)
  if (!access) redirect(`/workspace/${id}/dashboard`)
  // Provider choice and keys are platform-owner only (server enforces it too).
  const owner = await isAdminUser(access.user.id)
  const canPublish = access.permissions.includes('channels') && owner.ok && owner.data === true
  return (
    <div className="space-y-8">
      <div>
        <nav className="flex items-center gap-1 text-xs text-[var(--color-text-muted)]" aria-label={t('Breadcrumb')}>
          <span>{t('Settings')}</span>
          <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
          <span className="font-medium text-[var(--color-text-primary)]">{t('Channels')}</span>
        </nav>

        <div className="mt-3 flex flex-col gap-4 overflow-hidden rounded-[18px] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-center gap-3.5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-[var(--color-primary)] text-white">
              <Share2 className="h-6 w-6" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h1 className="text-xl font-bold text-[var(--color-text-primary)]">{t('Connect Accounts')}</h1>
              <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">{t('Link your social media accounts to manage them from one place.')}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 opacity-95" aria-hidden="true">
            {['facebook', 'linkedin', 'instagram', 'tiktok', 'youtube'].map((n) => <BrandChip key={n} id={n} />)}
          </div>
        </div>
      </div>

      <ConnectAccounts workspaceId={id} />
      {access.permissions.includes('publish') ? <PublishSlotsCard workspaceId={id} canEdit /> : null}
      {canPublish ? <PublishingSettings workspaceId={id} /> : null}
    </div>
  )
}
