'use server'

import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/server'
import { requirePlatformAdmin } from './admin-workspaces'
import { AuditService } from '@/lib/services/AuditService'

export async function getGeneralSettings() {
  await requirePlatformAdmin()
  const supabase = createAdminClient()

  const { data } = await supabase
    .from('system_settings')
    .select('key, value')
    .in('key', ['platform.name', 'platform.support_email'])

  const settings = new Map((data || []).map((s) => [s.key, s.value as string]))

  return {
    platformName: settings.get('platform.name') || process.env.NEXT_PUBLIC_APP_NAME || 'MarketOS',
    supportEmail: settings.get('platform.support_email') || process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'support@marketos.com',
  }
}

export async function saveGeneralSetting(key: string, value: string) {
  const { supabase, user } = await requirePlatformAdmin()
  try {
    const validKeys = ['platform.name', 'platform.support_email']
    if (!validKeys.includes(key)) throw new Error('Invalid setting key')

    const { error } = await supabase
      .from('system_settings')
      .upsert(
        { key, value, type: 'string', updated_by: user.id, updated_at: new Date().toISOString() },
        { onConflict: 'key' },
      )

    if (error) throw new Error(error.message)

    await AuditService.log(supabase, 'update_setting', 'system_settings', null, { key, value }, user.id)

    revalidatePath('/owner/settings')
  } catch (e) {
    await AuditService.logError(supabase, 'update_setting', 'system_settings', null, e, { key }, user.id)
    throw e
  }
}

export async function resetPlatformData() {
  const { supabase, user } = await requirePlatformAdmin()
  try {
    const tables = ['publish_logs', 'media', 'content', 'campaign_content', 'campaigns', 'workspace_members']
    for (const table of tables) {
      const { error } = await supabase.from(table as any).delete().neq('id', '00000000-0000-0000-0000-000000000000')
      if (error) throw new Error(`Failed to clear ${table}: ${error.message}`)
    }

    await AuditService.log(supabase, 'reset_platform_data', 'platform', null, { tables_cleared: tables }, user.id)

    revalidatePath('/owner')

    return { success: true }
  } catch (e) {
    await AuditService.logError(supabase, 'reset_platform_data', 'platform', null, e, {}, user.id)
    throw e
  }
}
