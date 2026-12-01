import { NextResponse } from 'next/server'
import { rpc } from '@/lib/api-client'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const months = Number(searchParams.get('months') || 12)
  try {
    const report = await rpc('admin', 'adminFinanceReport', months)
    return NextResponse.json(report)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error'
    const status = message === 'Unauthorized' ? 401 : message === 'Forbidden' ? 403 : 500
    return NextResponse.json({ error: message }, { status })
  }
}
