'use server'

import { revalidatePath, revalidateTag } from 'next/cache'
import { rpc } from '@/lib/api-client'
import type * as H from '@/api/handlers/admin'
import type { Plan } from '@/types'
import type { AdminUser, AdminWorkspace, AdminStats, AuditEntryInput, AdminAuditEntry, AdminUserNote, AdminAnalytics, ManualSubscriptionInput } from '@/api/handlers/admin'
export type { AdminUser, AdminSubscription, AdminWorkspace, AdminStats, SubscriptionRow, AuditEntryInput, AdminAuditEntry, AdminUserNote, AnalyticsSeriesPoint, AnalyticsTopUser, AdminAnalytics, ManualSubscriptionInput } from '@/api/handlers/admin'
type R<F> = F extends (...a: never[]) => Promise<infer T> ? T : never

export async function getAdminStats(): Promise<AdminStats> {
  const result = await rpc<R<typeof H.getAdminStats>>('admin', 'getAdminStats')
  return result
}

export async function getAdminUsers(
  page: number = 1,
  limit: number = 20,
  search?: string,
  planFilter?: string,
) {
  const result = await rpc<R<typeof H.getAdminUsers>>('admin', 'getAdminUsers', page, limit, search, planFilter)
  return result
}

export async function getUserDetails(userId: string): Promise<AdminUser | null> {
  const result = await rpc<R<typeof H.getUserDetails>>('admin', 'getUserDetails', userId)
  return result
}

export async function getAllPlans(): Promise<Plan[]> {
  const result = await rpc<R<typeof H.getAllPlans>>('admin', 'getAllPlans')
  return result
}

export async function getUserWorkspaces(userId: string): Promise<AdminWorkspace[]> {
  const result = await rpc<R<typeof H.getUserWorkspaces>>('admin', 'getUserWorkspaces', userId)
  return result
}

export async function updateUserPlan(
  userId: string,
  planId: string,
  reason?: string,
  adminId?: string,
  billingCycle: 'monthly' | 'annual' = 'monthly'
) {
  const result = await rpc<R<typeof H.updateUserPlan>>('admin', 'updateUserPlan', userId, planId, reason, adminId, billingCycle)
  revalidatePath('/admin')
  revalidatePath('/admin/analytics')
  return result
}

export async function logAudit(input: AuditEntryInput): Promise<void> {
  const result = await rpc<R<typeof H.logAudit>>('admin', 'logAudit', input)
  return result
}

export async function getAdminAuditLog(opts?: {
  targetUserId?: string
  action?: string
  limit?: number
}): Promise<AdminAuditEntry[]> {
  const result = await rpc<R<typeof H.getAdminAuditLog>>('admin', 'getAdminAuditLog', opts)
  return result
}

export async function getUserNotes(userId: string): Promise<AdminUserNote[]> {
  const result = await rpc<R<typeof H.getUserNotes>>('admin', 'getUserNotes', userId)
  return result
}

export async function addUserNote(
  userId: string,
  note: string,
  adminId?: string,
) {
  const result = await rpc<R<typeof H.addUserNote>>('admin', 'addUserNote', userId, note, adminId)
  revalidatePath('/admin')
  return result
}

export async function updateUserInfo(
  userId: string,
  displayName: string,
  email: string,
) {
  const result = await rpc<R<typeof H.updateUserInfo>>('admin', 'updateUserInfo', userId, displayName, email)
  revalidatePath('/admin')
  return result
}

export async function deleteUser(userId: string) {
  const result = await rpc<R<typeof H.deleteUser>>('admin', 'deleteUser', userId)
  revalidatePath('/admin')
  return result
}

export async function getAdminAnalytics(): Promise<AdminAnalytics> {
  const result = await rpc<R<typeof H.getAdminAnalytics>>('admin', 'getAdminAnalytics')
  return result
}

export async function isAdminUser(userId: string): Promise<boolean> {
  const result = await rpc<R<typeof H.isAdminUser>>('admin', 'isAdminUser', userId)
  return result
}

export async function getAdminWorkspaces(
  page = 1,
  limit = 20,
  search?: string,
  status?: string
) {
  const result = await rpc<R<typeof H.getAdminWorkspaces>>('admin', 'getAdminWorkspaces', page, limit, search, status)
  return result
}

export async function adminSetWorkspaceStatus(
  workspaceId: string,
  action: 'suspend' | 'unsuspend' | 'archive' | 'restore',
  adminId: string,
  reason?: string
) {
  const result = await rpc<R<typeof H.adminSetWorkspaceStatus>>('admin', 'adminSetWorkspaceStatus', workspaceId, action, adminId, reason)
  return result
}

export async function getAdminPayments(
  page = 1,
  limit = 20,
  status?: string
) {
  const result = await rpc<R<typeof H.getAdminPayments>>('admin', 'getAdminPayments', page, limit, status)
  return result
}

export async function getAdminSubscriptions(
  page = 1,
  limit = 20,
  status?: string,
  planId?: string
) {
  const result = await rpc<R<typeof H.getAdminSubscriptions>>('admin', 'getAdminSubscriptions', page, limit, status, planId)
  return result
}

export async function getSystemSettings() {
  const result = await rpc<R<typeof H.getSystemSettings>>('admin', 'getSystemSettings')
  return result
}

export async function updateSystemSetting(
  key: string,
  value: unknown,
  adminId: string
) {
  const result = await rpc<R<typeof H.updateSystemSetting>>('admin', 'updateSystemSetting', key, value, adminId)
  revalidateTag('subscription-settings', 'max')
  revalidateTag('platform-name', 'max')
  return result
}

export async function getAdminAllPlans() {
  const result = await rpc<R<typeof H.getAdminAllPlans>>('admin', 'getAdminAllPlans')
  return result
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
    isActive: boolean
    trialDays: number
    features?: Record<string, unknown>
  },
  adminId: string
) {
  const result = await rpc<R<typeof H.upsertPlan>>('admin', 'upsertPlan', id, data, adminId)
  return result
}

export async function getGlobalAuditLog(
  page = 1,
  limit = 50,
  filters?: { action?: string; adminId?: string; targetUserId?: string }
) {
  const result = await rpc<R<typeof H.getGlobalAuditLog>>('admin', 'getGlobalAuditLog', page, limit, filters)
  return result
}

export async function adminGrantManualSubscription(
  userId: string,
  planName: 'pro',
  billingCycle: 'monthly' | 'annual',
  adminId: string,
  reason: string
) {
  const result = await rpc<R<typeof H.adminGrantManualSubscription>>('admin', 'adminGrantManualSubscription', userId, planName, billingCycle, adminId, reason)
  return result
}

export async function activateManualSubscription(
  userId: string,
  data: ManualSubscriptionInput,
) {
  const result = await rpc<R<typeof H.activateManualSubscription>>('admin', 'activateManualSubscription', userId, data)
  revalidatePath('/admin')
  revalidatePath('/admin/analytics')
  return result
}

export async function cancelManualSubscription(
  userId: string,
  note?: string,
) {
  const result = await rpc<R<typeof H.cancelManualSubscription>>('admin', 'cancelManualSubscription', userId, note)
  revalidatePath('/admin')
  return result
}

export async function extendManualSubscription(
  userId: string,
  days: number,
  note?: string,
  customEndDate?: string,
) {
  const result = await rpc<R<typeof H.extendManualSubscription>>('admin', 'extendManualSubscription', userId, days, note, customEndDate)
  revalidatePath('/admin')
  return result
}

