import { getAdminWorkspaces } from '@/lib/actions/admin'
import { must, mustAsync } from '@/lib/action-result'
import { WorkspacesClient } from './WorkspacesClient'

export default async function WorkspacesAdminPage() {
  const initialData = must(await getAdminWorkspaces(1, 20))

  return <WorkspacesClient initialData={initialData} />
}
