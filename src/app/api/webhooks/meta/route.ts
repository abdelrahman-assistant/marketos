import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import crypto from 'crypto'

export async function GET(request: NextRequest) {
  const verifyToken = process.env.META_WEBHOOK_VERIFY_TOKEN
  if (!verifyToken) {
    return NextResponse.json(
      { error: 'Webhook not configured. Set META_WEBHOOK_VERIFY_TOKEN.' },
      { status: 501 },
    )
  }

  const mode = request.nextUrl.searchParams.get('hub.mode')
  const token = request.nextUrl.searchParams.get('hub.verify_token')
  const challenge = request.nextUrl.searchParams.get('hub.challenge')

  if (mode === 'subscribe' && token === verifyToken && challenge) {
    return new Response(challenge, { status: 200 })
  }

  return NextResponse.json({ error: 'Verification failed' }, { status: 403 })
}

export async function POST(request: NextRequest) {
  const appSecret = process.env.META_APP_SECRET
  if (!appSecret) {
    return NextResponse.json(
      { error: 'Webhook not configured. Set META_APP_SECRET.' },
      { status: 501 },
    )
  }

  const rawBody = await request.text()
  const signature = request.headers.get('x-hub-signature-256')

  if (signature) {
    const expected = 'sha256=' + crypto.createHmac('sha256', appSecret).update(rawBody).digest('hex')
    const received = signature.replace('sha256=', '')
    const bufferA = Buffer.from(expected.replace('sha256=', ''), 'utf8')
    const bufferB = Buffer.from(received, 'utf8')
    if (bufferA.length !== bufferB.length || !crypto.timingSafeEqual(bufferA, bufferB)) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 403 })
    }
  }

  const body = JSON.parse(rawBody)
  const entries: Array<{ id?: string; changes?: Array<{ field?: string }> }> = body?.entry || []

  for (const entry of entries) {
    for (const change of entry.changes || []) {
      if (change.field === 'feed') {
        console.log('[meta-webhook] page feed event', { pageId: entry.id })
      } else {
        console.log('[meta-webhook] event', change.field)
      }
    }
  }

  return new Response('EVENT_RECEIVED', { status: 200 })
}
