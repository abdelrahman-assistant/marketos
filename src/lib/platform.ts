import { cache } from 'react'
import { createAdminClient } from '@/lib/supabase/server'

export const getPlatformName = cache(async () => {
  try {
    const supabase = createAdminClient()
    const { data } = await supabase
      .from('system_settings')
      .select('value')
      .eq('key', 'platform.name')
      .maybeSingle()

    const name = data?.value
    if (typeof name === 'string' && name.trim()) return name.trim()
  } catch {
    // fall through to env/default
  }

  return process.env.NEXT_PUBLIC_APP_NAME || 'PortfolioHub'
})
