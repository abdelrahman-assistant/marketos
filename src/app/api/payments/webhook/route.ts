import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyWebhookHmac } from '@/lib/payments/paymob'

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text()
    const receivedHmac = request.headers.get('hmac') || request.headers.get('HMAC') || request.headers.get('x-hmac') || ''

    if (!receivedHmac || !(await verifyWebhookHmac(rawBody, receivedHmac))) {
      return NextResponse.json({ error: 'HMAC mismatch' }, { status: 401 })
    }

    const body = JSON.parse(rawBody) as Record<string, unknown>
    const obj = body.obj as Record<string, unknown> | undefined
    if (!obj) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 })
    }

    const order = obj.order as { id: number } | undefined
    const transactionId = obj.id?.toString()
    const paymentId = order?.id?.toString()
    const transactionType = body.type as string
    const isApproved = transactionType === 'transaction.approved' && obj.success === true

    if (!paymentId) {
      return NextResponse.json({ error: 'Missing order ID' }, { status: 400 })
    }

    const existingSub = await prisma.subscription.findFirst({
      where: { paymentId, paymentProvider: 'paymob' },
      select: {
        id: true,
        status: true,
        planId: true,
        userId: true,
        plan: { select: { name: true } },
        user: { select: { email: true, displayName: true } },
      },
    })

    if (!existingSub) {
      return NextResponse.json({ received: true })
    }

    if (existingSub.status === 'active') {
      return NextResponse.json({ received: true })
    }

    const objData = obj.data as Record<string, unknown> | undefined
    const amountCents = objData?.amount_cents ? Number(objData.amount_cents) : null
    const amountEgp = amountCents ? Math.round(amountCents / 100) : null

    if (isApproved) {
      const now = new Date()
      const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)

      await prisma.subscription.update({
        where: { id: existingSub.id },
        data: {
          status: 'active',
          startedAt: now,
          expiresAt,
          amountEgp,
        },
      })

      await prisma.subscriptionEvent.create({
        data: {
          subscriptionId: existingSub.id,
          eventType: 'payment_received',
          fromStatus: existingSub.status,
          toStatus: 'active',
          createdBy: existingSub.userId,
          metadata: {
            payment_provider: 'paymob',
            payment_id: paymentId,
            transaction_id: transactionId,
            amount_cents: amountCents,
          },
        },
      })

      if (amountEgp !== null) {
        await prisma.payment.create({
          data: {
            subscriptionId: existingSub.id,
            userId: existingSub.userId,
            provider: 'paymob',
            orderId: paymentId,
            amountEgp,
            currency: 'EGP',
            status: 'completed',
            metadata: { transaction_id: transactionId },
            completedAt: now,
          },
        })
      }

      // Confirmation emails (never break the webhook on failure)
      try {
        const { sendSubscriptionConfirmed, sendOwnerPayment } = await import('@/lib/resend/send')
        const payerEmail = existingSub.user?.email
        if (payerEmail) {
          const payerName = existingSub.user?.displayName || payerEmail.split('@')[0]
          const planName = existingSub.plan?.name || 'Pro'
          const amount = amountEgp !== null ? `${amountEgp} EGP` : '—'
          const nextBillingDate = expiresAt.toISOString().slice(0, 10)
          await sendSubscriptionConfirmed(payerEmail, {
            name: payerName,
            plan: planName,
            amount,
            nextBillingDate,
          })
          await sendOwnerPayment({
            userName: payerName,
            userEmail: payerEmail,
            amount,
            plan: planName,
            paidAt: now.toISOString(),
          })
        }
      } catch (err) {
        console.error('[email] subscription confirmation failed:', err)
      }
    } else {
      await prisma.subscription.updateMany({
        where: { id: existingSub.id, status: 'pending' },
        data: { status: 'expired' },
      })

      await prisma.subscriptionEvent.create({
        data: {
          subscriptionId: existingSub.id,
          eventType: 'payment_failed',
          fromStatus: existingSub.status,
          toStatus: 'expired',
          createdBy: existingSub.userId,
          metadata: {
            payment_provider: 'paymob',
            payment_id: paymentId,
            transaction_id: transactionId,
            error: (obj as Record<string, unknown>).error as string || null,
          },
        },
      })
    }

    return NextResponse.json({ received: true })
  } catch (err) {
    console.error('Webhook error:', err)
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 })
  }
}
