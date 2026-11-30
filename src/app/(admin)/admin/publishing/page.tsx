import { getPlatformPublishing } from '@/lib/actions/social'
import { PublishingAdminClient } from './PublishingAdminClient'

export default async function PublishingAdminPage() {
  const rows = await getPlatformPublishing()
  return <PublishingAdminClient initial={rows} />
}
