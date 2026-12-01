import { NextResponse } from 'next/server'
import { rpc } from '@/lib/api-client'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const months = Number(searchParams.get('months') || 12)
  try {
    const csv = await rpc<string>('admin', 'exportFinanceCsv', months)
    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="marketos-finance-payments.csv"',
      },
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error'
    const status = message === 'Unauthorized' ? 401 : message === 'Forbidden' ? 403 : 500
    return NextResponse.json({ error: message }, { status })
  }
}
