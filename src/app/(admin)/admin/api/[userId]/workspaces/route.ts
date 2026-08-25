import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { getUserWorkspaces, isAdminUser } from '@/lib/actions/admin'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (!(await isAdminUser(user.id))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { userId } = await params

  try {
    const workspaces = await getUserWorkspaces(userId)
    return NextResponse.json(workspaces)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch user workspaces' }, { status: 500 })
  }
}
