'use server'

import { revalidatePath } from 'next/cache'
import { rpc } from '@/lib/api-client'
import { safe, type ActionResult } from '@/lib/action-result'
import type * as H from '@/api/handlers/campaign'
import type { Campaign } from '@/types'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function getCampaigns(workspaceId: string): Promise<ActionResult<R<typeof H.getCampaigns>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.getCampaigns>>('campaign', 'getCampaigns', workspaceId)
    return result
  })
}

export async function getCampaign(id: string): Promise<ActionResult<R<typeof H.getCampaign>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.getCampaign>>('campaign', 'getCampaign', id)
    return result
  })
}

export async function createCampaign(
  workspaceId: string,
  data: { name: string; goal: string; priority: string; status: string; start_date: string | null; end_date: string | null },
): Promise<ActionResult<R<typeof H.createCampaign>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.createCampaign>>('campaign', 'createCampaign', workspaceId, data)
  revalidatePath('/planning')
    return result
  })
}

export async function updateCampaign(
  id: string,
  updates: { name?: string; goal?: string; priority?: string; status?: string; start_date?: string | null; end_date?: string | null },
): Promise<ActionResult<R<typeof H.updateCampaign>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.updateCampaign>>('campaign', 'updateCampaign', id, updates)
  revalidatePath('/planning')
    return result
  })
}

export async function deleteCampaign(id: string): Promise<ActionResult<R<typeof H.deleteCampaign>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.deleteCampaign>>('campaign', 'deleteCampaign', id)
  revalidatePath('/planning')
    return result
  })
}

export async function getCampaignPostCounts(workspaceId: string): Promise<ActionResult<R<typeof H.getCampaignPostCounts>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.getCampaignPostCounts>>('campaign', 'getCampaignPostCounts', workspaceId)
    return result
  })
}

