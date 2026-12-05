import { NextResponse } from 'next/server'
import { getCurrentUser, isAdminUser } from '@/lib/auth'
import { getAdminSubscriptions, cancelManualSubscription, extendManualSubscription, adminCreateRenewalInvoice, adminRefundPayment } from '@/lib/actions/admin'
import { mustAsync } from '@/lib/action-result'

export async function GET(req: Request) {
  const user = await getCurrentUser()
  if (!user || !(await isAdminUser(user.id))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { searchParams } = new URL(req.url)
  const page = parseInt(searchParams.get('page') || '1', 10)
  const status = searchParams.get('status') || undefined

  try {
    const data = await mustAsync(getAdminSubscriptions(page, 20, status))
    return NextResponse.json(data)
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message || 'Failed to fetch subscriptions' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  const user = await getCurrentUser()
  if (!user || !(await isAdminUser(user.id))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  try {
    const body = await req.json()
    const { userId, action, days, note, subscriptionId, billingCycle, paymentId, amountEgp, reason } = body as {
      userId?: string
      action?: string
      days?: number
      note?: string
      subscriptionId?: string
      billingCycle?: string
      paymentId?: string
      amountEgp?: number
      reason?: string
    }

    if (!action) {
      return NextResponse.json({ error: 'Invalid parameters' }, { status: 400 })
    }

    // Invoice renewal works on the subscription, not the user: it needs the
    // exact row the admin clicked, including a canceled or past-due one.
    if (action === 'invoice') {
      if (!subscriptionId) {
        return NextResponse.json({ error: 'Invalid parameters' }, { status: 400 })
      }
      const cycle: 'monthly' | 'annual' = billingCycle === 'annual' ? 'annual' : 'monthly'
      const override = typeof amountEgp === 'number' && amountEgp > 0 ? amountEgp : undefined
      const result = await adminCreateRenewalInvoice(subscriptionId, cycle, override)
      if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 })
      return NextResponse.json(result.data)
    }

    // Refund works on a payment, not a user or a subscription.
    if (action === 'refund') {
      if (!paymentId) {
        return NextResponse.json({ error: 'Invalid parameters' }, { status: 400 })
      }
      const amount = typeof amountEgp === 'number' && amountEgp > 0 ? amountEgp : undefined
      const result = await adminRefundPayment(paymentId, amount, reason)
      if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 })
      return NextResponse.json(result.data)
    }

    if (!userId) {
      return NextResponse.json({ error: 'Invalid parameters' }, { status: 400 })
    }

    if (action === 'extend') {
      const amount = Number(days)
      if (!Number.isFinite(amount) || amount <= 0 || amount > 400) {
        return NextResponse.json({ error: 'Invalid number of days' }, { status: 400 })
      }
      const result = await mustAsync(extendManualSubscription(userId, amount, note))
      return NextResponse.json(result)
    }

    if (action === 'cancel') {
      const result = await mustAsync(cancelManualSubscription(userId, note))
      return NextResponse.json(result)
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message || 'Action failed' }, { status: 500 })
  }
}
