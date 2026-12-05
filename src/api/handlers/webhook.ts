import { prisma } from '@/lib/prisma'
import { verifyWebhookHmac } from '@/lib/payments/paymob'
import { getStripeWebhookSecret, verifyStripeWebhook } from '@/lib/payments/stripe'
import { getPolarWebhookSecret, verifyPolarWebhook } from '@/lib/payments/polar'
import { getXpayConfig, verifyXpayWebhook } from '@/lib/payments/xpay'
import type { Handler } from '../rpc'

/**
 * XPay invoice events (invoice-based renewal).
 * Fulfil on `invoice.paid`, once per invoice: the pending Payment row created
 * when the invoice was issued is the lock, so a retried webhook is a no-op.
 */
async function handleXpayInvoiceEvent(
  eventType: string,
  invoice: Record<string, unknown>,
): Promise<{ status: number; json: Record<string, unknown> }> {
  const invoiceId = typeof invoice.id === 'string' ? invoice.id : ''
  if (!invoiceId) return { status: 200, json: { received: true } }

  const metadata = (invoice.metadata || {}) as Record<string, unknown>
  if (metadata.kind !== 'subscription_renewal') return { status: 200, json: { received: true } }

  const payment = await prisma.payment.findFirst({
    where: { orderId: invoiceId, provider: 'xpay' },
    select: { id: true, subscriptionId: true, userId: true, amountEgp: true, status: true, metadata: true },
  })
  if (!payment) {
    console.warn('[xpay invoice] no payment row for invoice', invoiceId)
    return { status: 200, json: { received: true } }
  }

  const now = new Date()

  if (eventType === 'invoice.payment_failed') {
    if (payment.status === 'failed' || payment.status === 'completed') return { status: 200, json: { received: true } }
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: 'failed',
        metadata: { ...(payment.metadata as Record<string, unknown>), last_failed_at: now.toISOString(), xpay_event: eventType },
      },
    })
    if (payment.subscriptionId) {
      const sub = await prisma.subscription.findUnique({
        where: { id: payment.subscriptionId },
        select: { id: true, status: true, userId: true },
      })
      if (sub && (sub.status === 'active' || sub.status === 'past_due')) {
        await prisma.subscription.update({ where: { id: sub.id }, data: { status: 'past_due' } })
        await prisma.subscriptionEvent.create({
          data: {
            subscriptionId: sub.id,
            eventType: 'payment_failed',
            fromStatus: sub.status,
            toStatus: 'past_due',
            createdBy: sub.userId,
            metadata: { payment_provider: 'xpay', invoice_id: invoiceId },
          },
        })
      }
    }
    return { status: 200, json: { received: true } }
  }

  if (eventType !== 'invoice.paid') return { status: 200, json: { received: true } }
  if (payment.status === 'completed') return { status: 200, json: { received: true } }

  const sub = payment.subscriptionId
    ? await prisma.subscription.findUnique({
        where: { id: payment.subscriptionId },
        select: {
          id: true,
          status: true,
          userId: true,
          expiresAt: true,
          planId: true,
          plan: { select: { name: true } },
          user: { select: { email: true, displayName: true } },
        },
      })
    : null
  if (!sub) {
    console.warn('[xpay invoice] paid invoice without a subscription', invoiceId)
    return { status: 200, json: { received: true } }
  }

  const cycle = metadata.billing_cycle === 'annual' ? 'annual' : 'monthly'
  const days = cycle === 'annual' ? 365 : 30
  const base = sub.expiresAt && sub.expiresAt > now ? sub.expiresAt : now
  const expiresAt = new Date(base.getTime() + days * 24 * 60 * 60 * 1000)
  const amountMinor = typeof invoice.amountPaid === 'number' ? invoice.amountPaid : null
  const amountEgp = amountMinor != null ? Math.round(amountMinor / 100) : payment.amountEgp

  // Keep the payment intent so a refund never has to re-read the invoice.
  const invoicePayments = Array.isArray(invoice.payments) ? (invoice.payments as Record<string, unknown>[]) : []
  const lastInvoicePayment = invoicePayments.length ? (invoicePayments[invoicePayments.length - 1] as Record<string, unknown>) : null
  const nestedPayment = (lastInvoicePayment?.payment || {}) as Record<string, unknown>
  const paymentIntentId =
    typeof nestedPayment.paymentIntentId === 'string' ? nestedPayment.paymentIntentId : ''

  await prisma.subscription.update({
    where: { id: sub.id },
    data: { status: 'active', expiresAt, amountEgp, canceledAt: null },
  })

  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      status: 'completed',
      completedAt: now,
      amountEgp,
      metadata: { ...(payment.metadata as Record<string, unknown>), xpay_amount_minor: amountMinor, xpay_payment_intent_id: paymentIntentId || null, paid_at: now.toISOString() },
    },
  })

  await prisma.subscriptionEvent.create({
    data: {
      subscriptionId: sub.id,
      eventType: 'payment_received',
      fromStatus: sub.status,
      toStatus: 'active',
      fromPlanId: sub.planId,
      toPlanId: sub.planId,
      createdBy: sub.userId,
      metadata: {
        payment_provider: 'xpay',
        invoice_id: invoiceId,
        billing_cycle: cycle,
        xpay_amount_minor: amountMinor,
        new_expires_at: expiresAt.toISOString(),
      },
    },
  })

  void import('@/lib/fcm/send')
    .then((m) => m.notifySubscriptionActivated(sub.userId, sub.plan?.name || 'Pro', expiresAt))
    .catch(() => {})

  try {
    const { sendSubscriptionConfirmed, sendOwnerPayment } = await import('@/lib/resend/send')
    const payerEmail = sub.user?.email
    if (payerEmail) {
      const payerName = sub.user?.displayName || payerEmail.split('@')[0]
      const planName = sub.plan?.name || 'Pro'
      const amount = `${amountEgp} EGP`
      await sendSubscriptionConfirmed(payerEmail, {
        name: payerName,
        plan: planName,
        amount,
        nextBillingDate: expiresAt.toISOString().slice(0, 10),
      })
      await sendOwnerPayment({ userName: payerName, userEmail: payerEmail, amount, plan: planName, paidAt: now.toISOString() })
    }
  } catch (err) {
    console.error('[email] invoice renewal confirmation failed:', err)
  }

  return { status: 200, json: { received: true } }
}

export const webhookHandlers: Record<string, Handler> = {
  stripe: (async (_ctx: unknown, req: { rawBody?: string; headers?: Record<string, string> }) => {
    try {
      const rawBody = req.rawBody || ''
      const signature = req.headers?.['stripe-signature'] || ''
      const webhookSecret = await getStripeWebhookSecret()

      if (!signature || !verifyStripeWebhook(rawBody, signature, webhookSecret)) {
        return { status: 401, json: { error: 'Signature mismatch' } }
      }

      const event = JSON.parse(rawBody) as { type?: string; data?: { object?: Record<string, unknown> } }
      if (event.type !== 'checkout.session.completed') {
        return { status: 200, json: { received: true } }
      }

      const session = event.data?.object
      const sessionId = session?.id as string | undefined
      if (!session || !sessionId) {
        return { status: 400, json: { error: 'Invalid payload' } }
      }
      if (session.payment_status !== 'paid') {
        return { status: 200, json: { received: true } }
      }

      const existingSub = await prisma.subscription.findFirst({
        where: { paymentId: sessionId, paymentProvider: 'stripe' },
        select: {
          id: true,
          status: true,
          planId: true,
          userId: true,
          amountEgp: true,
          plan: { select: { name: true } },
          user: { select: { email: true, displayName: true } },
        },
      })
      if (!existingSub || existingSub.status === 'active') {
        return { status: 200, json: { received: true } }
      }

      const metadata = (session.metadata || {}) as Record<string, string>
      const billingCycle = metadata.billing_cycle === 'annual' ? 'annual' : 'monthly'
      const amountTotal = typeof session.amount_total === 'number' ? session.amount_total : null
      const amountEgp = amountTotal !== null ? Math.round(amountTotal / 100) : existingSub.amountEgp

      const now = new Date()
      const expiresAt = new Date(now.getTime() + (billingCycle === 'annual' ? 365 : 30) * 24 * 60 * 60 * 1000)

      await prisma.subscription.update({
        where: { id: existingSub.id },
        data: { status: 'active', startedAt: now, expiresAt, amountEgp },
      })
      void import('@/lib/fcm/send').then((m) => m.notifySubscriptionActivated(existingSub.userId, existingSub.plan?.name || 'Pro', expiresAt)).catch(() => {})

      await prisma.subscriptionEvent.create({
        data: {
          subscriptionId: existingSub.id,
          eventType: 'payment_received',
          fromStatus: existingSub.status,
          toStatus: 'active',
          createdBy: existingSub.userId,
          metadata: {
            payment_provider: 'stripe',
            payment_id: sessionId,
            payment_intent: session.payment_intent ?? null,
            billing_cycle: billingCycle,
            amount_total: amountTotal,
          },
        },
      })

      if (amountEgp !== null) {
        await prisma.payment.create({
          data: {
            subscriptionId: existingSub.id,
            userId: existingSub.userId,
            provider: 'stripe',
            orderId: sessionId,
            amountEgp,
            currency: 'EGP',
            status: 'completed',
            metadata: { payment_intent: session.payment_intent ?? null, billing_cycle: billingCycle },
            completedAt: now,
          },
        })
      }

      try {
        const { sendSubscriptionConfirmed, sendOwnerPayment } = await import('@/lib/resend/send')
        const payerEmail = existingSub.user?.email
        if (payerEmail) {
          const payerName = existingSub.user?.displayName || payerEmail.split('@')[0]
          const planName = existingSub.plan?.name || 'Pro'
          const amount = amountEgp !== null ? `${amountEgp} EGP` : '—'
          await sendSubscriptionConfirmed(payerEmail, {
            name: payerName,
            plan: planName,
            amount,
            nextBillingDate: expiresAt.toISOString().slice(0, 10),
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

      return { status: 200, json: { received: true } }
    } catch (err) {
      console.error('[stripe webhook]', err)
      return { status: 500, json: { error: err instanceof Error ? err.message : 'Webhook failed' } }
    }
  }) as unknown as Handler,

  paymob: (async (_ctx: unknown, req: { rawBody?: string; headers?: Record<string, string> }) => {
  try {
    const rawBody = req.rawBody || ''
    const receivedHmac = req.headers?.hmac || ''

    if (!receivedHmac || !(await verifyWebhookHmac(rawBody, receivedHmac))) {
      return { status: 401, json: { error: 'HMAC mismatch' } }
    }

    const body = JSON.parse(rawBody) as Record<string, unknown>
    const obj = body.obj as Record<string, unknown> | undefined
    if (!obj) {
      return { status: 400, json: { error: 'Invalid payload' } }
    }

    const order = obj.order as { id: number } | undefined
    const transactionId = obj.id?.toString()
    const paymentId = order?.id?.toString()
    const transactionType = body.type as string
    const isApproved = transactionType === 'transaction.approved' && obj.success === true

    if (!paymentId) {
      return { status: 400, json: { error: 'Missing order ID' } }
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
      return { status: 200, json: { received: true } }
    }

    if (existingSub.status === 'active') {
      return { status: 200, json: { received: true } }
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

    return { status: 200, json: { received: true } }
  } catch (err) {
    console.error('Webhook error:', err)
    return { status: 500, json: { error: 'Webhook processing failed' } }
  }
  }) as unknown as Handler,

  polar: (async (_ctx: unknown, req: { rawBody?: string; headers?: Record<string, string> }) => {
    try {
      const rawBody = req.rawBody || ''
      const headers = (req.headers || {}) as Record<string, string | undefined>
      const webhookSecret = await getPolarWebhookSecret()

      if (!verifyPolarWebhook(rawBody, headers, webhookSecret)) {
        return { status: 401, json: { error: 'Signature mismatch' } }
      }

      const payload = JSON.parse(rawBody) as { type?: string; data?: Record<string, unknown> }
      const eventType = payload.type || ''
      const data = (payload.data || {}) as Record<string, unknown>
      if (eventType !== 'order.paid') {
        return { status: 200, json: { received: true } }
      }

      const orderId = typeof data.id === 'string' ? data.id : null
      const checkoutId = typeof data.checkout_id === 'string' ? data.checkout_id : null
      const customer = (data.customer || {}) as Record<string, unknown>
      const product = (data.product || {}) as Record<string, unknown>
      const externalCustomerId = typeof customer.external_id === 'string' ? customer.external_id : null
      const customerEmail = typeof customer.email === 'string' ? customer.email : null
      const totalAmount = typeof data.total_amount === 'number' ? data.total_amount : null
      const chargeCurrency = typeof data.currency === 'string' ? data.currency : null
      const recurringInterval = typeof product.recurring_interval === 'string' ? product.recurring_interval : null

      let existingSub = checkoutId
        ? await prisma.subscription.findFirst({
            where: { paymentId: checkoutId, paymentProvider: 'polar' },
            select: {
              id: true,
              status: true,
              planId: true,
              userId: true,
              amountEgp: true,
              plan: { select: { name: true } },
              user: { select: { email: true, displayName: true } },
            },
          })
        : null

      if (!existingSub && externalCustomerId) {
        existingSub = await prisma.subscription.findFirst({
          where: {
            userId: externalCustomerId,
            paymentProvider: 'polar',
            status: { in: ['pending', 'active'] },
          },
          orderBy: { startedAt: 'desc' },
          select: {
            id: true,
            status: true,
            planId: true,
            userId: true,
            amountEgp: true,
            plan: { select: { name: true } },
            user: { select: { email: true, displayName: true } },
          },
        })
      }

      if (!existingSub && customerEmail) {
        const payer = await prisma.user.findFirst({ where: { email: customerEmail }, select: { id: true } })
        if (payer) {
          existingSub = await prisma.subscription.findFirst({
            where: { userId: payer.id, paymentProvider: 'polar', status: { in: ['pending', 'active'] } },
            orderBy: { startedAt: 'desc' },
            select: {
              id: true,
              status: true,
              planId: true,
              userId: true,
              amountEgp: true,
              plan: { select: { name: true } },
              user: { select: { email: true, displayName: true } },
            },
          })
        }
      }

      if (!existingSub) {
        console.warn('[polar webhook] no matching subscription', { orderId, checkoutId, externalCustomerId })
        return { status: 200, json: { received: true } }
      }

      if (existingSub.status === 'active') {
        return { status: 200, json: { received: true } }
      }

      const billingCycle = recurringInterval === 'year' ? 'annual' : 'monthly'
      const planRow = await prisma.plan.findUnique({
        where: { id: existingSub.planId },
        select: { priceEgp: true, priceEgpAnnual: true },
      })
      const planAmountEgp =
        billingCycle === 'annual'
          ? planRow?.priceEgpAnnual ?? planRow?.priceEgp ?? 0
          : planRow?.priceEgp ?? 0
      const amountEgp = existingSub.amountEgp ?? planAmountEgp

      const now = new Date()
      const expiresAt = new Date(now.getTime() + (billingCycle === 'annual' ? 365 : 30) * 24 * 60 * 60 * 1000)

      await prisma.subscription.update({
        where: { id: existingSub.id },
        data: { status: 'active', startedAt: now, expiresAt, amountEgp },
      })
      void import('@/lib/fcm/send').then((m) => m.notifySubscriptionActivated(existingSub.userId, existingSub.plan?.name || 'Pro', expiresAt)).catch(() => {})

      await prisma.subscriptionEvent.create({
        data: {
          subscriptionId: existingSub.id,
          eventType: 'payment_received',
          fromStatus: existingSub.status,
          toStatus: 'active',
          createdBy: existingSub.userId,
          metadata: {
            payment_provider: 'polar',
            payment_id: existingSub.id,
            polar_order_id: orderId,
            polar_checkout_id: checkoutId,
            billing_cycle: billingCycle,
            polar_amount: totalAmount,
            polar_currency: chargeCurrency,
          },
        },
      })

      await prisma.payment.create({
        data: {
          subscriptionId: existingSub.id,
          userId: existingSub.userId,
          provider: 'polar',
          orderId,
          amountEgp,
          currency: 'EGP',
          status: 'completed',
          metadata: {
            polar_order_id: orderId,
            polar_checkout_id: checkoutId,
            polar_amount_cents: totalAmount,
            polar_currency: chargeCurrency,
            billing_cycle: billingCycle,
          },
          completedAt: now,
        },
      })

      try {
        const { sendSubscriptionConfirmed, sendOwnerPayment } = await import('@/lib/resend/send')
        const payerEmail = existingSub.user?.email
        if (payerEmail) {
          const payerName = existingSub.user?.displayName || payerEmail.split('@')[0]
          const planName = existingSub.plan?.name || 'Pro'
          const amount = `${amountEgp} EGP`
          await sendSubscriptionConfirmed(payerEmail, {
            name: payerName,
            plan: planName,
            amount,
            nextBillingDate: expiresAt.toISOString().slice(0, 10),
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

      return { status: 200, json: { received: true } }
    } catch (err) {
      console.error('[polar webhook]', err)
      return { status: 500, json: { error: err instanceof Error ? err.message : 'Webhook failed' } }
    }
  }) as unknown as Handler,

  xpay: (async (_ctx: unknown, req: { rawBody?: string; headers?: Record<string, string> }) => {
    try {
      const rawBody = req.rawBody || ''
      const headers = (req.headers || {}) as Record<string, string | undefined>
      const cfg = await getXpayConfig()
      if (!cfg.webhookSecret) {
        console.error('[xpay webhook] no signing secret configured (xpay.webhook_secret)')
        return { status: 503, json: { error: 'Webhook not configured' } }
      }
      if (!verifyXpayWebhook(rawBody, headers, cfg.webhookSecret)) {
        console.warn('[xpay webhook] signature mismatch', { hasHeader: Boolean(headers['xpay-signature'] || headers['XPay-Signature']) })
        return { status: 401, json: { error: 'Signature mismatch' } }
      }

      const payload = JSON.parse(rawBody) as { type?: string; data?: { object?: Record<string, unknown> } }
      const eventType = payload.type || ''
      const eventObject = (payload.data?.object || {}) as Record<string, unknown>
      if (eventType.startsWith('invoice.')) {
        return await handleXpayInvoiceEvent(eventType, eventObject)
      }
      if (eventType !== 'checkout.session.completed' && eventType !== 'checkout.session.async_payment_succeeded') {
        return { status: 200, json: { received: true } }
      }
      const obj = (payload.data?.object || {}) as Record<string, unknown>
      if (obj.paymentStatus !== 'paid') {
        return { status: 200, json: { received: true } }
      }

      const sessionId = typeof obj.id === 'string' ? obj.id : null
      const metadata = (obj.metadata || {}) as Record<string, unknown>
      const billingCycle = metadata.billing_cycle === 'annual' ? 'annual' : 'monthly'
      const metaUserId = typeof metadata.user_id === 'string' ? metadata.user_id : null
      const amountMinor = typeof obj.amountTotal === 'number' ? obj.amountTotal : null
      const paymentIntent = (obj.paymentIntent || {}) as Record<string, unknown>
      const paymentIntentId = typeof paymentIntent.id === 'string' ? paymentIntent.id : null

      // Per-channel renewal: extend each channel's paidUntil by the pass length.
      // Runs before the plan-subscription lookup so a renew never matches a sub.
      if (metadata.kind === 'channel_renew') {
        const payment = sessionId
          ? await prisma.payment.findFirst({ where: { orderId: sessionId, provider: 'xpay' } })
          : null
        if (!payment || payment.status !== 'pending') {
          return { status: 200, json: { received: true } }
        }
        const pm = (payment.metadata || {}) as { workspace_id?: string; days?: number; channels?: { accountId?: string; network?: string }[] }
        const days = typeof pm.days === 'number' && pm.days > 0 ? pm.days : 30
        const now = new Date()
        const results: { accountId?: string; network?: string; paidUntil?: string; credit?: boolean; skipped?: boolean }[] = []
        for (const ch of pm.channels || []) {
          if (!ch.accountId) {
            // Pay-before-connect: no account yet, record a credit the connect flow consumes.
            if (ch.network && pm.workspace_id) {
              try {
                const { grantChannelPassCredit } = await import('@/lib/billing/channels')
                await grantChannelPassCredit(pm.workspace_id, ch.network, Math.max(1, Math.round(days / 30)))
                results.push({ network: ch.network, credit: true })
              } catch (err) {
                console.error('[channel_renew] credit grant failed:', err)
                results.push({ network: ch.network, skipped: true })
              }
            }
            continue
          }
          const acc = await prisma.socialAccount.findUnique({ where: { id: ch.accountId }, select: { id: true, workspaceId: true, paidUntil: true } })
          if (!acc || acc.workspaceId !== pm.workspace_id) {
            results.push({ accountId: ch.accountId, skipped: true })
            continue
          }
          const base = acc.paidUntil && acc.paidUntil > now ? acc.paidUntil : now
          const paidUntil = new Date(base.getTime() + days * 24 * 60 * 60 * 1000)
          await prisma.socialAccount.update({ where: { id: acc.id }, data: { paidUntil } })
          results.push({ accountId: acc.id, paidUntil: paidUntil.toISOString() })
        }
        await prisma.payment.update({
          where: { id: payment.id },
          data: {
            status: 'completed',
            completedAt: now,
            metadata: { ...(payment.metadata as Record<string, unknown>), fulfilled: results, xpay_payment_intent_id: paymentIntentId, xpay_amount_minor: amountMinor },
          },
        })
        try {
          const n = (pm.channels || []).length
          const { createNotification } = await import('@/lib/notifications/create')
          await createNotification({
            userId: payment.userId,
            type: 'CHANNEL_PASS_ACTIVATED',
            title: 'Channel pass activated',
            body: `${n} channel pass${n === 1 ? '' : 'es'} paid for ${days} days.`,
            ar: { title: 'اشتراك القناة اتفعّل', body: `تم دفع ${n} اشتراك قناة لمدة ${days} يوم.` },
            link: pm.workspace_id ? `/workspace/${pm.workspace_id}/connect` : '/settings',
          })
        } catch (err) {
          console.error('[channel_renew] push failed:', err)
        }
        try {
          const { sendOwnerPayment } = await import('@/lib/resend/send')
          const payer = await prisma.user.findUnique({ where: { id: payment.userId }, select: { email: true, displayName: true } })
          await sendOwnerPayment({
            userName: payer?.displayName || payer?.email || payment.userId,
            userEmail: payer?.email || '',
            amount: `${payment.amountEgp} EGP`,
            plan: `Channel passes x${(pm.channels || []).length} (${days}d)`,
            paidAt: now.toISOString(),
          })
        } catch (err) {
          console.error('[email] channel renew owner notice failed:', err)
        }
        return { status: 200, json: { received: true } }
      }

      // Find the pending subscription: by session id first (idempotency key),
      // then by metadata user id.
      let existingSub = sessionId
        ? await prisma.subscription.findFirst({
            where: { paymentId: sessionId, paymentProvider: 'xpay' },
            select: {
              id: true, status: true, planId: true, userId: true, amountEgp: true,
              plan: { select: { name: true } },
              user: { select: { email: true, displayName: true } },
            },
          })
        : null
      if (!existingSub && metaUserId) {
        existingSub = await prisma.subscription.findFirst({
          where: { userId: metaUserId, paymentProvider: 'xpay', status: { in: ['pending', 'active'] } },
          orderBy: { startedAt: 'desc' },
          select: {
            id: true, status: true, planId: true, userId: true, amountEgp: true,
            plan: { select: { name: true } },
            user: { select: { email: true, displayName: true } },
          },
        })
      }
      if (!existingSub) {
        console.warn('[xpay webhook] no matching subscription', { sessionId, metaUserId })
        return { status: 200, json: { received: true } }
      }
      if (existingSub.status === 'active') {
        return { status: 200, json: { received: true } }
      }

      const planRow = await prisma.plan.findUnique({
        where: { id: existingSub.planId },
        select: { priceEgp: true, priceEgpAnnual: true },
      })
      const planAmountEgp =
        billingCycle === 'annual' ? planRow?.priceEgpAnnual ?? planRow?.priceEgp ?? 0 : planRow?.priceEgp ?? 0
      const amountEgp = existingSub.amountEgp ?? (amountMinor != null ? Math.round(amountMinor / 100) : planAmountEgp)

      const now = new Date()
      const expiresAt = new Date(now.getTime() + (billingCycle === 'annual' ? 365 : 30) * 24 * 60 * 60 * 1000)

      await prisma.subscription.update({
        where: { id: existingSub.id },
        data: { status: 'active', startedAt: now, expiresAt, amountEgp },
      })
      void import('@/lib/fcm/send').then((m) => m.notifySubscriptionActivated(existingSub.userId, existingSub.plan?.name || 'Pro', expiresAt)).catch(() => {})

      await prisma.subscriptionEvent.create({
        data: {
          subscriptionId: existingSub.id,
          eventType: 'payment_received',
          fromStatus: existingSub.status,
          toStatus: 'active',
          createdBy: existingSub.userId,
          metadata: {
            payment_provider: 'xpay',
            xpay_session_id: sessionId,
            xpay_payment_intent_id: paymentIntentId,
            billing_cycle: billingCycle,
            xpay_amount_minor: amountMinor,
          },
        },
      })

      await prisma.payment.create({
        data: {
          subscriptionId: existingSub.id,
          userId: existingSub.userId,
          provider: 'xpay',
          orderId: sessionId,
          amountEgp,
          currency: 'EGP',
          status: 'completed',
          metadata: {
            xpay_session_id: sessionId,
            xpay_payment_intent_id: paymentIntentId,
            xpay_amount_minor: amountMinor,
            billing_cycle: billingCycle,
          },
          completedAt: now,
        },
      })

      try {
        const { sendSubscriptionConfirmed, sendOwnerPayment } = await import('@/lib/resend/send')
        const payerEmail = existingSub.user?.email
        if (payerEmail) {
          const payerName = existingSub.user?.displayName || payerEmail.split('@')[0]
          const planName = existingSub.plan?.name || 'Pro'
          const amount = `${amountEgp} EGP`
          await sendSubscriptionConfirmed(payerEmail, {
            name: payerName,
            plan: planName,
            amount,
            nextBillingDate: expiresAt.toISOString().slice(0, 10),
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

      return { status: 200, json: { received: true } }
    } catch (err) {
      console.error('[xpay webhook]', err)
      return { status: 500, json: { error: err instanceof Error ? err.message : 'Webhook failed' } }
    }
  }) as unknown as Handler,

}
