import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { getAdminPayments, getAdminSubscriptions, adminGrantManualSubscription } from '@/lib/actions/admin'
import { mustAsync } from '@/lib/action-result'
import { isAdminUser } from '@/lib/auth'

export async function GET(req: Request) {
  const user = await getCurrentUser()
  if (!user || !(await isAdminUser(user.id))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { searchParams } = new URL(req.url)
  const type = searchParams.get('type') || 'payments'
  const page = parseInt(searchParams.get('page') || '1', 10)
  const status = searchParams.get('status') || undefined
  const planId = searchParams.get('planId') || undefined

  try {
    if (type === 'subscriptions') {
      const data = await mustAsync(getAdminSubscriptions(page, 20, status, planId))
      return NextResponse.json(data)
    }

    const data = await mustAsync(getAdminPayments(page, 20, status))
    return NextResponse.json(data)
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message || 'Failed to fetch revenue data' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  const user = await getCurrentUser()
  if (!user || !(await isAdminUser(user.id))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  try {
    const body = await req.json()
    if (body.action === 'grant_subscription') {
      const { userId, billingCycle = 'monthly', reason = 'Manual grant' } = body
      if (!userId) {
        return NextResponse.json({ error: 'userId is required' }, { status: 400 })
      }
      const grant = await adminGrantManualSubscription(userId, 'pro', billingCycle, user.id, reason)
      if (!grant.ok) {
        return NextResponse.json({ error: grant.error || 'Grant failed' }, { status: 400 })
      }
      return NextResponse.json({ success: true })
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message || 'Failed to execute revenue action' }, { status: 500 })
  }
}
