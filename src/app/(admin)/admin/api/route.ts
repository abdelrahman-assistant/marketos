import { NextResponse } from 'next/server'
import { getAdminUsers, isAdminUser } from '@/lib/actions/admin'
import { getCurrentUser } from '@/lib/auth'

export async function GET(request: Request) {
  const user = await getCurrentUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (!(await isAdminUser(user.id))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const page = parseInt(searchParams.get('page') || '1')
  const search = searchParams.get('search') || undefined
  const plan = searchParams.get('plan') || undefined

  try {
    const usersData = await getAdminUsers(page, 20, search, plan)
    return NextResponse.json(usersData)
  } catch {
    return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 })
  }
}
