import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization') || ''
    const apiKey = process.env.CRON_API_KEY
    if (apiKey && authHeader !== `Bearer ${apiKey}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const supabase = createAdminClient()
    const now = new Date().toISOString()
    const results: { id: string; action: string }[] = []

    const { data: expiredGraceSubs } = await supabase
      .from('subscriptions')
      .select('id, user_id, plan_id')
      .in('status', ['canceled', 'expired'])
      .not('grace_period_ends_at', 'is', null)
      .lt('grace_period_ends_at', now)

    if (expiredGraceSubs) {
      for (const sub of expiredGraceSubs) {
        const { data: freePlan } = await supabase
          .from('plans')
          .select('id')
          .eq('name', 'free')
          .eq('is_active', true)
          .maybeSingle()

        if (freePlan) {
          await supabase
            .from('subscriptions')
            .update({ status: 'expired', plan_id: freePlan.id })
            .eq('id', sub.id)

          await supabase.from('subscription_events').insert({
            subscription_id: sub.id,
            event_type: 'downgraded',
            from_status: 'canceled',
            to_status: 'expired',
            from_plan_id: sub.plan_id,
            to_plan_id: freePlan.id,
            created_by: sub.user_id,
            metadata: { reason: 'grace_period_ended', auto_downgrade: true },
          })

          results.push({ id: sub.id, action: 'downgraded_to_free' })
        }
      }
    }

    const { data: expiredActiveSubs } = await supabase
      .from('subscriptions')
      .select('id, user_id, plan_id')
      .eq('status', 'active')
      .lt('expires_at', now)

    if (expiredActiveSubs) {
      for (const sub of expiredActiveSubs) {
        await supabase
          .from('subscriptions')
          .update({ status: 'expired' })
          .eq('id', sub.id)

        await supabase.from('subscription_events').insert({
          subscription_id: sub.id,
          event_type: 'expired',
          from_status: 'active',
          to_status: 'expired',
          from_plan_id: sub.plan_id,
          to_plan_id: null,
          created_by: sub.user_id,
          metadata: { reason: 'subscription_expired' },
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
