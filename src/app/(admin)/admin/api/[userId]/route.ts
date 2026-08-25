import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { updateUserInfo, updateUserPlan, getAllPlans, deleteUser, isAdminUser } from '@/lib/actions/admin'

async function requireAdmin() {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null
  if (!(await isAdminUser(user.id))) return null
  return user
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  const admin = await requireAdmin()
  if (!admin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { userId } = await params
  const { displayName, email, planName, reason } = await request.json()

  // Guard against an admin locking themselves out: changing your own email
  // triggers a Supabase confirmation email to the new address.
  if (admin.id === userId && email && email !== admin.email) {
    return NextResponse.json(
      { error: 'You cannot change your own email address.' },
      { status: 400 }
    )
  }

  try {
    const result = await updateUserInfo(userId, displayName, email)
    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: 400 })
    }

    if (planName) {
      const plans = await getAllPlans()
      const plan = plans.find((p) => p.name === planName)
      if (!plan) {
        return NextResponse.json({ error: `Unknown plan: ${planName}` }, { status: 400 })
      }
      const planResult = await updateUserPlan(userId, plan.id, reason, admin.id)
      if (planResult.error) {
        return NextResponse.json({ error: planResult.error }, { status: 400 })
      }
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update user' }, { status: 500 })
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  const admin = await requireAdmin()
  if (!admin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { userId } = await params

  try {
    const result = await deleteUser(userId)
    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: 400 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete user' }, { status: 500 })
  }
}
