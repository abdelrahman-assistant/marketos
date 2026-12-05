import { NextResponse } from 'next/server'
import { updateUserInfo, updateUserPlan, getProrationForUser, getAllPlans, deleteUser, adminGrantManualSubscription, setUserSuspended, adminResendVerification } from '@/lib/actions/admin'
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
  const billingCycle: 'monthly' | 'annual' = body.billingCycle === 'annual' ? 'annual' : 'monthly'
  const prorate = body.prorate !== false

  if (body.action === 'proration_preview') {
    if (!planName) return NextResponse.json({ error: 'planName is required' }, { status: 400 })
    const plans = await getAllPlans()
    const plan = plans.data?.find((p: { name: string }) => p.name === planName)
    if (!plan) return NextResponse.json({ error: `Unknown plan: ${planName}` }, { status: 400 })
    const preview = await getProrationForUser(userId, plan.id, billingCycle)
    if (preview.error) return NextResponse.json({ error: preview.error }, { status: 400 })
    return NextResponse.json({ proration: preview.data?.proration ?? null })
  }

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
      const planResult = await updateUserPlan(userId, plan.id, reason, admin.id, billingCycle, prorate)
      if (planResult.error) {
        return NextResponse.json({ error: planResult.error }, { status: 400 })
      }
      return NextResponse.json({ success: true, proration: planResult.data?.proration ?? null })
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
