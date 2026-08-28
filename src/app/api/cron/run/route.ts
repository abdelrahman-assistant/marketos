import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { processPublishingQueue } from '@/lib/publishing/queue'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  const apiKey = process.env.CRON_API_KEY

  if (apiKey && authHeader !== `Bearer ${apiKey}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const now = new Date()
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)

  const rows = await prisma.content.findMany({
    where: {
      status: 'approved',
      deletedAt: null,
      scheduledAt: { lte: now, gte: sevenDaysAgo },
    },
    select: { workspaceId: true },
  })

  const workspaceIds = [...new Set(rows.map((row) => row.workspaceId))]

  const perWorkspace = []
  let totalProcessed = 0
  let totalDeferred = 0
  const totalErrors: string[] = []

  for (const workspaceId of workspaceIds) {
    try {
      const result = await processPublishingQueue(workspaceId)
      perWorkspace.push({ workspaceId, ...result })
      totalProcessed += result.processed
      totalDeferred += result.deferred || 0
      if (result.errors) totalErrors.push(...result.errors)
    } catch (err) {
      perWorkspace.push({
        workspaceId,
        processed: 0,
        errors: [err instanceof Error ? err.message : 'Unknown error'],
      })
      totalErrors.push(err instanceof Error ? err.message : 'Unknown error')
    }
  }

  return NextResponse.json({
    workspaces: workspaceIds.length,
    processed: totalProcessed,
    deferred: totalDeferred,
    errors: totalErrors.slice(0, 50),
    perWorkspace,
  })
}

export async function POST(request: NextRequest) {
  return GET(request)
}
