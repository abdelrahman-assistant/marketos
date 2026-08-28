import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { createPaymentIntent } from '@/lib/payments/paymob'
import { getCurrentUser } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { planName } = await request.json() as { planName: string }

    if (!planName || !['starter', 'pro'].includes(planName)) {
      return NextResponse.json({ error: 'Invalid plan' }, { status: 400 })
    }

    const planRow = await prisma.plan.findFirst({ where: { name: planName } })

    if (!planRow) {
      return NextResponse.json({ error: 'Plan not found' }, { status: 400 })
    }

    const { checkoutUrl, paymentId } = await createPaymentIntent(
      planName,
      user.email ?? undefined,
      user.displayName ?? user.email?.split('@')[0] ?? 'User',
    )

    const existing = await prisma.subscription.findFirst({
      where: { userId: user.id, status: { in: ['active', 'pending'] } },
    })

    if (existing) {
      await prisma.subscription.update({
        where: { id: existing.id },
        data: {
          planId: planRow.id,
          status: 'pending',
          paymentProvider: 'paymob',
          paymentId,
        },
      })
    } else {
      await prisma.subscription.create({
        data: {
          userId: user.id,
          planId: planRow.id,
          status: 'pending',
          paymentProvider: 'paymob',
          paymentId,
        },
      })
    }

    return NextResponse.json({ checkoutUrl })
  } catch (err) {
    console.error('Payment creation error:', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Payment failed' }, { status: 500 })
  }
}
