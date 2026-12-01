import { NextResponse } from 'next/server'
import { getUserWorkspaces } from '@/lib/actions/admin'
import { mustAsync } from '@/lib/action-result'
import { getCurrentUser, isAdminUser } from '@/lib/auth'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  const user = await getCurrentUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (!(await isAdminUser(user.id))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { userId } = await params

  try {
    const workspaces = await mustAsync(getUserWorkspaces(userId))
    return NextResponse.json(workspaces)
  } catch {
    return NextResponse.json({ error: 'Failed to fetch user workspaces' }, { status: 500 })
  }
}
