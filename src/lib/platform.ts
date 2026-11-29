import { unstable_cache } from 'next/cache'
import { rpcPublic } from '@/lib/api-client'

export const getPlatformName = unstable_cache(async () => {
  try {
    const name = await rpcPublic<string | null>('app', 'readPlatformName')
    if (name) return name
  } catch {
    // fall through to env/default
  }

  return process.env.NEXT_PUBLIC_APP_NAME || 'MarketOS'
}, ['platform-name'], { revalidate: 300, tags: ['platform-name'] })
