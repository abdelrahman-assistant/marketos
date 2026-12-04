import { getAdminUsers, getAdminAllPlans } from '@/lib/actions/admin'
import { must, mustAsync } from '@/lib/action-result'
import { UsersClient } from './UsersClient'

export default async function UsersAdminPage() {
  const initialData = must(await getAdminUsers(1, 20))
  const plans = await mustAsync(getAdminAllPlans()).catch(() => [])

  return (
    <UsersClient
      initialData={initialData}
      plans={plans.map((p) => ({ name: p.name, isActive: p.isActive }))}
    />
  )
}
