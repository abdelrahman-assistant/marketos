'use server'

import { revalidatePath, revalidateTag } from 'next/cache'
import { rpc } from '@/lib/api-client'
import { safe, type ActionResult } from '@/lib/action-result'
import type * as H from '@/api/handlers/admin'
import type { Plan } from '@/types'
import type { AdminUser, AdminWorkspace, AdminStats, AuditEntryInput, AdminAuditEntry, AdminUserNote, AdminAnalytics, ManualSubscriptionInput } from '@/api/handlers/admin'
export type { AdminUser, AdminSubscription, AdminWorkspace, AdminStats, SubscriptionRow, AuditEntryInput, AdminAuditEntry, AdminUserNote, AnalyticsSeriesPoint, AnalyticsTopUser, AdminAnalytics, ManualSubscriptionInput } from '@/api/handlers/admin'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function getAdminStats(): Promise<ActionResult<R<typeof H.getAdminStats>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.getAdminStats>>('admin', 'getAdminStats')
    return result
  })
}

export async function getAdminUsers(
  page: number = 1,
  limit: number = 20,
  search?: string,
  planFilter?: string,
): Promise<ActionResult<R<typeof H.getAdminUsers>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.getAdminUsers>>('admin', 'getAdminUsers', page, limit, search, planFilter)
    return result
  })
}

export async function getUserDetails(userId: string): Promise<ActionResult<R<typeof H.getUserDetails>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.getUserDetails>>('admin', 'getUserDetails', userId)
    return result
  })
}

export async function getAllPlans(): Promise<ActionResult<R<typeof H.getAllPlans>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.getAllPlans>>('admin', 'getAllPlans')
    return result
  })
}

export async function getUserWorkspaces(userId: string): Promise<ActionResult<R<typeof H.getUserWorkspaces>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.getUserWorkspaces>>('admin', 'getUserWorkspaces', userId)
    return result
  })
}

export async function updateUserPlan(
  userId: string,
  planId: string,
  reason?: string,
  adminId?: string,
  billingCycle: 'monthly' | 'annual' = 'monthly',
  prorate?: boolean
): Promise<ActionResult<R<typeof H.updateUserPlan>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.updateUserPlan>>('admin', 'updateUserPlan', userId, planId, reason, adminId, billingCycle, { prorate: !!prorate })
  revalidatePath('/admin')
  revalidatePath('/admin/analytics')
    return result
  })
}

export async function getProrationForUser(
  userId: string,
  planId: string,
  billingCycle: 'monthly' | 'annual' = 'monthly'
): Promise<ActionResult<R<typeof H.getProrationForUser>>> {
  return safe(async () => {
    return rpc<R<typeof H.getProrationForUser>>('admin', 'getProrationForUser', userId, planId, billingCycle)
  })
}

export async function logAudit(input: AuditEntryInput): Promise<ActionResult<R<typeof H.logAudit>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.logAudit>>('admin', 'logAudit', input)
    return result
  })
}

export async function getAdminAuditLog(opts?: {
  targetUserId?: string
  action?: string
  limit?: number
}): Promise<ActionResult<R<typeof H.getAdminAuditLog>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.getAdminAuditLog>>('admin', 'getAdminAuditLog', opts)
    return result
  })
}

export async function getUserNotes(userId: string): Promise<ActionResult<R<typeof H.getUserNotes>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.getUserNotes>>('admin', 'getUserNotes', userId)
    return result
  })
}

export async function addUserNote(
  userId: string,
  note: string,
  adminId?: string,
): Promise<ActionResult<R<typeof H.addUserNote>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.addUserNote>>('admin', 'addUserNote', userId, note, adminId)
  revalidatePath('/admin')
    return result
  })
}

export async function updateUserInfo(
  userId: string,
  displayName: string,
  email: string,
): Promise<ActionResult<R<typeof H.updateUserInfo>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.updateUserInfo>>('admin', 'updateUserInfo', userId, displayName, email)
  revalidatePath('/admin')
    return result
  })
}

export async function deleteUser(userId: string): Promise<ActionResult<R<typeof H.deleteUser>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.deleteUser>>('admin', 'deleteUser', userId)
  revalidatePath('/admin')
    return result
  })
}

export async function getAdminAnalytics(): Promise<ActionResult<R<typeof H.getAdminAnalytics>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.getAdminAnalytics>>('admin', 'getAdminAnalytics')
    return result
  })
}

export async function isAdminUser(userId: string): Promise<ActionResult<R<typeof H.isAdminUser>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.isAdminUser>>('admin', 'isAdminUser', userId)
    return result
  })
}

export async function getAdminWorkspaces(
  page = 1,
  limit = 20,
  search?: string,
  status?: string
): Promise<ActionResult<R<typeof H.getAdminWorkspaces>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.getAdminWorkspaces>>('admin', 'getAdminWorkspaces', page, limit, search, status)
    return result
  })
}

export async function setUserSuspended(userId: string, suspend: boolean, reason?: string) {
  try {
    const result = await rpc<R<typeof H.setUserSuspended>>('admin', 'setUserSuspended', userId, suspend, reason)
    return result
  } catch (err) {
    console.error('setUserSuspended RPC failed:', err)
    throw err
  }
}

export async function adminResendVerification(userId: string) {
  try {
    const result = await rpc<R<typeof H.adminResendVerification>>('admin', 'adminResendVerification', userId)
    return result
  } catch (err) {
    console.error('adminResendVerification RPC failed:', err)
    throw err
  }
}

export async function impersonateUser(userId: string) {
  try {
    const result = await rpc<R<typeof H.impersonateUser>>('admin', 'impersonateUser', userId)
    return result
  } catch (err) {
    console.error('impersonateUser RPC failed:', err)
    throw err
  }
}

export async function getAdminWorkspaceDetails(workspaceId: string) {
  try {
    const result = await rpc<R<typeof H.getAdminWorkspaceDetails>>('admin', 'getAdminWorkspaceDetails', workspaceId)
    return result
  } catch (err) {
    console.error('getAdminWorkspaceDetails RPC failed:', err)
    throw err
  }
}

export async function adminSetWorkspaceStatus(
  workspaceId: string,
  action: 'suspend' | 'unsuspend' | 'archive' | 'restore',
  adminId: string,
  reason?: string
): Promise<ActionResult<R<typeof H.adminSetWorkspaceStatus>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.adminSetWorkspaceStatus>>('admin', 'adminSetWorkspaceStatus', workspaceId, action, adminId, reason)
    return result
  })
}

export async function getAdminPayments(
  page = 1,
  limit = 20,
  status?: string
): Promise<ActionResult<R<typeof H.getAdminPayments>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.getAdminPayments>>('admin', 'getAdminPayments', page, limit, status)
    return result
  })
}

export interface AiUsageStats {
  requests: number
  inputTokens: number
  outputTokens: number
  last30Days: number
  byWorkspace: { workspaceId: string | null; name: string; requests: number; inputTokens: number; outputTokens: number }[]
}

export async function getAiUsageStats(): Promise<ActionResult<AiUsageStats>> {
  return safe(async () => rpc<AiUsageStats>('ai', 'getAiUsageStats'))
}

export async function getAdminPublishingStats(): Promise<ActionResult<R<typeof H.getAdminPublishingStats>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.getAdminPublishingStats>>('admin', 'getAdminPublishingStats')
    return result
  })
}

export async function getAdminSubscriptions(
  page = 1,
  limit = 20,
  status?: string,
  planId?: string
): Promise<ActionResult<R<typeof H.getAdminSubscriptions>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.getAdminSubscriptions>>('admin', 'getAdminSubscriptions', page, limit, status, planId)
    return result
  })
}

export async function getSystemSettings(): Promise<ActionResult<R<typeof H.getSystemSettings>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.getSystemSettings>>('admin', 'getSystemSettings')
    return result
  })
}

export async function updateSystemSetting(
  key: string,
  value: unknown,
  adminId: string
): Promise<ActionResult<R<typeof H.updateSystemSetting>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.updateSystemSetting>>('admin', 'updateSystemSetting', key, value, adminId)
  revalidateTag('subscription-settings', 'max')
  revalidateTag('platform-name', 'max')
    return result
  })
}

export async function getAdminAllPlans(): Promise<ActionResult<R<typeof H.getAdminAllPlans>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.getAdminAllPlans>>('admin', 'getAdminAllPlans')
    return result
  })
}

export async function upsertPlan(
  id: string | null,
  data: {
    name: string
    priceEgp: number
    priceEgpAnnual?: number | null
    workspaceLimit: number
    postsPerMonth: number
    storageMb: number
    channelsLimit?: number
    isActive: boolean
    trialDays: number
    features?: Record<string, unknown>
  },
  adminId: string
): Promise<ActionResult<R<typeof H.upsertPlan>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.upsertPlan>>('admin', 'upsertPlan', id, data, adminId)
    return result
  })
}

export async function enableUploadPostWebhooks(): Promise<ActionResult<{ ok: boolean; url?: string; error?: string }>> {
  return safe(async () => rpc<{ ok: boolean; url?: string; error?: string }>('admin', 'enableUploadPostWebhooks'))
}

export type UploadPostOverview = {
  configured: boolean
  profiles: number | null
  status: 'ok' | 'error' | 'unconfigured'
  error?: string
  usage?: { plan: string | null; unlimited: boolean; used: number | null; limit: number | null; remaining: number | null; resetsAt: string | null }
}

export async function getUploadPostOverview(): Promise<ActionResult<UploadPostOverview>> {
  return safe(async () => rpc<UploadPostOverview>('admin', 'uploadPostOverview'))
}

export async function setUploadPostKey(
  key: string,
): Promise<ActionResult<{ configured: boolean; profiles: number | null; verified: boolean; error?: string }>> {
  return safe(async () => rpc<{ configured: boolean; profiles: number | null; verified: boolean; error?: string }>('admin', 'setUploadPostKey', key))
}

export type ChannelBillingOverview = { enabled: boolean; prices: { default: number; networks: Record<string, number> } }

export async function getChannelBilling(): Promise<ActionResult<ChannelBillingOverview>> {
  return safe(async () => rpc<ChannelBillingOverview>('admin', 'channelBillingOverview'))
}

export async function setChannelBillingEnabled(enabled: boolean): Promise<ActionResult<{ enabled: boolean }>> {
  return safe(async () => rpc<{ enabled: boolean }>('admin', 'setChannelBillingEnabled', enabled))
}

export async function getGlobalAuditLog(
  page = 1,
  limit = 50,
  filters?: { action?: string; adminId?: string; targetUserId?: string }
): Promise<ActionResult<R<typeof H.getGlobalAuditLog>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.getGlobalAuditLog>>('admin', 'getGlobalAuditLog', page, limit, filters)
    return result
  })
}

export async function adminGrantManualSubscription(
  userId: string,
  planName: 'pro',
  billingCycle: 'monthly' | 'annual',
  adminId: string,
  reason: string
): Promise<ActionResult<R<typeof H.adminGrantManualSubscription>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.adminGrantManualSubscription>>('admin', 'adminGrantManualSubscription', userId, planName, billingCycle, adminId, reason)
    return result
  })
}

export async function activateManualSubscription(
  userId: string,
  data: ManualSubscriptionInput,
): Promise<ActionResult<R<typeof H.activateManualSubscription>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.activateManualSubscription>>('admin', 'activateManualSubscription', userId, data)
  revalidatePath('/admin')
  revalidatePath('/admin/analytics')
    return result
  })
}

export async function cancelManualSubscription(
  userId: string,
  note?: string,
): Promise<ActionResult<R<typeof H.cancelManualSubscription>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.cancelManualSubscription>>('admin', 'cancelManualSubscription', userId, note)
  revalidatePath('/admin')
    return result
  })
}

export async function extendManualSubscription(
  userId: string,
  days: number,
  note?: string,
  customEndDate?: string,
): Promise<ActionResult<R<typeof H.extendManualSubscription>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.extendManualSubscription>>('admin', 'extendManualSubscription', userId, days, note, customEndDate)
  revalidatePath('/admin')
    return result
  })
}

export async function adminCreateRenewalInvoice(
  subscriptionId: string,
  billingCycle: 'monthly' | 'annual',
  amountEgp?: number,
): Promise<ActionResult<R<typeof H.adminCreateRenewalInvoice>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.adminCreateRenewalInvoice>>('admin', 'adminCreateRenewalInvoice', subscriptionId, billingCycle, amountEgp)
    revalidatePath('/admin/subscriptions')
    return result
  })
}

export async function adminRefundPayment(
  paymentId: string,
  amountEgp?: number,
  reason?: string,
): Promise<ActionResult<R<typeof H.adminRefundPayment>>> {
  return safe(async () => {
    const result = await rpc<R<typeof H.adminRefundPayment>>('admin', 'adminRefundPayment', paymentId, amountEgp, reason)
    revalidatePath('/admin/subscriptions')
    revalidatePath('/admin/revenue')
    return result
  })
}

