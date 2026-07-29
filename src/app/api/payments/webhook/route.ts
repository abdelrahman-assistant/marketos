import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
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

    const supabase = createAdminClient()

    const { data: existingSub } = await supabase
      .from('subscriptions')
      .select('id, status, plan_id, user_id')
      .eq('payment_id', paymentId)
      .eq('payment_provider', 'paymob')
      .maybeSingle()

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
      const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString()

      await supabase
        .from('subscriptions')
        .update({
          status: 'active',
          started_at: now.toISOString(),
          expires_at: expiresAt,
          amount_egp: amountEgp,
        })
        .eq('id', existingSub.id)

      await supabase.from('subscription_events').insert({
        subscription_id: existingSub.id,
        event_type: 'payment_received',
        from_status: existingSub.status,
        to_status: 'active',
        created_by: existingSub.user_id,
        metadata: {
          payment_provider: 'paymob',
          payment_id: paymentId,
          transaction_id: transactionId,
          amount_cents: amountCents,
        },
      })

      if (amountEgp !== null) {
        await supabase.from('payments').insert({
          subscription_id: existingSub.id,
          user_id: existingSub.user_id,
          provider: 'paymob',
          order_id: paymentId,
          amount_egp: amountEgp,
          currency: 'EGP',
          status: 'completed',
          metadata: { transaction_id: transactionId },
          completed_at: now.toISOString(),
        })
      }
    } else {
      await supabase
        .from('subscriptions')
        .update({ status: 'expired' })
        .eq('id', existingSub.id)
        .eq('status', 'pending')

      await supabase.from('subscription_events').insert({
        subscription_id: existingSub.id,
        event_type: 'payment_failed',
        from_status: existingSub.status,
        to_status: 'expired',
        created_by: existingSub.user_id,
        metadata: {
          payment_provider: 'paymob',
          payment_id: paymentId,
          transaction_id: transactionId,
          error: (obj as Record<string, unknown>).error as string || null,
        },
      })
    }

    return NextResponse.json({ received: true })
  } catch (err) {
    console.error('Webhook error:', err)
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 })
  }
}
