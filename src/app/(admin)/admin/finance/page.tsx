import { rpc } from '@/lib/api-client'
import { FinanceClient, type FinanceReport } from './FinanceClient'
import { getPaymentEnvironment } from '@/lib/payments/env'

export const dynamic = 'force-dynamic'

export default async function FinanceAdminPage() {
  const report = await rpc<FinanceReport>('admin', 'adminFinanceReport', 12)
  return <FinanceClient initialReport={report} paymentEnv={await getPaymentEnvironment()} />
}
