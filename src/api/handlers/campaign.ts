
import { prisma } from '@/lib/prisma'
import { mapCampaign } from '@/lib/mappers'
import type { Campaign } from '@/types'


import type { ApiCtx } from '../context'
import { requireUserCtx, requireWorkspaceAccessCtx, requireWorkspaceOwnerCtx } from '../guards'
import type { Handler } from '../rpc'
export async function getCampaigns(ctx: ApiCtx | null, workspaceId: string): Promise<Campaign[]> {
  await requireWorkspaceAccessCtx(ctx, workspaceId)

  const campaigns = await prisma.campaign.findMany({ take: 1000,
    where: { workspaceId, deletedAt: null },
    orderBy: { createdAt: 'desc' },
  })
  return campaigns.map(mapCampaign)
}

export async function getCampaign(ctx: ApiCtx | null, id: string): Promise<Campaign> {
  requireUserCtx(ctx)

  const campaign = await prisma.campaign.findUnique({ where: { id } })
  if (!campaign) throw new Error('Campaign not found')
  await requireWorkspaceAccessCtx(ctx, campaign.workspaceId)

  return mapCampaign(campaign)
}

export async function createCampaign(ctx: ApiCtx | null, 
  workspaceId: string,
  data: { name: string; goal: string; priority: string; status: string; start_date: string | null; end_date: string | null },
): Promise<Campaign> {
  await requireWorkspaceOwnerCtx(ctx, workspaceId)

  const created = await prisma.campaign.create({
    data: {
      workspaceId,
      name: data.name,
      goal: data.goal,
      priority: data.priority,
      status: data.status,
      startDate: data.start_date ? new Date(data.start_date) : null,
      endDate: data.end_date ? new Date(data.end_date) : null,
    },
  })
  return mapCampaign(created)
}

export async function updateCampaign(ctx: ApiCtx | null, 
  id: string,
  updates: { name?: string; goal?: string; priority?: string; status?: string; start_date?: string | null; end_date?: string | null },
): Promise<void> {
  requireUserCtx(ctx)

  const campaign = await prisma.campaign.findUnique({ where: { id }, select: { workspaceId: true } })
  if (!campaign) throw new Error('Campaign not found')
  await requireWorkspaceOwnerCtx(ctx, campaign.workspaceId)

  await prisma.campaign.update({
    where: { id },
    data: {
      name: updates.name,
      goal: updates.goal,
      priority: updates.priority,
      status: updates.status,
      startDate: updates.start_date === undefined ? undefined : updates.start_date ? new Date(updates.start_date) : null,
      endDate: updates.end_date === undefined ? undefined : updates.end_date ? new Date(updates.end_date) : null,
      updatedAt: new Date(),
    },
  })
}

export async function deleteCampaign(ctx: ApiCtx | null, id: string): Promise<void> {
  requireUserCtx(ctx)

  const campaign = await prisma.campaign.findUnique({ where: { id }, select: { workspaceId: true } })
  if (!campaign) throw new Error('Campaign not found')
  await requireWorkspaceOwnerCtx(ctx, campaign.workspaceId)

  await prisma.campaign.update({ where: { id }, data: { deletedAt: new Date() } })
}

export async function getCampaignPostCounts(ctx: ApiCtx | null, workspaceId: string): Promise<Record<string, number>> {
  await requireWorkspaceAccessCtx(ctx, workspaceId)

  const rows = await prisma.content.findMany({
    where: { workspaceId, deletedAt: null, campaignId: { not: null } },
    select: { campaignId: true },
  })

  const counts: Record<string, number> = {}
  for (const row of rows) {
    if (!row.campaignId) continue
    counts[row.campaignId] = (counts[row.campaignId] || 0) + 1
  }
  return counts
}

export const campaignHandlers: Record<string, Handler> = {
  getCampaigns: getCampaigns as unknown as Handler,
  getCampaign: getCampaign as unknown as Handler,
  createCampaign: createCampaign as unknown as Handler,
  updateCampaign: updateCampaign as unknown as Handler,
  deleteCampaign: deleteCampaign as unknown as Handler,
  getCampaignPostCounts: getCampaignPostCounts as unknown as Handler,
}
