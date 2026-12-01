import { getGlobalAuditLog } from '@/lib/actions/admin'
import { must, mustAsync } from '@/lib/action-result'
import { AuditClient } from './AuditClient'

export default async function AuditAdminPage() {
  const initialData = must(await getGlobalAuditLog(1, 25))

  return <AuditClient initialData={initialData} />
}
