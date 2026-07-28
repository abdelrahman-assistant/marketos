import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { verifyWebhookHmac } from '@/lib/payments/paymob'

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text()
    const receivedHmac = request.headers.get('hmac') || request.headers.get('HMAC') || request.headers.get('x-hmac') || ''

    if (!receivedHmac || !verifyWebhookHmac(rawBody, receivedHmac)) {
      return NextResponse.json({ error: 'HMAC mismatch' }, { status: 401 })
    }

    const body = JSON.parse(rawBody) as Record<string, unknown>
    const obj = body.obj as Record<string, unknown> | undefined
    if (!obj) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 })
    }

    const order = obj.order as { id: number } | undefined
    const paymentId = order?.id?.toString()
    const transactionType = body.type as string
    const isApproved = transactionType === 'transaction.approved' && obj.success === true

    if (!paymentId) {
      return NextResponse.json({ error: 'Missing order ID' }, { status: 400 })
    }

    const supabase = createAdminClient()

    if (isApproved) {
      const { data: sub } = await supabase
        .from('subscriptions')
        .select('id, user_id')
        .eq('payment_id', paymentId)
        .eq('payment_provider', 'paymob')
        .in('status', ['pending'])
        .maybeSingle()

      if (sub) {
        const now = new Date()
        const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString()
        const objData = obj.data as Record<string, unknown> | undefined
        const amountCents = objData?.amount_cents ? Number(objData.amount_cents) : null

        await supabase
          .from('subscriptions')
          .update({
            status: 'active',
            started_at: now.toISOString(),
            expires_at: expiresAt,
            amount_egp: amountCents ? Math.round(amountCents / 100) : null,
          })
          .eq('id', sub.id)
      }
    } else {
      await supabase
        .from('subscriptions')
        .update({ status: 'expired' })
        .eq('payment_id', paymentId)
        .eq('payment_provider', 'paymob')
        .eq('status', 'pending')
    }

    return NextResponse.json({ received: true })
  } catch (err) {
    console.error('Webhook error:', err)
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 })
  }
}
