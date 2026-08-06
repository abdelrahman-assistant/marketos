import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'

interface TikTokWebhookBody {
  event?: string
  publish_id?: string
  status?: string
  reason?: string
}

export async function POST(request: NextRequest) {
  const webhookSecret = process.env.TIKTOK_WEBHOOK_SECRET
  if (!webhookSecret) {
    return NextResponse.json(
      { error: 'Webhook not configured. Set TIKTOK_WEBHOOK_SECRET.' },
      { status: 501 },
    )
  }

  const secret = request.headers.get('x-webhook-secret')
  if (secret !== webhookSecret) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body: TikTokWebhookBody = (await request.json()) as TikTokWebhookBody
  const event = body.event || body.status || ''
  const publishId = body.publish_id

  if (!publishId) {
    return NextResponse.json({ error: 'Missing publish_id' }, { status: 400 })
  }

  const admin = createAdminClient()

  if (event === 'PUBLISH_COMPLETE' || event === 'PUBLISHED') {
    await admin
      .from('publish_logs')
      .update({ status: 'published', published_at: new Date().toISOString() })
      .eq('platform_post_id', publishId)
  } else if (event === 'PUBLISH_FAILED' || event === 'FAILED') {
    await admin
      .from('publish_logs')
      .update({ status: 'failed', error_message: body.reason || 'TikTok reported a failure.' })
      .eq('platform_post_id', publishId)
  } else {
    console.log('[tiktok-webhook] unhandled event', event, publishId)
  }

  return NextResponse.json({ received: true })
}