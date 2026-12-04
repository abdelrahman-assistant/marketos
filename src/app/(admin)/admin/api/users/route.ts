import { NextResponse } from 'next/server'
import { getCurrentUser, isAdminUser } from '@/lib/auth'
import { getAdminUsers } from '@/lib/actions/admin'
import { mustAsync } from '@/lib/action-result'

export async function GET(req: Request) {
  const user = await getCurrentUser()
  if (!user || !(await isAdminUser(user.id))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { searchParams } = new URL(req.url)
  const page = parseInt(searchParams.get('page') || '1', 10)
  const search = searchParams.get('search') || undefined
  const plan = searchParams.get('plan') || undefined

  try {
    const data = await mustAsync(getAdminUsers(page, 20, search, plan))
    return NextResponse.json(data)
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message || 'Failed to fetch users' }, { status: 500 })
  }
}
