'use server'

import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { requirePlatformAdmin } from './admin-workspaces'
import { AuditService } from '@/lib/services/AuditService'
import type { FeatureFlag, FeatureFlagCreateData, FeatureFlagUpdateData } from '@/types/feature-flags'

export async function getAllFeatureFlags(): Promise<FeatureFlag[]> {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const { data, error } = await supabase
    .from('feature_flags')
    .select('*')
    .order('key', { ascending: true })

  if (error) throw new Error(error.message)
  return (data || []) as FeatureFlag[]
}

export async function getFeatureFlag(key: string): Promise<FeatureFlag | null> {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const { data, error } = await supabase
    .from('feature_flags')
    .select('*')
    .eq('key', key)
    .maybeSingle()

  if (error) throw new Error(error.message)
  return data as FeatureFlag | null
}

export async function updateFeatureFlag(key: string, data: FeatureFlagUpdateData) {
  const { supabase, user } = await requirePlatformAdmin()

  const { error } = await supabase
    .from('feature_flags')
    .update({ ...data, updated_at: new Date().toISOString() })
    .eq('key', key)

  if (error) throw new Error(error.message)

  await AuditService.log(supabase, 'feature_flag.update', 'feature_flag', key, { key, ...data } as Record<string, unknown>, user.id)
  revalidatePath('/owner/feature-flags')
}

export async function createFeatureFlag(data: FeatureFlagCreateData) {
  const { supabase, user } = await requirePlatformAdmin()

  const { error } = await supabase
    .from('feature_flags')
    .insert({
      key: data.key,
      value: data.value,
      description: data.description || null,
    })

  if (error) throw new Error(error.message)

  await AuditService.log(supabase, 'feature_flag.create', 'feature_flag', data.key, data as unknown as Record<string, unknown>, user.id)
  revalidatePath('/owner/feature-flags')
}

export async function deleteFeatureFlag(key: string) {
  const { supabase, user } = await requirePlatformAdmin()

  const { error } = await supabase
    .from('feature_flags')
    .delete()
    .eq('key', key)

  if (error) throw new Error(error.message)

  await AuditService.log(supabase, 'feature_flag.delete', 'feature_flag', key, { key } as Record<string, unknown>, user.id)
  revalidatePath('/owner/feature-flags')
}
