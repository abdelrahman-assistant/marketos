import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization') || ''
    const apiKey = process.env.CRON_API_KEY
    if (apiKey && authHeader !== `Bearer ${apiKey}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const now = new Date()
    const results: { id: string; action: string }[] = []

    const expiredGraceSubs = await prisma.subscription.findMany({
      where: {
        status: { in: ['canceled', 'expired'] },
        gracePeriodEndsAt: { not: null, lt: now },
      },
      select: { id: true, userId: true, planId: true },
    })

    if (expiredGraceSubs.length > 0) {
      const freePlan = await prisma.plan.findFirst({
        where: { name: 'free', isActive: true },
        select: { id: true },
      })

      if (freePlan) {
        for (const sub of expiredGraceSubs) {
          await prisma.subscription.update({
            where: { id: sub.id },
            data: { status: 'expired', planId: freePlan.id },
          })

          await prisma.subscriptionEvent.create({
            data: {
              subscriptionId: sub.id,
              eventType: 'downgraded',
              fromStatus: 'canceled',
              toStatus: 'expired',
              fromPlanId: sub.planId,
              toPlanId: freePlan.id,
              createdBy: sub.userId,
              metadata: { reason: 'grace_period_ended', auto_downgrade: true },
            },
          })

          results.push({ id: sub.id, action: 'downgraded_to_free' })
        }
      }
    }

    const expiredActiveSubs = await prisma.subscription.findMany({
      where: { status: 'active', expiresAt: { lt: now } },
      select: { id: true, userId: true, planId: true },
    })

    if (expiredActiveSubs.length > 0) {
      for (const sub of expiredActiveSubs) {
        await prisma.subscription.update({
          where: { id: sub.id },
          data: { status: 'expired' },
        })

        await prisma.subscriptionEvent.create({
          data: {
            subscriptionId: sub.id,
            eventType: 'expired',
            fromStatus: 'active',
            toStatus: 'expired',
            fromPlanId: sub.planId,
            toPlanId: null,
            createdBy: sub.userId,
            metadata: { reason: 'subscription_expired' },
          },
        })

        results.push({ id: sub.id, action: 'expired' })
      }
    }

    return NextResponse.json({ processed: results.length, results })
  } catch (err) {
    console.error('Check-expired error:', err)
    return NextResponse.json({ error: 'Cron processing failed' }, { status: 500 })
  }
}

export const POST = GET
