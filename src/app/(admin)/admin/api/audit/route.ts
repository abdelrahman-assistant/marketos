import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { getGlobalAuditLog } from '@/lib/actions/admin'
import { mustAsync } from '@/lib/action-result'
import { isAdminUser } from '@/lib/auth'

export async function GET(req: Request) {
  const user = await getCurrentUser()
  if (!user || !(await isAdminUser(user.id))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { searchParams } = new URL(req.url)
  const page = parseInt(searchParams.get('page') || '1', 10)
  const limit = parseInt(searchParams.get('limit') || '50', 10)
  const action = searchParams.get('action') || undefined
  const adminId = searchParams.get('adminId') || undefined
  const targetUserId = searchParams.get('targetUserId') || undefined

  try {
    const data = await mustAsync(getGlobalAuditLog(page, limit, { action, adminId, targetUserId }))
    return NextResponse.json(data)
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message || 'Failed to fetch audit log' }, { status: 500 })
  }
}
