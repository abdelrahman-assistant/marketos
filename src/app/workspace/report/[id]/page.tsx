import { requireUser } from '@/lib/guards'
import { getMonthlyReport } from '@/lib/actions/reports'
import { ReportView } from './ReportView'

export const metadata = { title: 'Monthly report' }

export default async function ReportPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ month?: string }> }) {
  await requireUser()
  const { id } = await params
  const { month } = await searchParams
  const report = await getMonthlyReport(id, month)
  return <ReportView report={report} />
}
