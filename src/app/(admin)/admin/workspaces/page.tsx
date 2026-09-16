import { getAdminWorkspaces } from '@/lib/actions/admin'
import { WorkspacesClient } from './WorkspacesClient'

export default async function WorkspacesAdminPage() {
  const initialData = await getAdminWorkspaces(1, 20)

  return <WorkspacesClient initialData={initialData} />
}
