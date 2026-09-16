import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { isAdminUser, getAdminWorkspaces, adminSetWorkspaceStatus } from '@/lib/actions/admin'

export async function GET(req: Request) {
  const user = await getCurrentUser()
  if (!user || !(await isAdminUser(user.id))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { searchParams } = new URL(req.url)
  const page = parseInt(searchParams.get('page') || '1', 10)
  const search = searchParams.get('search') || undefined
  const status = searchParams.get('status') || undefined

  try {
    const data = await getAdminWorkspaces(page, 20, search, status)
    return NextResponse.json(data)
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message || 'Failed to fetch workspaces' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  const user = await getCurrentUser()
  if (!user || !(await isAdminUser(user.id))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  try {
    const { workspaceId, action, reason } = await req.json()
    if (!workspaceId || !['suspend', 'unsuspend', 'archive', 'restore'].includes(action)) {
      return NextResponse.json({ error: 'Invalid parameters' }, { status: 400 })
    }

    await adminSetWorkspaceStatus(workspaceId, action, user.id, reason)
    return NextResponse.json({ success: true })
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message || 'Failed to update workspace status' }, { status: 500 })
  }
}
