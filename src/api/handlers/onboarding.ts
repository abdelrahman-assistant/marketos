import { prisma } from '@/lib/prisma'
import { evictSessionCache } from '../auth-core'
import type { ApiCtx } from '../context'
import type { Handler } from '../rpc'

const WINDOW_MS = 30 * 24 * 3600 * 1000

export interface OnboardingState {
  show: boolean
  workspaceId: string | null
  displayName: string
  steps: { photo: boolean; workspace: boolean; account: boolean; post: boolean; schedule: boolean }
}

/**
 * First-run guide state. Every step is derived from real data (nothing to tick by hand),
 * so the guide can never disagree with what the user actually has. Only dismissal is stored.
 */
export async function getOnboarding(ctx: ApiCtx | null): Promise<OnboardingState> {
  const user = ctx?.user ?? null
  const empty: OnboardingState = { show: false, workspaceId: null, displayName: '', steps: { photo: false, workspace: false, account: false, post: false, schedule: false } }
  if (!user) return empty
  const u = await prisma.user.findUnique({ where: { id: user.id }, select: { createdAt: true, avatarUrl: true, displayName: true, metadata: true } })
  if (!u) return empty
  const meta = (u.metadata ?? {}) as Record<string, unknown>
  const base = { ...empty, displayName: u.displayName || '' }
  if (meta.onboardingDismissed || Date.now() - u.createdAt.getTime() > WINDOW_MS) return base

  const owned = await prisma.workspace.findFirst({ where: { ownerId: user.id }, orderBy: { createdAt: 'asc' }, select: { id: true } })
  // Invited members (no workspace of their own) are not new account owners: no guide for them.
  if (!owned) {
    const member = await prisma.workspaceMember.findFirst({ where: { userId: user.id }, select: { id: true } })
    if (member) return base
  }
  const wid = owned?.id ?? null
  const [account, post, scheduled] = wid
    ? await Promise.all([
        prisma.socialAccount.count({ where: { workspaceId: wid, status: 'active' } }),
        prisma.content.count({ where: { workspaceId: wid, deletedAt: null } }),
        prisma.content.count({ where: { workspaceId: wid, deletedAt: null, status: { in: ['scheduled', 'published'] } } }),
      ])
    : [0, 0, 0]
  const steps = { photo: !!u.avatarUrl, workspace: !!wid, account: account > 0, post: post > 0, schedule: scheduled > 0 }
  const done = Object.values(steps).every(Boolean)
  return { show: !done, workspaceId: wid, displayName: u.displayName || '', steps }
}

export async function dismissOnboarding(ctx: ApiCtx | null) {
  const user = ctx?.user ?? null
  if (!user) return { ok: false }
  const u = await prisma.user.findUnique({ where: { id: user.id }, select: { metadata: true } })
  const meta = { ...((u?.metadata ?? {}) as Record<string, unknown>), onboardingDismissed: true }
  evictSessionCache(user.id)
  await prisma.user.update({ where: { id: user.id }, data: { metadata: meta as never } })
  return { ok: true }
}

export const onboardingHandlers: Record<string, Handler> = {
  getOnboarding: getOnboarding as unknown as Handler,
  dismissOnboarding: dismissOnboarding as unknown as Handler,
}
