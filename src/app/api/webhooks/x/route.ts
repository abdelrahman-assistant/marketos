import { NextResponse } from 'next/server'

export async function GET() {
  return NextResponse.json(
    {
      error:
        'X does not expose webhooks for post status. Poll the queue or check publish logs instead.',
    },
    { status: 410 },
  )
}

export async function POST() {
  return GET()
}
