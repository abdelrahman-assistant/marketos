'use server'

import { requireUser } from '@/lib/actions/auth'
import type { Plan, Subscription } from '@/types'

interface WorkspaceContext {
  workspaceId: string
}

interface AiQuota {
  allowed: boolean
  remaining: number
  limit: number
}

interface InviteQuota {
  allowed: boolean
  limit: number
  current: number
}

interface WorkspaceQuota {
  allowed: boolean
  limit: number
  current: number
}

interface FeatureCheck {
  allowed: boolean
  limit: number
  current: number
  remaining: number
}

export class FeatureService {
  private workspaceId: string

  constructor(ctx: WorkspaceContext) {
    this.workspaceId = ctx.workspaceId
  }

  async hasFeature(featureKey: string): Promise<boolean> {
    const { features } = await this.getPlanInfo()
    const value = features[featureKey]
    if (value === undefined || value === null) return false
    if (typeof value === 'boolean') return value
    if (typeof value === 'number') return value > 0
    return false
  }

  async canPublish(): Promise<boolean> {
    return this.hasFeature('publishing')
  }

  async canUseAI(): Promise<AiQuota> {
    return this.getQuota('ai_generations_per_day')
  }

  async canInvite(): Promise<InviteQuota> {
    return this.getQuota('workspace_limit')
  }

  async canCreateWorkspace(): Promise<WorkspaceQuota> {
    return this.getQuota('workspace_limit')
  }

  async checkLimit(limitKey: string): Promise<FeatureCheck> {
    return this.getQuota(limitKey)
  }

  private async getPlanInfo(): Promise<{ plan: Plan; features: Record<string, unknown>; usage: Record<string, number> }> {
    const { supabase, user } = await requireUser()

    const { data: sub } = await supabase
      .from('subscriptions')
      .select('*, plans(*)')
      .eq('workspace_id', this.workspaceId)
      .is('deleted_at', null)
      .in('status', ['active', 'trial'])
      .maybeSingle()

    if (!sub) {
      return { plan: {} as Plan, features: {}, usage: {} }
    }

    const plan = sub.plans as Plan

    const { data: featureRows } = await supabase
      .from('plan_features')
      .select('feature_key, feature_value')
      .eq('plan_id', plan.id)

    const features: Record<string, unknown> = {}
    for (const f of featureRows || []) {
      features[f.feature_key] = f.feature_value
    }

    const now = new Date()
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()

    const [{ count: workspaces }, { data: content }] = await Promise.all([
      supabase.from('workspaces').select('*', { count: 'exact', head: true }).eq('id', this.workspaceId).is('deleted_at', null),
      supabase.from('content').select('created_at').eq('workspace_id', this.workspaceId).is('deleted_at', null),
    ])

    const contentList = (content || []) as { created_at: string }[]
    const monthPosts = contentList.filter((c) => c.created_at >= monthStart).length

    const usage = {
      workspaces: workspaces || 1,
      postsThisMonth: monthPosts,
      aiToday: 0,
      storageMb: 0,
    }

    return { plan, features, usage }
  }

  private async getQuota(limitKey: string): Promise<FeatureCheck> {
    const { plan, features, usage } = await this.getPlanInfo()

    const limit = Number(features[limitKey]) || Number((plan as any)[limitKey]) || 0

    let current = 0
    switch (limitKey) {
      case 'workspace_limit':
        current = usage.workspaces
        break
      case 'posts_per_month':
        current = usage.postsThisMonth
        break
      case 'ai_generations_per_day':
        current = usage.aiToday
        break
      case 'storage_mb':
        current = usage.storageMb
        break
      default:
        current = 0
    }

    const remaining = Math.max(0, limit - current)
    return { allowed: remaining > 0 || limit === 0, limit, current, remaining }
  }
}
