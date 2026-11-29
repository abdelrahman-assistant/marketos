import { unstable_cache } from 'next/cache'
import { rpcPublic } from '@/lib/api-client'

export { SUBSCRIPTION_SETTINGS_DEFAULTS, type SubscriptionSettings } from './subscription-settings-defaults'
import { SUBSCRIPTION_SETTINGS_DEFAULTS, type SubscriptionSettings } from './subscription-settings-defaults'

export const getSubscriptionSettings = unstable_cache(
  async (): Promise<SubscriptionSettings> => {
    try {
      return await rpcPublic<SubscriptionSettings>('app', 'readSubscriptionSettings')
    } catch {
      return { ...SUBSCRIPTION_SETTINGS_DEFAULTS }
    }
  },
  ['subscription-settings'],
  { revalidate: 300, tags: ['subscription-settings'] },
)
