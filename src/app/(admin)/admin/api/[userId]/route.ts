import { NextResponse } from 'next/server'
import { updateUserInfo, updateUserPlan, getAllPlans, deleteUser, adminGrantManualSubscription, setUserSuspended, adminResendVerification, grantTrial } from '@/lib/actions/admin'
import { getCurrentUser, isAdminUser } from '@/lib/auth'

async function requireAdmin() {
  const user = await getCurrentUser()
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
  const body = await request.json()

  if (body.action === 'grant_subscription') {
    const { billingCycle = 'monthly', reason = 'Manual grant by admin' } = body
    const grant = await adminGrantManualSubscription(userId, 'pro', billingCycle, admin.id, reason)
    if (!grant.ok) {
      return NextResponse.json({ error: grant.error || 'Grant failed' }, { status: 400 })
    }
    return NextResponse.json({ success: true })
  }

  const { displayName, email, planName, reason } = body

  // Guard against an admin locking themselves out: changing your own email
  // triggers a confirmation email to the new address.
  if (admin.id === userId && email && email !== admin.email) {
    return NextResponse.json(
      { error: 'You cannot change your own email address.' },
      { status: 400 }
    )
  }

  try {
    if (displayName !== undefined || email !== undefined) {
      const result = await updateUserInfo(userId, displayName, email)
      if (result.error) {
        return NextResponse.json({ error: result.error }, { status: 400 })
      }
    }

    if (planName) {
      const plans = await getAllPlans()
      const plan = plans.data?.find((p: { name: string }) => p.name === planName)
      if (!plan) {
        return NextResponse.json({ error: `Unknown plan: ${planName}` }, { status: 400 })
      }
      const planResult = await updateUserPlan(userId, plan.id, reason, admin.id)
      if (planResult.error) {
        return NextResponse.json({ error: planResult.error }, { status: 400 })
      }
    }

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Failed to update user' }, { status: 500 })
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  const admin = await requireAdmin()
  if (!admin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { userId } = await params
  const body = await request.json()

  if (body.action === 'grant_subscription') {
    const { billingCycle = 'monthly', reason = 'Manual grant by admin' } = body
    const grant = await adminGrantManualSubscription(userId, 'pro', billingCycle, admin.id, reason)
    if (!grant.ok) {
      return NextResponse.json({ error: grant.error || 'Grant failed' }, { status: 400 })
    }
    return NextResponse.json({ success: true })
  }

  if (body.action === 'suspend' || body.action === 'unsuspend') {
    if (admin.id === userId) {
      return NextResponse.json({ error: 'You cannot suspend your own account.' }, { status: 400 })
    }
    const result = await setUserSuspended(userId, body.action === 'suspend', body.reason || '')
    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: 400 })
    }
    return NextResponse.json({ success: true })
  }

  if (body.action === 'resend_verification') {
    const result = await adminResendVerification(userId)
    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: 400 })
    }
    return NextResponse.json({ success: true })
  }

  if (body.action === 'grant_trial') {
    const plans = await getAllPlans()
    const plan = plans.data?.find((p: { name: string }) => p.name === (body.planName || 'pro'))
      || plans.data?.find((p: { name: string }) => p.name !== 'free')
    if (!plan) {
      return NextResponse.json({ error: 'No plan available for trial' }, { status: 400 })
    }
    const days = Math.min(Math.max(parseInt(String(body.days), 10) || 14, 1), 90)
    const result = await grantTrial(userId, plan.id, days)
    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: 400 })
    }
    return NextResponse.json({ success: true })
  }

  return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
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
  if (admin.id === userId) {
    return NextResponse.json({ error: 'You cannot delete your own account.' }, { status: 400 })
  }

  try {
    const result = await deleteUser(userId)
    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: 400 })
    }

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Failed to delete user' }, { status: 500 })
  }
}
