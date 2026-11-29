import { NextResponse } from 'next/server'
import { rpcPublic } from '@/lib/api-client'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    await rpcPublic('app', 'health')

    return NextResponse.json(
      {
        status: 'ok',
        timestamp: new Date().toISOString(),
        database: 'connected',
      },
      { status: 200 },
    )
  } catch (error) {
    return NextResponse.json(
      {
        status: 'error',
        timestamp: new Date().toISOString(),
        database: 'disconnected',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 },
    )
  }
}
