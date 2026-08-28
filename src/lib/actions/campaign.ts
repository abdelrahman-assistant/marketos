'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { requireUser, requireWorkspaceOwner, requireWorkspaceAccess } from '@/lib/actions/auth'
import { mapCampaign } from '@/lib/mappers'
import type { Campaign } from '@/types'

export async function getCampaigns(workspaceId: string): Promise<Campaign[]> {
  await requireWorkspaceAccess(workspaceId)

  const campaigns = await prisma.campaign.findMany({
    where: { workspaceId, deletedAt: null },
    orderBy: { createdAt: 'desc' },
  })
  return campaigns.map(mapCampaign)
}

export async function getCampaign(id: string): Promise<Campaign> {
  await requireUser()

  const campaign = await prisma.campaign.findUnique({ where: { id } })
  if (!campaign) throw new Error('Campaign not found')
  await requireWorkspaceAccess(campaign.workspaceId)

  return mapCampaign(campaign)
}

export async function createCampaign(
  workspaceId: string,
  data: { name: string; goal: string; priority: string; status: string; start_date: string | null; end_date: string | null },
): Promise<Campaign> {
  await requireWorkspaceOwner(workspaceId)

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
  revalidatePath('/planning')
  return mapCampaign(created)
}

export async function updateCampaign(
  id: string,
  updates: { name?: string; goal?: string; priority?: string; status?: string; start_date?: string | null; end_date?: string | null },
): Promise<void> {
  await requireUser()

  const campaign = await prisma.campaign.findUnique({ where: { id }, select: { workspaceId: true } })
  if (!campaign) throw new Error('Campaign not found')
  await requireWorkspaceOwner(campaign.workspaceId)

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
  revalidatePath('/planning')
}

export async function deleteCampaign(id: string): Promise<void> {
  await requireUser()

  const campaign = await prisma.campaign.findUnique({ where: { id }, select: { workspaceId: true } })
  if (!campaign) throw new Error('Campaign not found')
  await requireWorkspaceOwner(campaign.workspaceId)

  await prisma.campaign.update({ where: { id }, data: { deletedAt: new Date() } })
  revalidatePath('/planning')
}

export async function getCampaignPostCounts(workspaceId: string): Promise<Record<string, number>> {
  await requireWorkspaceAccess(workspaceId)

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
