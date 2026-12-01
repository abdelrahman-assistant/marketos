import { getPlatformPublishing } from '@/lib/actions/social'
import { PublishingAdminClient } from './PublishingAdminClient'

export default async function PublishingAdminPage() {
  const r = await getPlatformPublishing()
  const rows = r.ok ? r.data : []
  return <PublishingAdminClient initial={rows} />
}
