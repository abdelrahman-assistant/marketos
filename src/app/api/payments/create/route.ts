import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { createPaymentIntent } from '@/lib/payments/paymob'

export async function POST(request: NextRequest) {
  try {
    const cookieStore = await cookies()
    const supabase = createClient(cookieStore)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { planName } = await request.json() as { planName: string }

    if (!planName || !['starter', 'pro'].includes(planName)) {
      return NextResponse.json({ error: 'Invalid plan' }, { status: 400 })
    }

    const { data: planRow } = await supabase
      .from('plans')
      .select('id')
      .eq('name', planName)
      .maybeSingle()

    if (!planRow) {
      return NextResponse.json({ error: 'Plan not found' }, { status: 400 })
    }

    const { checkoutUrl, paymentId } = await createPaymentIntent(
      planName,
      user.email ?? undefined,
      user.user_metadata?.display_name as string || user.email?.split('@')[0] || 'User',
    )

    const { data: existing } = await supabase
      .from('subscriptions')
      .select('id')
      .eq('user_id', user.id)
      .in('status', ['active', 'pending'])
      .maybeSingle()

    if (existing) {
      await supabase
        .from('subscriptions')
        .update({
          plan_id: planRow.id,
          status: 'pending',
          payment_provider: 'paymob',
          payment_id: paymentId,
        })
        .eq('id', existing.id)
    } else {
      await supabase
        .from('subscriptions')
        .insert({
          user_id: user.id,
          plan_id: planRow.id,
          status: 'pending',
          payment_provider: 'paymob',
          payment_id: paymentId,
        })
    }

    return NextResponse.json({ checkoutUrl })
  } catch (err) {
    console.error('Payment creation error:', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Payment failed' }, { status: 500 })
  }
}
