import { getAdminSubscriptions } from '@/lib/actions/admin'
import { must } from '@/lib/action-result'
import { SubscriptionsClient } from './SubscriptionsClient'

export default async function SubscriptionsAdminPage() {
  const initialData = must(await getAdminSubscriptions(1, 20))

  return <SubscriptionsClient initialData={initialData} />
}
