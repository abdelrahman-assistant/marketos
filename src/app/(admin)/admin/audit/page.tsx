import { getGlobalAuditLog } from '@/lib/actions/admin'
import { AuditClient } from './AuditClient'

export default async function AuditAdminPage() {
  const initialData = await getGlobalAuditLog(1, 25)

  return <AuditClient initialData={initialData} />
}
